/**
 * Post one slot of the area roundup to the Facebook Page and Instagram.
 *
 * Called by /api/cron/area-social-posts at 06:30 and 17:30 Colombo time, and
 * again half an hour later to retry anything that failed. Safe to call any
 * number of times for one slot: `social_area_posts.slot_key` is UNIQUE, a
 * platform's post id is saved the moment it publishes and it is never posted to
 * again, a retry first looks on the platform for a post an earlier run made but
 * did not live to record, and a retry
 * reuses the slot's original listings so Facebook and Instagram always show
 * the same collage.
 *
 * Each post is a CAROUSEL: the collage (homes numbered 1–4, with a headline),
 * then one slide per home with its price and facts, in the same order as the
 * caption's numbered lines, then a closing slide (see more, alerts, list free).
 *
 * Slots are PREPARED ahead: every run also picks the listings for the next
 * PREPARE_AHEAD slots (status 'prepared'), so the TikTok laptop task, which
 * runs at noon, can fetch the same slides and caption from
 * /api/social/area-img/<slot>.json and schedule identical posts. A prepared
 * slot is published by the normal claim; if a listing in it has gone inactive
 * by then it is re-picked rather than failing the post.
 *
 * This deliberately does NOT go through the per-listing sweeper in
 * lib/social/publish.ts or its landlord-consent gate. That pipeline posts a
 * landlord's advert as its own post and asks them first. A roundup is Easy
 * Rent advertising its marketplace with four tiles that each link to a public
 * listing page — the owner decided on 2026-12-17 that it may include listings
 * imported without the owner's confirmation.
 */

import { and, eq, lt, or } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { socialAreaPosts, type SocialAreaPost } from '@/lib/db/schema';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { findEligibleArea } from '@/lib/seo/area-eligibility';
import { facebookPageAdapter } from '@/lib/social/adapters/facebook-page';
import { instagramAdapter } from '@/lib/social/adapters/instagram';
import { sendTikTokDraft } from '@/lib/social/adapters/tiktok';
import { baseUrl } from '@/lib/social/config';
import { isDryRunPost, type SocialAdapter } from '@/lib/social/types';
import { AREAS, areasInOrderFor, layoutFor, nextSlotKeys, type RoundupArea } from './areas';
import { facebookCaption, instagramCaption, tiktokCaption, tiktokTitle, type CaptionInput } from './caption';
export { type CaptionInput } from './caption';
import { cardsForIds, findSlot, loadAreaCandidates, parseIds, parsePicks, lastShownSlots, type PhotoPicks } from './data';
import { choosePhotos, scorePhotos } from './photo-scenes';
import { inArea, listingCode, LISTINGS_PER_POST, rankCandidates, type RoundupCard } from './pick';

/** A claim older than this belongs to a run that died; the next tick may take it. */
const STALE_CLAIM_MS = 10 * 60 * 1000;
/** Slots picked in advance — enough for the noon TikTok task to see tonight's and tomorrow morning's. */
export const PREPARE_AHEAD = 2;

type Platform = 'facebook' | 'instagram';

export interface PlatformResult {
  ok: boolean;
  postId?: string;
  permalink?: string;
  dryRun?: boolean;
  error?: string;
  /** Already posted by an earlier run for this slot. */
  already?: boolean;
}

export type RoundupOutcome = (
  | { status: 'skipped'; slotKey: string; reason: string }
  | {
      status: 'posted' | 'partial' | 'failed';
      slotKey: string;
      area: string;
      listingIds: number[];
      imageUrls: string[];
      platforms: Partial<Record<Platform, PlatformResult>>;
      error?: string;
    }
) & { prepared?: Record<string, string>; tiktokDraft?: TikTokDraftOutcome };

export type TikTokDraftOutcome =
  | { status: 'sent' | 'already'; publishId: string; note?: string }
  | { status: 'skipped'; reason: string }
  | { status: 'failed'; error: string };

const imgBase = () => `${baseUrl().replace(/\/+$/, '')}/api/social/area-img`;

/** The collage. */
export function roundupImageUrl(slotKey: string): string {
  return `${imgBase()}/${slotKey}.jpg`;
}

/**
 * Bumped whenever the slides' design changes. The images are cached for a day
 * by URL, and a slot can be prepared (and fetched) hours before it posts, so
 * without this a redesign would publish the old pictures.
 */
export const SLIDE_DESIGN_VERSION = 4;

