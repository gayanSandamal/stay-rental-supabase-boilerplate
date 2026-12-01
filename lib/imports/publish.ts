/**
 * Turning a reviewed import into a live listing, an account, and a message.
 *
 * Mirrors the insert block in lib/intake/process.ts — that is the codebase's
 * pattern for creating a listing without going through POST /api/listings, and
 * the two must stay recognisably the same shape or one of them will quietly
 * stop enqueueing moderation.
 *
 * WHERE IT DELIBERATELY DIFFERS FROM INTAKE:
 *
 *  - The contact number is `verified: false`. Intake marks it true because Meta
 *    proved possession of the sender's number. Here the number was typed into a
 *    public advert by someone we have never heard from.
 *  - The listing NEVER auto-publishes past moderation. `autoPublishWhatsAppIntakes`
 *    is about a landlord submitting their own property; these are third-party
 *    photos and third-party text, so when moderation is armed the sweeper
 *    decides, exactly as it does for intake.
 *
 * EVERY QUERY IS SEQUENTIAL. On Vercel the pool is `max: 1` against Supabase's
 * transaction pooler, and concurrent queries on that connection wedge the whole
 * request (commit a3ac4f9). No Promise.all in this file, ever.
 */

import { and, eq } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import {
  listingContactNumbers,
  listings,
  postImports,
  userContactNumbers,
  type PostImport,
} from '@/lib/db/schema';
import { logAudit, logListingAction } from '@/lib/db/audit-logger';
import { getFeatureValue, isFeatureEnabled } from '@/lib/feature-flags';
import { mintAccessLink } from '@/lib/auth/access-links';
import { getOrCreateOpsIdentity } from '@/lib/intake/ops-identity';
import { getOrCreateWhatsAppLandlord } from '@/lib/intake/landlord-identity';
import { isModerationConfigured } from '@/lib/moderation/config';
import { capPhotos, capRejectEntries, photoCap } from '@/lib/images/cap';
import { scrubContactNumbers } from '@/lib/moderation/contact-scrub';
import { tidyImportedAdvert } from './advert-text';
import { manifestFromLegacyPhotos, serializeManifest } from '@/lib/images/manifest';
import { createNotificationsForOpsAndAdmin } from '@/lib/notifications';
import type { ParsedIntake } from '@/lib/intake/parser/types';
import { parseRent } from '@/lib/listings/rent';
import { resolveUpfront } from '@/lib/listings/upfront';
import { isPublishablePhone, parseExtraPhones } from './phones';
import { assertImportConsent } from './consent';
import { notifyImportedOwner, type NotifyOutcome } from './notify';

export interface PublishResult {
  listingId: number;
  /** True when the listing is public NOW; false when moderation holds it. */
  live: boolean;
  /**
   * How the owner notice went — or `deferred` when the listing is pending and
   * the moderation sweeper will send it on a pass. Never reports a send that
   * has not happened.
   */
  notify: NotifyOutcome | 'deferred';
  /** The account is new to us, i.e. this owner had never been seen before. */
  newAccount: boolean;
}

export class ImportPublishError extends Error {}

/**
 * Publish one reviewed import. The caller has already vetted the payload on the
 * review screen; this validates only what the database cannot be trusted to
 * refuse on its own.
 */
