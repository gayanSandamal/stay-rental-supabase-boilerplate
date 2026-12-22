import { NextRequest, NextResponse } from 'next/server';
import { parseRent } from '@/lib/listings/rent';
import { db } from '@/lib/db/drizzle';
import { listings, listingContactNumbers, userContactNumbers, businessAccountMembers, users, whatsappIntakes } from '@/lib/db/schema';
import { normalizeLocation, DISTRICTS } from '@/lib/intake/parser/gazetteer';
import { getUser } from '@/lib/db/queries';
import { eq, and, inArray, or } from 'drizzle-orm';
import { logListingAction } from '@/lib/db/audit-logger';
import { getFeatureValue, isFeatureEnabled } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { loadLocations } from '@/lib/locations/store';
import {
  adoptOrphanPhotos,
  derivePhotos,
  parseManifest,
  parsePhotos,
  reconcileManifest,
  serializeManifest,
} from '@/lib/images/manifest';
import { resolveUpfront } from '@/lib/listings/upfront';
import { photoCap } from '@/lib/images/cap';
import { unhostedPhotos } from '@/lib/images/photo-urls';
import { isModerationConfigured } from '@/lib/moderation/config';
import { isUserPremium } from '@/lib/subscription';
import { sendListingApprovedToLandlord, sendListingRejectedToLandlord } from '@/lib/email';
import { bodyTouchesTrustFields, patchListingSchema } from '@/lib/listings/patch-schema';
import { activationExpiresAt } from '@/lib/listings/activation-expiry';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = params instanceof Promise ? await params : params;
    const listingId = Number(resolvedParams.id);

    if (isNaN(listingId) || listingId <= 0) {
      return NextResponse.json({ error: 'Invalid listing ID' }, { status: 400 });
    }

    const parsed = patchListingSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request body', details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }
    const {
      status,
      verified,
      visited,
      verifiedAt,
      visitedAt,
      rejectionReason,
      rejectedAt,
    } = parsed.data;

    // Verify listing exists
    const listing = await db.query.listings.findFirst({
      where: eq(listings.id, listingId),
      with: {
        landlord: true,
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Check permissions
    const isAdminOrOps = user.role === 'admin' || user.role === 'ops';
    const isOwner = listing.landlord?.userId === user.id || listing.createdBy === user.id;

    if (!isAdminOrOps && !isOwner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Reject the whole request rather than silently dropping the field, so a
    // caller is never told "ok" for a badge it did not get.
    if (!isAdminOrOps && bodyTouchesTrustFields(parsed.data)) {
      return NextResponse.json(
        { error: 'Only ops or admin can set verification status' },
        { status: 403 }
      );
    }

    // Landlords can only:
    // 1. Change status from rejected to pending (re-request review)
    // 2. Archive their own listings
    if (!isAdminOrOps && status !== undefined) {
      if (listing.status === 'rejected' && status === 'pending') {
        // Allow re-request review
      } else if (status === 'archived') {
        // Allow owners to archive their listings
        if (!isOwner) {
          return NextResponse.json({
            error: 'You can only archive your own listings'
          }, { status: 403 });
        }
      } else {
        return NextResponse.json({
          error: 'You can only request re-review for rejected listings or archive your listings'
        }, { status: 403 });
      }
    }

    // Published without the owner's consent (0069): it cannot be verified. An
    // approval that carries verified: true still goes through, minus the badge;
    // a request for the badge alone has nothing left to do.
    if (verified === true && listing.ownerUnconfirmed && status === undefined && visited === undefined) {
      return NextResponse.json(
        { error: 'The owner has not confirmed this listing, so it cannot be marked verified.' },
        { status: 409 }
      );
    }

    // Build update object
    const updates: any = {};

    if (status !== undefined) {
      updates.status = status;
      
      // Going live: stamp the first-publish date once, and make sure the expiry
      // is in the future. Re-approving an EXPIRED listing used to keep its past
      // expiresAt, so the expire-listings cron undid the approval within 15
      // minutes of the landlord being told it was live. See activationExpiresAt.
      if (status === 'active' && listing.status !== 'active') {
        const now = new Date();
        if (!listing.publishedAt) updates.publishedAt = now;
        const expiresAt = activationExpiresAt(
          listing.expiresAt,
          now,
          Number(getFeatureValue('listingExpirationDays') ?? 90)
        );
        if (expiresAt !== listing.expiresAt) updates.expiresAt = expiresAt;
      }
    }

    // Second layer. The 403 above already rejected these for non-ops callers;
    // this makes it structurally impossible for a future edit to the guard
    // above to re-open the hole without also deleting this condition.
    if (isAdminOrOps) {
      // Approving must not hand a badge to a listing whose owner never agreed
      // to it (0069). The approve button always sends verified: true.
      if (verified !== undefined && !(verified && listing.ownerUnconfirmed)) {
        updates.verified = verified;
        if (verified && !verifiedAt) {
          updates.verifiedAt = new Date();
          updates.verifiedBy = user.id;
        } else if (!verified) {
          updates.verifiedAt = null;
          updates.verifiedBy = null;
        } else if (verifiedAt) {
          updates.verifiedAt = new Date(verifiedAt);
          updates.verifiedBy = user.id;
        }
      }

      if (visited !== undefined) {
        updates.visited = visited;
        if (visited && !visitedAt) {
          updates.visitedAt = new Date();
          updates.visitedBy = user.id;
        } else if (!visited) {
          updates.visitedAt = null;
          updates.visitedBy = null;
        } else if (visitedAt) {
          updates.visitedAt = new Date(visitedAt);
          updates.visitedBy = user.id;
        }
      }
    }

    // Handle rejection
    if (status === 'rejected' && rejectionReason) {
      updates.rejectionReason = rejectionReason;
      updates.rejectedAt = rejectedAt ? new Date(rejectedAt) : new Date();
      updates.rejectedBy = user.id;
    }

    // Clear rejection fields if status changes from rejected to something else
    if (status !== undefined && status !== 'rejected' && listing.status === 'rejected') {
      updates.rejectionReason = null;
      updates.rejectedAt = null;
      updates.rejectedBy = null;
    }

    // Update listing
    const [updatedListing] = await db
      .update(listings)
      .set(updates)
      .where(eq(listings.id, listingId))
      .returning();

    // Audit log
    const auditAction = status === 'active' ? 'listing_approved' as const
      : status === 'rejected' ? 'listing_rejected' as const
      : status === 'archived' ? 'listing_archived' as const
      : 'listing_updated' as const;

    await logListingAction(auditAction, listingId, user.id, {
      previousStatus: listing.status,
      newStatus: status ?? listing.status,
      rejectionReason: updates.rejectionReason ?? null,
    });

    // Send email notifications for status changes (non-blocking)
    if (listing.landlord) {
      const landlordUser = await db.query.users.findFirst({
        where: eq(users.id, listing.landlord.userId),
      });

      if (landlordUser) {
        if (status === 'active' && listing.status !== 'active') {
          sendListingApprovedToLandlord(
            landlordUser.email,
            landlordUser.name || landlordUser.email,
            updatedListing.title,
            listingId
          ).catch(() => {});
        } else if (status === 'rejected' && rejectionReason) {
          sendListingRejectedToLandlord(
            landlordUser.email,
            landlordUser.name || landlordUser.email,
            updatedListing.title,
            listingId,
            rejectionReason
          ).catch(() => {});
        }
      }
    }

    // WhatsApp-originated listings: email goes to an unmonitored placeholder
    // address, so keep the "we'll message you when it's live" promise on the
    // channel the landlord actually uses. Awaited (a dangling promise dies
    // when the serverless response returns) but never able to fail the PATCH.
    if (
      (status === 'active' && listing.status !== 'active') ||
      (status === 'rejected' && rejectionReason)
    ) {
      try {
        await notifyWhatsAppOwner(listingId, updatedListing.title, status, rejectionReason ?? null);
      } catch (err) {
        console.error('[listings PATCH] WhatsApp owner notify failed', err);
      }
    }

    // Manual ops approval is one of the three ways a listing first goes live,
    // so it owes what the moderation sweeper does on a pass: the imported
    // owner's notice, then the social-sharing offer. Without these, every
    // ops-approved listing silently skips both.
    if (status === 'active' && listing.status !== 'active') {
      // An imported listing has no intake row, so notifyWhatsAppOwner above
      // returned without sending — its owner has never messaged us, there is no
      // 24-hour window, and they get the approved template instead. Returns
      // null for every other origin, which is the common case.
      try {
        const { notifyImportedOwnerForListing } = await import('@/lib/imports/notify');
        await notifyImportedOwnerForListing(listingId);
      } catch (err) {
        console.error('[listings PATCH] imported-owner notice failed', err);
      }
      try {
        const { promptForSocialConsent, enqueueIfAlreadyConsented } = await import(
          '@/lib/social/consent'
        );
        if (updatedListing.socialConsentAt) {
          await enqueueIfAlreadyConsented(updatedListing);
        } else {
          await promptForSocialConsent(updatedListing);
        }
      } catch (err) {
        console.error('[listings PATCH] social consent offer failed', err);
      }
    }

    // Leaving `active` must take down anything already published on our own
    // social accounts — the listing is gone, the advert should not outlive it.
    if (listing.status === 'active' && status && status !== 'active') {
      try {
        const { pullDownForListing } = await import('@/lib/social/publish');
        await pullDownForListing(listingId, `Listing set to ${status}`);
      } catch (err) {
        console.error('[listings PATCH] social pull-down failed', err);
      }
    }

    return NextResponse.json(
      { success: true, listing: updatedListing },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error updating listing:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update listing' },
      { status: 500 }
    );
  }
}

/**
 * Chat reply for approval/rejection of a WhatsApp-originated listing. Lazy
 * import keeps the channel layer out of this route's module graph for the
 * (majority) non-WhatsApp requests.
 */
async function notifyWhatsAppOwner(
  listingId: number,
  title: string,
  status: 'active' | 'rejected',
  rejectionReason: string | null
): Promise<void> {
  const intake = await db.query.whatsappIntakes.findFirst({
    where: eq(whatsappIntakes.listingId, listingId),
  });
  if (!intake?.fromNumber) return;
  const { sendWhatsAppText } = await import('@/lib/intake/channels/whatsapp/send');
  const base = process.env.NEXT_PUBLIC_BASE_URL || 'https://easyrent.lk';
  const message =
    status === 'active'
      ? `🎉 Your listing "${title}" is now live on Easy Rent:\n${base}/listings/${listingId}\n\nTenants will call or WhatsApp you directly.`
      : `Your listing "${title}" couldn't be approved: ${rejectionReason}.\nReply here if you have questions — our team can help.`;
  const sent = await sendWhatsAppText(intake.fromNumber, message);
  if (!sent) {
    // Manual review routinely takes >24h, putting this send outside Meta's
    // customer-service window (error 131047). WhatsApp is these landlords'
    // ONLY channel — a silent drop means they never learn the outcome.
    const { createNotificationsForOpsAndAdmin } = await import('@/lib/notifications');
    await createNotificationsForOpsAndAdmin({
      type: 'whatsapp_intake',
      title: `Listing #${listingId} ${status === 'active' ? 'approved' : 'rejected'} but the WhatsApp notice failed — contact the owner manually`,
      link: `/dashboard/listings/${listingId}`,
    });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    // Flags are read below (moderation queueing); the snapshot must be loaded first.
    await loadFeatureFlags();
    // Town catalogue for the matcher. Cached per instance behind a TTL, so
    // this is a no-op after the first call — same contract as the flags above.
    await loadLocations();
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = params instanceof Promise ? await params : params;
    const listingId = Number(resolvedParams.id);

    if (isNaN(listingId) || listingId <= 0) {
      return NextResponse.json({ error: 'Invalid listing ID' }, { status: 400 });
    }

    const body = await request.json();

    // Verify listing exists
    const listing = await db.query.listings.findFirst({
      where: eq(listings.id, listingId),
      with: {
        landlord: true,
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Check permissions
    const isAdminOrOps = user.role === 'admin' || user.role === 'ops';
    const isOwner = listing.landlord?.userId === user.id || listing.createdBy === user.id;

    if (!isAdminOrOps && !isOwner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Validate contact numbers if provided
    if (body.contactNumbers !== undefined) {
      if (!Array.isArray(body.contactNumbers) || body.contactNumbers.length === 0) {
        return NextResponse.json(
          { error: 'At least one contact number is required' },
          { status: 400 }
        );
      }
    }

    // Helper function to convert empty strings to null for numeric fields
    const toNumberOrNull = (value: any): number | null => {
      if (value === null || value === undefined || value === '') return null;
      const num = Number(value);
      return isNaN(num) ? null : num;
    };

    // Helper function to convert empty strings to null for string fields
    const toStringOrNull = (value: any): string | null => {
      if (value === null || value === undefined) return null;
      const str = String(value).trim();
      return str === '' ? null : str;
    };

    const editLocation = normalizeLocation(body.city, body.district);
    // A landlord/admin explicitly picking a district from the closed 25-option
    // select (not free text) wins over the town-name-derived one — see the
    // matching comment in app/api/listings/route.ts. Without this, a listing
    // whose city collides with a same-named town in the wrong district (e.g.
    // "Munhena" exists in both Kalutara and Badulla) can never be corrected
    // through the edit form: normalizeLocation always re-derives the same
    // wrong district from the unchanged city on every save.
    const explicitDistrict =
      typeof body.district === 'string' && (DISTRICTS as readonly string[]).includes(body.district)
        ? body.district
        : null;

    // Written back onto the body so the re-approval diff below compares what
    // will be STORED: the form seeds a default deposit even when the listing
    // uses key money, and that must not read as an edit.
    const upfront = resolveUpfront(body);
    if ('error' in upfront) {
      return NextResponse.json({ error: upfront.error }, { status: 400 });
    }
    body.depositMonths = upfront.depositMonths;
    body.keyMoney = upfront.keyMoney;

    const rent =
      body.rentPerMonth === undefined
        ? parseRent(listing.rentPerMonth)
        : parseRent(body.rentPerMonth);

    // Prepare update data (only allow editing of listing content, not status/approval fields)
    const updates: any = {
      title: body.title,
      description: toStringOrNull(body.description),
      address: body.address,
      // Same canonicalisation as create: an edit must not be able to reintroduce
      // a spelling the `eq`-matched city filter can never find.
      city: editLocation.city || 'Colombo',
      district: explicitDistrict ?? editLocation.district,
      latitude: toNumberOrNull(body.latitude),
      longitude: toNumberOrNull(body.longitude),
      propertyType: toStringOrNull(body.propertyType),
      bedrooms: Number(body.bedrooms),
      bathrooms: toNumberOrNull(body.bathrooms),
      areaSqft: toNumberOrNull(body.areaSqft),
      // Empty means no stated price (0069), never zero.
      rentPerMonth: rent === null ? null : String(rent),
      ...(body.priceNegotiable !== undefined
        ? { priceNegotiable: Boolean(body.priceNegotiable) }
        : {}),
      // The owner editing their own listing is them claiming it.
      ...(isAdminOrOps ? {} : { ownerUnconfirmed: false }),
      depositMonths: upfront.depositMonths,
      keyMoney: upfront.keyMoney,
      utilitiesIncluded: Boolean(body.utilitiesIncluded),
      serviceCharge: toNumberOrNull(body.serviceCharge),
      powerBackup: toStringOrNull(body.powerBackup),
      waterSource: toStringOrNull(body.waterSource),
      waterTankSize: toNumberOrNull(body.waterTankSize),
      hasFiber: Boolean(body.hasFiber),
      fiberISPs: toStringOrNull(body.fiberISPs),
      acUnits: toNumberOrNull(body.acUnits),
      fans: toNumberOrNull(body.fans),
      ventilation: toStringOrNull(body.ventilation),
      isGated: Boolean(body.isGated),
      hasGuard: Boolean(body.hasGuard),
      hasCCTV: Boolean(body.hasCCTV),
      hasBurglarBars: Boolean(body.hasBurglarBars),
      parking: Boolean(body.parking),
      parkingSpaces: toNumberOrNull(body.parkingSpaces),
      petsAllowed: Boolean(body.petsAllowed),
      noticePeriodDays: toNumberOrNull(body.noticePeriodDays) ?? 30,
      isTemporary: Boolean(body.isTemporary),
      photos: body.photos && Array.isArray(body.photos) && body.photos.length > 0
        ? JSON.stringify(body.photos) 
        : null,
      updatedAt: new Date(),
    };

    if (body.exclusive !== undefined && (isAdminOrOps || isUserPremium(user))) {
      updates.exclusive = Boolean(body.exclusive);
    }

    // Re-approval on edit.
    //
    // This used to unpublish on `body[field] !== undefined`, but the FormBuilder
    // always submits the whole config — so EVERY save took a live listing dark,
    // including a photos-only reorder. Compare against the stored row instead.
    const CONTENT_FIELDS = [
      'title', 'description', 'address', 'city', 'district', 'latitude', 'longitude',
      'propertyType', 'bedrooms', 'bathrooms', 'areaSqft', 'rentPerMonth', 'priceNegotiable', 'depositMonths', 'keyMoney',
      'utilitiesIncluded', 'serviceCharge', 'powerBackup', 'waterSource', 'waterTankSize',
      'hasFiber', 'fiberISPs', 'acUnits', 'fans', 'ventilation', 'isGated', 'hasGuard',
      'hasCCTV', 'hasBurglarBars', 'parking', 'parkingSpaces', 'petsAllowed',
      'noticePeriodDays', 'isTemporary',
    ] as const;

    const norm = (v: unknown) =>
      v === undefined || v === null || v === '' ? null : String(v);
    const textChanged = CONTENT_FIELDS.some(
      (f) => body[f] !== undefined && norm(body[f]) !== norm((listing as any)[f])
    );

    // Photos: only genuinely NEW URLs matter. Anything already in the manifest
    // (as a published derivative or as an original) keeps its verdict, which is
    // what makes re-approval on edit nearly free. `reconcileManifest` does the
    // matching, ordering and removals in one place.
    const submittedPhotos: string[] = Array.isArray(body.photos) ? body.photos : [];
    const currentPhotos = parsePhotos(listing.photos);

    // Grandfathered: refuse only if the landlord is submitting MORE than the cap
    // and more than the listing already has. Otherwise lowering the cap would
    // brick editing (or even reordering) every existing over-cap listing.
    // Only NEW photos must be hosted URLs: an inline photo already on the
    // listing is grandfathered so a plain text edit still saves (the repair
    // script, scripts/externalize-inline-photos.ts, moves those to storage).
    const newInline = unhostedPhotos(submittedPhotos.filter((p) => !currentPhotos.includes(p)));
    if (newInline.length > 0) {
      return NextResponse.json(
        {
          error: 'Some photos did not finish uploading. Remove them and upload again.',
          code: 'PHOTO_NOT_UPLOADED',
        },
        { status: 400 }
      );
    }
    const cap = photoCap();
    const editCeiling = Math.max(cap, currentPhotos.length);
    if (submittedPhotos.length > editCeiling) {
      return NextResponse.json(
        {
          error: `A listing can have at most ${cap} photos`,
          code: 'PHOTO_LIMIT_EXCEEDED',
          max: cap,
          submitted: submittedPhotos.length,
        },
        { status: 400 }
      );
    }

    // Adopt before reconciling: a manifest that under-covers `photos` would
    // otherwise treat the uncovered URLs as newly added on every save.
    const manifest = adoptOrphanPhotos(parseManifest(listing.photosManifest), currentPhotos).entries;
    const reconciled = reconcileManifest(manifest, submittedPhotos);
    const photosChanged =
      reconciled.added > 0 ||
      reconciled.removed > 0 ||
      (body.photos !== undefined && submittedPhotos.length !== currentPhotos.length);

    if (textChanged || photosChanged) {
      // Queue the automated checks. New photos are appended as unverified
      // originals so they are never published before passing.
      // Gate on the KEY too (I6): the flag alone, with no provider configured,
      // parks every new photo as `queued` with nothing to ever release it.
      if (isFeatureEnabled('enableListingModeration') && isModerationConfigured()) {
        updates.photosManifest = serializeManifest(reconciled.entries);
        // The manifest, not the submitted array, decides what is public — so a
        // photo added here is invisible until it passes. Without this an
        // ops/admin edit (which does not set `pending` below) would publish an
        // unchecked photo immediately.
        const publishable = derivePhotos(reconciled.entries);
        updates.photos = publishable.length ? JSON.stringify(publishable) : null;
        updates.moderationStatus = 'queued';
        updates.moderationAttempts = 0;
      }

      // An ops/admin edit IS the correction, so it must not be sent back to the
      // machine that flagged it — but a landlord's edit unpublishes pending
      // review, exactly as before. publishedAt/expiresAt are preserved either way.
      if (!isAdminOrOps && listing.status === 'active') {
        updates.status = 'pending';
      }
    }

    // Update listing
    const [updatedListing] = await db
      .update(listings)
      .set(updates)
      .where(eq(listings.id, listingId))
      .returning();

    // Update contact numbers if provided
    if (body.contactNumbers !== undefined) {
      try {
        // Get business account membership if applicable
        const businessMember = updatedListing.businessAccountId
          ? await db.query.businessAccountMembers.findFirst({
              where: and(
                eq(businessAccountMembers.userId, user.id),
                eq(businessAccountMembers.businessAccountId, updatedListing.businessAccountId),
                eq(businessAccountMembers.isActive, true)
              ),
            })
          : null;

        // Get existing contact number links to track changes
        const existingLinks = await db.query.listingContactNumbers.findMany({
          where: eq(listingContactNumbers.listingId, listingId),
        });
        const existingContactNumberIds = existingLinks.map(link => link.contactNumberId);

        // Delete existing contact number links
        await db
          .delete(listingContactNumbers)
          .where(eq(listingContactNumbers.listingId, listingId));

        // Add new contact number links if provided
        if (Array.isArray(body.contactNumbers) && body.contactNumbers.length > 0) {
          const contactConditions: any[] = [
            inArray(userContactNumbers.id, body.contactNumbers),
            eq(userContactNumbers.isActive, true),
          ];

          // Add ownership condition
          if (businessMember && updatedListing.businessAccountId) {
            contactConditions.push(
              or(
                eq(userContactNumbers.userId, user.id),
                eq(userContactNumbers.businessAccountId, updatedListing.businessAccountId)
              )
            );
          } else {
            contactConditions.push(eq(userContactNumbers.userId, user.id));
          }

          const validContactNumbers = await db.query.userContactNumbers.findMany({
            where: and(...contactConditions),
          });

          if (validContactNumbers.length > 0) {
            // Track which contact numbers are new vs existing, and which have been changed
            const contactNumbersToLink = validContactNumbers.map((cn) => {
              const isNew = !existingContactNumberIds.includes(cn.id);
              
              // Check if the contact number was modified after it was linked to this listing
              let wasChanged = false;
              if (!isNew) {
                const existingLink = existingLinks.find(l => l.contactNumberId === cn.id);
                if (existingLink && cn.updatedAt) {
                  const linkCreatedAt = new Date(existingLink.linkedAt || existingLink.createdAt).getTime();
                  const contactUpdatedAt = new Date(cn.updatedAt).getTime();
                  // If contact was updated after it was linked, mark as changed
                  wasChanged = contactUpdatedAt > linkCreatedAt;
                }
              }

              const existingLink = existingLinks.find(l => l.contactNumberId === cn.id);
              return {
                listingId: listingId,
                contactNumberId: cn.id,
                isNew,
                wasChanged,
                linkedAt: isNew ? new Date() : (existingLink?.linkedAt || existingLink?.createdAt || new Date()),
              };
            });

            await db.insert(listingContactNumbers).values(contactNumbersToLink);
          }
        }
      } catch (error: any) {
        // If table doesn't exist yet, skip contact numbers
        if (error.message?.includes('does not exist') || error.message?.includes('relation')) {
          console.warn('Contact numbers tables not available yet. Skipping contact numbers.');
        } else {
          throw error;
        }
      }
    }

    return NextResponse.json(
      { success: true, listing: updatedListing },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error updating listing:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update listing' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const resolvedParams = params instanceof Promise ? await params : params;
    const listingId = Number(resolvedParams.id);

    if (isNaN(listingId) || listingId <= 0) {
      return NextResponse.json({ error: 'Invalid listing ID' }, { status: 400 });
    }

    const listing = await db.query.listings.findFirst({
      where: eq(listings.id, listingId),
      with: {
        contactNumbers: {
          with: {
            contactNumber: true,
          },
        },
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, listing });
  } catch (error: any) {
    console.error('Error fetching listing:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch listing' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const resolvedParams = params instanceof Promise ? await params : params;
    const listingId = Number(resolvedParams.id);

    if (isNaN(listingId) || listingId <= 0) {
      return NextResponse.json({ error: 'Invalid listing ID' }, { status: 400 });
    }

    // Verify listing exists
    const listing = await db.query.listings.findFirst({
      where: eq(listings.id, listingId),
      with: {
        landlord: true,
      },
    });

    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    // Check permissions - only admin/ops or owner can delete
    const isAdminOrOps = user.role === 'admin' || user.role === 'ops';
    const isOwner = listing.landlord?.userId === user.id || listing.createdBy === user.id;

    if (!isAdminOrOps && !isOwner) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Delete related contact number links first
    await db
      .delete(listingContactNumbers)
      .where(eq(listingContactNumbers.listingId, listingId));

    // Audit BEFORE the row disappears — afterwards there is nothing to describe.
    // This handler previously wrote no audit entry at all, so the platform's only
    // hard-delete path left no trace.
    await logListingAction('listing_deleted', listingId, user.id, {
      title: listing.title,
      city: listing.city,
      previousStatus: listing.status,
    }).catch(() => {});

    // Delete the listing
    await db.delete(listings).where(eq(listings.id, listingId));

    return NextResponse.json({ success: true, message: 'Listing deleted successfully' });
  } catch (error: any) {
    console.error('Error deleting listing:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete listing' },
      { status: 500 }
    );
  }
}