/** Collage, home 1..count, then the closing slide (count + 1) — the carousel, in order. */
export function roundupImageUrls(slotKey: string, count: number): string[] {
  const v = `?v=${SLIDE_DESIGN_VERSION}`;
  return [
    `${roundupImageUrl(slotKey)}${v}`,
    ...Array.from({ length: count + 1 }, (_, i) => `${imgBase()}/${slotKey}-${i + 1}.jpg${v}`),
  ];
}

interface Selection {
  area: RoundupArea;
  cards: RoundupCard[];
  picks: PhotoPicks;
}

/**
 * Listings examined per area before giving up on it. High because homes with
 * unusable photos are never shown, so they stay at the front of the ranking;
 * their verdicts are cached, so passing over them again is cheap.
 */
const MAX_EXAMINED = 40;

export class OutOfTimeError extends Error {}

/**
 * First area in this slot's rotation order with four homes that each have a
 * photo worth leading with (see photo-scenes.ts). A listing whose photos are
 * all bathrooms, bare rooms or unusable is passed over for the next one.
 * Throws OutOfTimeError past `deadline`, so a run never times out half-way —
 * the classifications it made are cached, and the next run finishes the job.
 */
async function selectFresh(slotKey: string, deadline = Date.now() + 60_000): Promise<Selection | null> {
  const [candidates, lastShown] = [await loadAreaCandidates(), await lastShownSlots(slotKey)];
  const byId = new Map(candidates.map((c) => [c.id, c]));
  for (const area of areasInOrderFor(slotKey)) {
    const ranked = rankCandidates(area, candidates, lastShown);
    if (ranked.length < LISTINGS_PER_POST) continue;
    const picks: PhotoPicks = {};
    const ids: number[] = [];
    for (const c of ranked.slice(0, MAX_EXAMINED)) {
      if (ids.length === LISTINGS_PER_POST) break;
      if (Date.now() > deadline) throw new OutOfTimeError('out of time choosing photos');
      const photos = byId.get(c.id)?.allPhotos ?? [];
      const scored = await scorePhotos(photos);
      // No classifier configured (local dev): the old first-photos behaviour.
      const chosen = scored === null ? photos.slice(0, 3) : choosePhotos(scored);
      if (!chosen?.length) continue;
      picks[String(c.id)] = chosen;
      ids.push(c.id);
    }
    if (ids.length < LISTINGS_PER_POST) continue;
    const cards = await cardsForIds(ids, picks);
    if (cards) return { area, cards, picks };
  }
  return null;
}

async function areaTotal(area: RoundupArea): Promise<number> {
  return (await loadAreaCandidates()).filter((c) => inArea(area, c.city)).length;
}

async function areaPageUrl(area: RoundupArea): Promise<string | null> {
  try {
    return (await findEligibleArea(area.page)) ? `${baseUrl().replace(/\/+$/, '')}/rentals/${area.page}` : null;
  } catch {
    return null;
  }
}

/**
 * Pick a future slot's listings without publishing. Idempotent: a slot that
 * already has a row (prepared, posted, anything) is left alone — unless
 * `force`, which re-picks a slot that is still 'prepared' and has published
 * nothing (ops: `?prepare=1&force=1`). A slot already on TikTok is NOT
 * protected by this check; re-pick only before the laptop task has run.
 */
export async function prepareSlot(slotKey: string, opts: { force?: boolean; deadline?: number } = {}): Promise<string> {
  const existing = await findSlot(slotKey);
  if (existing && !opts.force) return 'exists';
  if (existing && (existing.status !== 'prepared' || existing.facebookPostId || existing.instagramPostId)) {
    return `not re-picked: status ${existing.status}`;
  }
  const fresh = await selectFresh(slotKey, opts.deadline);
  if (!fresh) return 'no eligible area';
  if (existing) {
    await db
      .update(socialAreaPosts)
      .set({
        areaSlug: fresh.area.slug,
        listingIds: JSON.stringify(fresh.cards.map((c) => c.id)),
        photoPicks: JSON.stringify(fresh.picks),
        updatedAt: new Date(),
      })
      .where(eq(socialAreaPosts.id, existing.id));
    return `re-picked ${fresh.area.slug} ${JSON.stringify(fresh.cards.map((c) => c.id))}`;
  }
  const [row] = await db
    .insert(socialAreaPosts)
    .values({
      slotKey,
      areaSlug: fresh.area.slug,
      listingIds: JSON.stringify(fresh.cards.map((c) => c.id)),
      photoPicks: JSON.stringify(fresh.picks),
      layout: layoutFor(slotKey),
      status: 'prepared',
    })
    .onConflictDoNothing({ target: socialAreaPosts.slotKey })
    .returning();
  return row ? `prepared ${fresh.area.slug}` : 'exists';
}