export async function publishImport(
  record: PostImport,
  opsUserId: number
): Promise<PublishResult> {
  if (record.status === 'published') {
    throw new ImportPublishError('This import has already been published.');
  }

  /*
   * THE AUTHORISATION. Since 0060 the importer is opt-in: the owner is asked
   * over WhatsApp and nothing of theirs becomes public until they answer yes.
   *
   * It is checked HERE, in the one function that inserts the listing row,
   * rather than on each of the screens that call it. The bug this feature
   * replaced was a missing call site — the owner notice was wired into two of
   * four publish paths — and a permission check spread across callers fails the
   * same way, except the failure is publishing a stranger's property instead of
   * staying quiet about it. One chokepoint, and it throws rather than returning
   * false, so a caller that ignores it still cannot publish.
   */
  assertImportConsent(record);

  // Whether the owner actually answered the approved consent template
  // themselves, vs. an operator attesting they got permission by phone or
  // WhatsApp chat (0061, gated behind allowManualImportConsent). Drives the
  // social-consent labeling below and the audit trail further down — both
  // must say `ops`/false for a consent the template never asked for.
  const askedByTemplate = record.consentSource !== 'manual';

  // Published on a staff waiver, not on anyone's yes (0069). No badge, and no
  // social: posting a stranger's home to our accounts is not something a
  // website-only decision covers.
  const ownerUnconfirmed = !record.consentGrantedAt;
  const shareOnSocial = record.shareOnSocial && !ownerUnconfirmed;

  const parsed = parsePayload(record.parsedPayload);
  if (!parsed.title || !parsed.city || parsed.bedrooms == null) {
    throw new ImportPublishError('Title, city and bedrooms are all required before publishing.');
  }
  if (!record.ownerPhone) {
    throw new ImportPublishError('Confirm the owner’s phone number before publishing.');
  }

  const rent = parseRent(parsed.rentPerMonth);
  const upfront = resolveUpfront(parsed);
  if ('error' in upfront) throw new ImportPublishError(upfront.error);

  const ops = await getOrCreateOpsIdentity();

  // The owner gets their own account so the edit and delete links in our
  // message actually belong to them. `phoneVerified: false` is the whole point:
  // we hold their number, nobody has proven it, and the reports job must not
  // treat it as proof. Falls back to the ops identity so a publish is never
  // lost to an auth hiccup — the same rule the intake path follows.
  const owner = await getOrCreateWhatsAppLandlord({
    senderId: record.ownerPhone,
    profileName: record.ownerName,
    phoneVerified: false,
  });
  if (!owner) {
    await notifyOps(
      `Could not create an account for ${record.ownerPhone} — imported listing published under Easy Rent Operations`
    );
  }

  // user_contact_numbers has a CHECK that exactly ONE of user_id /
  // business_account_id is set, and the number must be scoped to whoever owns
  // the listing or the landlord's edit form loads zero numbers and every save
  // is rejected.
  const contactScope = owner
    ? { userId: owner.userId }
    : { businessAccountId: ops.businessAccountId };
  const contactIds: number[] = [];
  const phones = [
    {
      phone: record.ownerPhone,
      isWhatsApp: record.ownerPhoneIsWhatsApp,
      label: record.ownerName ?? 'Owner',
    },
    // The advert's other numbers, as the operator marked them. They are typed
    // into a public advert exactly like the owner's, so equally unverified.
    ...parseExtraPhones(record.extraPhones)
      .filter((p) => isPublishablePhone(p.phone) && p.phone !== record.ownerPhone)
      .map((p) => ({ ...p, label: 'Additional' })),
  ];
  for (const { phone, isWhatsApp, label } of phones) {
    const existing = await db.query.userContactNumbers.findFirst({
      where: and(
        owner
          ? eq(userContactNumbers.userId, owner.userId)
          : eq(userContactNumbers.businessAccountId, ops.businessAccountId),
        eq(userContactNumbers.phoneNumber, phone)
      ),
    });
    if (existing) {
      // A verified number's WhatsApp mark was proven by WhatsApp; an operator
      // reading an advert does not outrank that.
      if (!existing.verified && existing.isWhatsApp !== isWhatsApp) {
        await db
          .update(userContactNumbers)
          .set({ isWhatsApp, updatedAt: new Date() })
          .where(eq(userContactNumbers.id, existing.id));
      }
      contactIds.push(existing.id);
      continue;
    }
    const [created] = await db
      .insert(userContactNumbers)
      .values({
        ...contactScope,
        phoneNumber: phone,
        // The operator's mark, not proof. Being wrong costs a renter one
        // failed tap, not a bad message.
        isWhatsApp,
        label: label.slice(0, 50),
        // NOT verified. Nobody has confirmed this number belongs to them, and
        // the verified badge is a trust signal the marketplace is built on.
        verified: false,
      })
      .returning();
    contactIds.push(created.id);
  }

  const cap = photoCap();
  const { kept, dropped } = capPhotos(parsePhotoUrls(record.photoUrls), cap);

  const moderationArmed =
    isFeatureEnabled('enableListingModeration') && isModerationConfigured();
  const manifestEntries =
    moderationArmed || dropped.length
      ? [...manifestFromLegacyPhotos(kept), ...capRejectEntries(dropped, cap)]
      : [];

  const now = new Date();
  const expirationDays = Number(getFeatureValue('listingExpirationDays') ?? 90);
  const expires = new Date(now.getTime() + expirationDays * 24 * 60 * 60 * 1000);

  const [listing] = await db
    .insert(listings)
    .values({
      landlordId: owner?.landlordId ?? ops.landlordId,
      ...(owner ? {} : { businessAccountId: ops.businessAccountId }),
      createdBy: opsUserId,
      title: parsed.title,
      description: importDescription(parsed.description, record.rawText),
      propertyType: parsed.propertyType,
      address: parsed.address,
      city: parsed.city,
      district: parsed.district,
      bedrooms: parsed.bedrooms,
      bathrooms: parsed.bathrooms,
      // Null when the advert states no price (0069).
      rentPerMonth: rent === null ? null : String(rent),
      priceNegotiable: parsed.priceNegotiable ?? false,
      ownerUnconfirmed,
      // Key money or a deposit, never both; unset means the usual 3 months.
      ...upfront,
      photos: kept.length ? JSON.stringify(kept) : null,
      ...(manifestEntries.length ? { photosManifest: serializeManifest(manifestEntries) } : {}),
      ...(moderationArmed ? { moderationStatus: 'queued' as const } : {}),
      // The real owner's name, so the listing reads as theirs even while the
      // row is scoped to Ops. Same use as the WhatsApp concierge path.
      sourceContactName: record.ownerName,
      // An operator has read this and pressed publish, so it goes live unless
      // the automated checks are armed — third-party photos are exactly what
      // they exist for, and the sweeper flips it to active on a pass.
      status: moderationArmed ? ('pending' as const) : ('active' as const),
      ...(moderationArmed ? {} : { publishedAt: now, expiresAt: expires }),
      /*
       * Consent to post this to Easy Rent's own social channels, recorded as
       * `whatsapp` since 0060: the consent template names Facebook, Instagram
       * and TikTok, so the owner's yes covered them and `assertImportConsent`
       * above has already proven it arrived. It read `ops` under the old
       * opt-out flow, which was the honest label then — the operator decided
       * alone.
       *
       * `consentSource === 'manual'` (0061) is that same situation again: the
       * template was never sent, so an operator attesting the owner said yes
       * is the honest `ops` label, not `whatsapp` — do not put `whatsapp` here
       * for a consent the template never asked for.
       *
       * Nothing else is needed to make it post: `offerSocialSharing` routes any
       * listing with socialConsentAt to enqueueIfAlreadyConsented once it is
       * live, from both the immediate path and the moderation sweeper.
       */
      ...(shareOnSocial
        ? {
            socialConsentAt: now,
            socialConsentSource: askedByTemplate ? ('whatsapp' as const) : ('ops' as const),
          }
        : {}),
    })
    .returning();

  await db.insert(listingContactNumbers).values(
    contactIds.map((contactNumberId) => ({
      listingId: listing.id,
      contactNumberId,
      isNew: true,
    }))
  );

  await db
    .update(postImports)
    .set({
      status: 'published',
      listingId: listing.id,
      updatedAt: now,
    })
    .where(eq(postImports.id, record.id));

  // Past this point the listing exists and the import says published. A failed
  // audit write, link mint or message must never bubble out and undo that.
  let notify: NotifyOutcome | 'deferred' = moderationArmed ? 'deferred' : 'dry_run';
  try {
    await logListingAction('listing_created', listing.id, opsUserId, {
      source: 'facebook_import',
      importId: record.id,
      sourceUrl: record.sourceUrl,
      resolvedVia: record.resolvedVia,
      newAccount: owner?.isNew ?? false,
    });
    await logAudit({
      action: 'post_import_published',
      entityType: 'post_import',
      entityId: record.id,
      userId: opsUserId,
      metadata: { listingId: listing.id, sourceUrl: record.sourceUrl, ownerUnconfirmed },
    });

    // ONLY when the listing is genuinely public. The template says the property
    // "is now listed" and links to it; sending that while moderation still has
    // it pending describes something the owner cannot see, and if the checks
    // then hold it, something that never appears. When moderation is armed the
    // sweeper sends this after it passes — the same division the intake
    // pipeline draws between publishedMessage and pendingReviewMessage.
    if (shareOnSocial) {
      await logListingAction('listing_social_consent_granted', listing.id, opsUserId, {
        source: 'ops',
        importId: record.id,
        // Named plainly so the record says whether a human was actually
        // asked, rather than leaving it inferred from a source string. False
        // on the manual-consent path: the operator attested permission, but
        // our consent template — which is what names Facebook/Instagram/
        // TikTok — was never actually sent to the owner.
        ownerAsked: askedByTemplate,
      });
      if (!moderationArmed) {
        // Already live, so there is no sweeper pass to wait for. When the
        // checks ARE armed the sweeper handles it, via offerSocialSharing.
        const { enqueueIfAlreadyConsented } = await import('@/lib/social/consent');
        await enqueueIfAlreadyConsented({ ...listing, socialConsentAt: now }).catch((err) =>
          console.error('[imports] social enqueue failed', err)
        );
      }
    }

    if (!moderationArmed) {
      notify = await notifyOwner(record, listing.id, listing.title, parsed.city, owner);
      await db
        .update(postImports)
        .set({ notifiedAt: new Date(), notifyOutcome: notify, updatedAt: new Date() })
        .where(eq(postImports.id, record.id));
    }

    await notifyOps(
      moderationArmed
        ? `Imported listing queued for automated checks: "${listing.title}" (#${listing.id})`
        : `Imported listing published: "${listing.title}" (#${listing.id}) — spot-check it`,
      `/dashboard/listings/${listing.id}`
    );
  } catch (err) {
    console.error(`[imports] post-publish follow-up failed for import ${record.id}`, err);
  }

  return {
    listingId: listing.id,
    live: !moderationArmed,
    notify,
    newAccount: owner?.isNew ?? false,
  };
}