/** Best-effort: a failure here must never fail the post that is due now. */
async function prepareAhead(slotKey: string, startedAt: number): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  // The route allows 300s; keep the photo checks well inside it, whatever
  // publishing and the TikTok draft have already used.
  const deadline = Math.min(Date.now() + 50_000, startedAt + 240_000);
  for (const key of nextSlotKeys(slotKey, PREPARE_AHEAD)) {
    try {
      out[key] = await prepareSlot(key, { deadline });
    } catch (err) {
      out[key] = `error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  return out;
}

/** Claim the slot. Returns the row this run now owns, or null if another run does. */
async function claim(slotKey: string, existing: SocialAreaPost | null, fresh: Selection | null) {
  if (!existing) {
    if (!fresh) return null;
    const [row] = await db
      .insert(socialAreaPosts)
      .values({
        slotKey,
        areaSlug: fresh.area.slug,
        listingIds: JSON.stringify(fresh.cards.map((c) => c.id)),
        photoPicks: JSON.stringify(fresh.picks),
        layout: layoutFor(slotKey),
        status: 'claimed',
      })
      .onConflictDoNothing({ target: socialAreaPosts.slotKey })
      .returning();
    return row ?? null;
  }
  // Retry a failed or partial slot, or one whose run died mid-claim. The
  // conditional UPDATE is the lock: of two concurrent retries, one matches.
  const [row] = await db
    .update(socialAreaPosts)
    .set({ status: 'claimed', updatedAt: new Date() })
    .where(
      and(
        eq(socialAreaPosts.id, existing.id),
        or(
          eq(socialAreaPosts.status, 'prepared'),
          eq(socialAreaPosts.status, 'failed'),
          eq(socialAreaPosts.status, 'partial'),
          and(
            eq(socialAreaPosts.status, 'claimed'),
            lt(socialAreaPosts.updatedAt, new Date(Date.now() - STALE_CLAIM_MS))
          )
        )
      )
    )
    .returning();
  return row ?? null;
}

/** Fetch every slide once ourselves: proves they render, and warms the CDN before Meta asks. */
async function warmImages(urls: string[]): Promise<string | null> {
  // Sequential: each render decodes up to three full-size photos.
  for (const url of urls) {
    const name = url.slice(url.lastIndexOf('/') + 1).replace(/\?.*$/, '');
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (!res.ok) return `${name} returned HTTP ${res.status}`;
      if (!(res.headers.get('content-type') ?? '').startsWith('image/jpeg')) return `${name} is not a JPEG`;
      await res.arrayBuffer();
    } catch (err) {
      return `${name} fetch failed: ${err instanceof Error ? err.message : String(err)}`;
    }
  }
  return null;
}

async function publishTo(
  adapter: SocialAdapter,
  caption: string,
  imageUrls: string[],
  listingUrl: string,
  firstListingId: number
): Promise<PlatformResult> {
  try {
    const res = await adapter.publish({ listingId: firstListingId, caption, imageUrls, listingUrl });
    if (!res.ok) return { ok: false, error: res.error };
    return { ok: true, postId: res.remotePostId, permalink: res.permalink, dryRun: isDryRunPost(res.remotePostId) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** A post this old belongs to an earlier slot, never to this one's first attempt. */
const SAME_SLOT_MS = 6 * 60 * 60 * 1000;

/** Errors after which the platform may have published anyway. */
const MAYBE_PUBLISHED_RE = /time(d )?\s?out|abort|fetch failed|network|empty response|HTTP 5\d\d|unknown error|could not check/i;

/**
 * Publish on a retry, unless an earlier attempt already did.
 *
 * A run can die, or Graph can time out, after the post is up and before we
 * have its id. So look for a recent post naming all of this slot's listings
 * and adopt it. If the platform will not say, and the earlier attempt may have
 * got through, do NOT post: a missed slot is better than a visible duplicate.
 */
async function publishOnRetry(
  adapter: SocialAdapter,
  previous: SocialAreaPost,
  listingIds: number[],
  publish: () => Promise<PlatformResult>
): Promise<PlatformResult> {
  if (!adapter.recentPosts || !adapter.isConfigured()) return publish();
  const recent = await adapter.recentPosts().catch((err) => ({
    ok: false as const,
    error: err instanceof Error ? err.message : String(err),
  }));
  if (recent.ok) {
    const codes = listingIds.map((id) => new RegExp(`${listingCode(id)}(?!\\d)`));
    const found = recent.posts.find(
      (p) => Date.now() - p.createdAt.getTime() < SAME_SLOT_MS && codes.every((c) => c.test(p.caption))
    );
    return found ? { ok: true, postId: found.id, permalink: found.permalink, already: true } : publish();
  }
  const maybePublished = previous.status === 'claimed' || MAYBE_PUBLISHED_RE.test(previous.error ?? '');
  return maybePublished
    ? { ok: false, error: `could not check for an earlier post, so not posting again (${recent.error})` }
    : publish();
}

export async function runAreaRoundup(slotKey: string): Promise<RoundupOutcome> {
  const startedAt = Date.now();
  const outcome = await runSlot(slotKey);
  let tiktokDraft: TikTokDraftOutcome | undefined;
  if (isFeatureEnabled('areaPostTikTokDrafts')) {
    // Best-effort: Facebook and Instagram are already out.
    tiktokDraft = await draftToTikTok(slotKey, startedAt).catch((err) => ({
      status: 'failed' as const,
      error: err instanceof Error ? err.message : String(err),
    }));
    if (tiktokDraft.status === 'failed') console.error('[area-posts] tiktok draft failed', slotKey, tiktokDraft.error);
  }
  // After the due slot, so its listings count as recently shown.
  const prepared = await prepareAhead(slotKey, startedAt);
  return { ...outcome, ...(tiktokDraft ? { tiktokDraft } : {}), prepared };
}

/** A draft can take up to ~110s of the route's 300; past this, leave it for the :30 run. */
const DRAFT_START_LIMIT_MS = 180_000;

/**
 * Send a slot that is out on Facebook/Instagram to the TikTok inbox. Runs on
 * the :30 retry too, where the slot itself is already posted, so a failed
 * draft gets a second try. A slot with a publish id is never sent again.
 */
export async function draftToTikTok(slotKey: string, startedAt = Date.now()): Promise<TikTokDraftOutcome> {
  const row = await findSlot(slotKey);
  if (row?.tiktokPublishId) return { status: 'already', publishId: row.tiktokPublishId };
  if (!row || (row.status !== 'posted' && row.status !== 'partial')) {
    return { status: 'skipped', reason: `slot is ${row?.status ?? 'missing'}` };
  }
  if (Date.now() - startedAt > DRAFT_START_LIMIT_MS) {
    return { status: 'skipped', reason: 'out of time; the :30 run sends it' };
  }
  const area = AREAS.find((a) => a.slug === row.areaSlug);
  const cards = area ? await cardsForIds(parseIds(row.listingIds), parsePicks(row.photoPicks)) : null;
  if (!area || !cards) return { status: 'skipped', reason: 'a listing in this slot is no longer active' };

  const res = await sendTikTokDraft({
    title: tiktokTitle(area),
    description: tiktokCaption(await captionInputFor(slotKey, area, cards)),
    imageUrls: roundupImageUrls(slotKey, cards.length),
  });
  await db
    .update(socialAreaPosts)
    .set(
      res.ok
        ? { tiktokPublishId: res.publishId, tiktokDraftSentAt: new Date(), tiktokError: null }
        : { tiktokError: res.error }
    )
    .where(eq(socialAreaPosts.id, row.id));
  return res.ok
    ? { status: 'sent', publishId: res.publishId, ...(res.note ? { note: res.note } : {}) }
    : { status: 'failed', error: res.error };
}

/** Everything the caption needs beyond the cards. Shared with the .json manifest. */
export async function captionInputFor(slotKey: string, area: RoundupArea, cards: RoundupCard[]): Promise<CaptionInput> {
  return { slotKey, area, cards, areaTotal: await areaTotal(area), baseUrl: baseUrl(), areaUrl: await areaPageUrl(area) };
}

async function runSlot(slotKey: string): Promise<RoundupOutcome> {
  const existing = await findSlot(slotKey);
  if (existing?.status === 'posted') return { status: 'skipped', slotKey, reason: 'already posted' };

  let fresh: Selection | null = null;
  if (!existing) {
    try {
      fresh = await selectFresh(slotKey);
    } catch (err) {
      if (!(err instanceof OutOfTimeError)) throw err;
      return { status: 'skipped', slotKey, reason: 'out of time choosing photos; the :30 retry continues' };
    }
  }
  if (!existing && !fresh) {
    return { status: 'skipped', slotKey, reason: `no area has ${LISTINGS_PER_POST} eligible listings` };
  }

  const row = await claim(slotKey, existing, fresh);
  if (!row) return { status: 'skipped', slotKey, reason: 'another run holds this slot' };

  let area = AREAS.find((a) => a.slug === row.areaSlug);
  let listingIds = parseIds(row.listingIds);
  let imageUrls = roundupImageUrls(slotKey, listingIds.length);
  const fail = async (error: string): Promise<RoundupOutcome> => {
    await db
      .update(socialAreaPosts)
      .set({ status: 'failed', error, updatedAt: new Date() })
      .where(eq(socialAreaPosts.id, row.id));
    return { status: 'failed', slotKey, area: row.areaSlug, listingIds, imageUrls, platforms: {}, error };
  };

  let cards = fresh?.cards ?? (await cardsForIds(listingIds, parsePicks(row.photoPicks)));
  // A slot prepared hours ago may hold a home that has since gone. Nothing has
  // been published from it yet, so pick again instead of losing the slot.
  const untouched = existing?.status === 'prepared' && !row.facebookPostId && !row.instagramPostId;
  if ((!cards || !area) && untouched) {
    const again = await selectFresh(slotKey).catch((err) => {
      if (err instanceof OutOfTimeError) return null;
      throw err;
    });
    if (again) {
      area = again.area;
      cards = again.cards;
      listingIds = cards.map((c) => c.id);
      imageUrls = roundupImageUrls(slotKey, listingIds.length);
      await db
        .update(socialAreaPosts)
        .set({
          areaSlug: area.slug,
          listingIds: JSON.stringify(listingIds),
          photoPicks: JSON.stringify(again.picks),
          updatedAt: new Date(),
        })
        .where(eq(socialAreaPosts.id, row.id));
    }
  }
  if (!area) return fail(`Unknown area ${row.areaSlug}`);
  if (!cards) return fail('A listing in this slot is no longer active');

  const warmError = await warmImages(imageUrls);
  if (warmError) return fail(warmError);

  const captionInput = await captionInputFor(slotKey, area, cards);
  const landing = captionInput.areaUrl ?? `${baseUrl().replace(/\/+$/, '')}/listings`;

  const platforms: Partial<Record<Platform, PlatformResult>> = {};
  // Saved at once, not with the final status: a run killed in between would
  // leave a live post nobody knows about, and the retry would post it again.
  const save = (set: Partial<typeof socialAreaPosts.$inferInsert>) =>
    db.update(socialAreaPosts).set({ ...set, updatedAt: new Date() }).where(eq(socialAreaPosts.id, row.id));
  const send = (adapter: SocialAdapter, caption: string) => {
    const publish = () => publishTo(adapter, caption, imageUrls, landing, cards[0].id);
    const isRetry = existing !== null && existing.status !== 'prepared';
    return isRetry ? publishOnRetry(adapter, existing, listingIds, publish) : publish();
  };

  if (isFeatureEnabled('socialPublishFacebookPage')) {
    platforms.facebook = row.facebookPostId
      ? { ok: true, postId: row.facebookPostId, already: true }
      : await send(facebookPageAdapter, facebookCaption(captionInput));
    if (platforms.facebook.ok && !row.facebookPostId) {
      await save({
        facebookPostId: platforms.facebook.postId,
        facebookPermalink: platforms.facebook.permalink ?? null,
      });
    }
  }
  if (isFeatureEnabled('socialPublishInstagram')) {
    platforms.instagram = row.instagramPostId
      ? { ok: true, postId: row.instagramPostId, already: true }
      : await send(instagramAdapter, instagramCaption(captionInput));
    if (platforms.instagram.ok && !row.instagramPostId) {
      await save({
        instagramPostId: platforms.instagram.postId,
        instagramPermalink: platforms.instagram.permalink ?? null,
      });
    }
  }

  const results = Object.values(platforms);
  const okCount = results.filter((r) => r.ok).length;
  const status: 'posted' | 'partial' | 'failed' =
    results.length === 0 ? 'failed' : okCount === results.length ? 'posted' : okCount > 0 ? 'partial' : 'failed';
  const error =
    results.length === 0
      ? 'Both the Facebook Page and Instagram sub-switches are off'
      : (Object.entries(platforms) as [Platform, PlatformResult][])
          .filter(([, r]) => !r.ok)
          .map(([p, r]) => `${p}: ${r.error}`)
          .join(' | ') || null;

  await save({ status, error });

  return {
    status,
    slotKey,
    area: area.slug,
    listingIds,
    imageUrls,
    platforms,
    ...(error ? { error } : {}),
  };
}