/**
 * The description to publish: the operator's words, else the WHOLE advert.
 *
 * `composeDescription` runs the parsed text through `truncateDescription`
 * (lib/intake/parser/rule-parser.ts), which hard-clips at 400 characters and
 * appends an ellipsis. On a WhatsApp intake that is a sensible ceiling on a
 * landlord's own rambling; on an import it silently amputates an advert we
 * stored in full — `post_imports.raw_text` is unbounded `text` — and it is what
 * an operator sees as "the caption gets cut in the middle".
 *
 * The parser is NOT changed to fix this. `rule-parser.ts` is shared with the
 * live intake pipeline, so widening the clip there alters every intake listing
 * and needs a RULES_VERSION bump plus a `pnpm parser:probe` re-run. This is the
 * importer making its own choice about its own text.
 *
 * HOW AN EDIT IS RECOGNISED: the auto-composed description is a prefix of the
 * advert, give or take the ellipsis it added. Anything else is the operator's
 * writing and wins outright — they can see the original post and we cannot.
 *
 * THE PREFIX TEST COMPARES COLLAPSED WHITESPACE, and must. `composeDescription`
 * reads text that `normalize()` has already run `\s+ → ' '` over, so the
 * composed description holds spaces exactly where the advert holds newlines. A
 * byte-wise `full.startsWith(written)` is therefore false for every multi-line
 * advert — which is every real Facebook post — and this function used to answer
 * "the operator wrote that" about text it had composed itself. Measured
 * 2026-09-11 on a seven-line advert: the restore never fired.
 *
 * EVERY BRANCH IS SCRUBBED. Publishing an advert means publishing the part that
 * carries the phone number, and an imported number is `verified: false` by
 * definition — the contact system, its rate limits and its verified badge all
 * exist to stop a raw number appearing on a listing. `moderateListing` scrubs
 * descriptions, but only when moderation is ARMED; with it disarmed this insert
 * goes straight to `active` and nothing else would ever look. Scrubbing only
 * the fallback was the same bug wearing a second hat: the branch a multi-line
 * advert actually took was the unscrubbed one. An empty allow-list is the
 * correct one here — nobody has proven any of these numbers, whoever typed them.
 *
 * WHY `tidyImportedAdvert` RUNS ONLY ON THE FALLBACK. That branch is our own
 * composition of somebody else's post, so a duplicated headline and a row of
 * tofu boxes are artefacts we introduced and ours to clean up. The other branch
 * is the operator's writing, and they can see the original: if they left the
 * decorative squares in, that was a choice.
 */
export function importDescription(
  composed: string | null | undefined,
  rawText: string | null | undefined
): string {
  const full = rawText?.trim() ?? '';
  const written = composed?.trim() ?? '';

  // No length comparison: `startsWith` already implies one. Requiring the raw
  // text to be strictly LONGER meant an advert short enough to escape the
  // 400-character clip was handed back flattened — same words, every line break
  // and every bullet gone. A composed description that equals the whole advert
  // is still ours, and the raw text is the better copy of it.
  /*
   * `[*_~]` IS NEUTRALISED ON BOTH SIDES, and that is not cosmetic.
   *
   * `normalize()` in rule-parser.ts strips WhatsApp's bold/italic/strike
   * markers with `.replace(/[*_~]+/g, ' ')` BEFORE composing a description, so
   * the composed text is not a literal prefix of the raw text whenever either
   * character appears — and an underscore appears in almost every URL. A real
   * advert opening with `maps.app.goo.gl/…?g_st=awb` composed to `?g st=awb`,
   * the prefix test failed 45 characters in, `isAutoClip` went false, and the
   * 400-character clip was published as the description with every line break
   * gone. The same applies to any advert written with `*bold*`.
   *
   * Comparing like with like is the fix: both sides get the substitution the
   * parser already made, so the test asks the question it meant to ask — is
   * this composed text just our own clipped copy of the advert?
   */
  const collapse = (text: string) =>
    text
      .replace(/[*_~]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const isAutoClip =
    !!full &&
    !!written &&
    collapse(full).startsWith(collapse(written).replace(/…$/, '').trimEnd());

  // Tidy BEFORE the scrub, never after: the scrub is the security-relevant pass
  // and must be the last thing that reads this text. NOTHING below may fall
  // back to an unscrubbed candidate — an advert that is nothing but a phone
  // number scrubs to empty, and the old `|| written` reached past the scrub to
  // publish the number it had just removed.
  const primary = full && (!written || isAutoClip) ? tidyImportedAdvert(full) : written;

  for (const candidate of [primary, written]) {
    if (!candidate) continue;
    const cleaned = scrubContactNumbers(candidate, []).cleaned.trim();
    if (cleaned) return cleaned;
  }
  return IMPORT_DESCRIPTION_FALLBACK;
}

const IMPORT_DESCRIPTION_FALLBACK =
  'Listed by Easy Rent from the owner’s public advert. Details confirmed before publishing.';

/** Mint the self-service link and send the template. Owner-only by definition. */
async function notifyOwner(
  record: PostImport,
  listingId: number,
  listingTitle: string,
  city: string | null,
  owner: { userId: number } | null
): Promise<NotifyOutcome> {
  if (!owner || !record.ownerPhone) return 'dry_run';

  let token: string | null = null;
  let dashboardUrl = `${process.env.NEXT_PUBLIC_BASE_URL || 'https://easyrent.lk'}/listings/${listingId}`;
  try {
    const minted = await mintAccessLink({
      userId: owner.userId,
      listingId,
      channel: 'facebook_import',
    });
    token = minted.token;
    dashboardUrl = minted.dashboardUrl;
  } catch (err) {
    // A minting failure costs the owner their one-tap link, not their message.
    console.error('[imports] access link minting failed', err);
  }

  return notifyImportedOwner({
    userId: owner.userId,
    ownerName: record.ownerName,
    listingTitle,
    city,
    ownerPhone: record.ownerPhone,
    token,
    dashboardUrl,
  });
}

async function notifyOps(title: string, link?: string): Promise<void> {
  await createNotificationsForOpsAndAdmin({
    type: 'whatsapp_intake',
    title,
    ...(link ? { link } : {}),
  }).catch(() => {});
}

export function parsePayload(raw: string | null): ParsedIntake {
  if (!raw) return emptyParsed();
  try {
    const value = JSON.parse(raw) as ParsedIntake;
    return value && typeof value === 'object' ? value : emptyParsed();
  } catch {
    return emptyParsed();
  }
}

export function parsePhotoUrls(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function emptyParsed(): ParsedIntake {
  return {
    title: null,
    description: null,
    propertyType: null,
    address: null,
    city: null,
    district: null,
    bedrooms: null,
    bathrooms: null,
    rentPerMonth: null,
    depositMonths: null,
    missingFields: [],
    suspicious: false,
    suspicionReason: null,
  };
}
