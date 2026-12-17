/**
 * Post one slot of the area roundup to the Facebook Page and Instagram.
 *
 * Called by /api/cron/area-social-posts at 06:30 and 17:30 Colombo time, and
 * again half an hour later to retry anything that failed. Safe to call any
 * number of times for one slot: `social_area_posts.slot_key` is UNIQUE, a
 * platform that already has a post id is never posted to again, and a retry
 * reuses the slot's original listings so Facebook and Instagram always show
 * the same collage.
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
import { baseUrl } from '@/lib/social/config';
import { isDryRunPost, type SocialAdapter } from '@/lib/social/types';
import { AREAS, areasInOrderFor, layoutFor, type RoundupArea } from './areas';
import { facebookCaption, instagramCaption, type CaptionInput } from './caption';
import { cardsForIds, findSlot, loadAreaCandidates, parseIds, recentlyShownIds } from './data';
import { inArea, LISTINGS_PER_POST, rankCandidates, type RoundupCard } from './pick';

/** A claim older than this belongs to a run that died; the next tick may take it. */
const STALE_CLAIM_MS = 10 * 60 * 1000;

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

export type RoundupOutcome =
  | { status: 'skipped'; slotKey: string; reason: string }
  | {
      status: 'posted' | 'partial' | 'failed';
      slotKey: string;
      area: string;
      listingIds: number[];
      imageUrl: string;
      platforms: Partial<Record<Platform, PlatformResult>>;
      error?: string;
    };

export function roundupImageUrl(slotKey: string): string {
  return `${baseUrl().replace(/\/+$/, '')}/api/social/area-img/${slotKey}.jpg`;
}

interface Selection {
  area: RoundupArea;
  cards: RoundupCard[];
}

/** First area in this slot's rotation order that has four eligible homes. */
async function selectFresh(slotKey: string): Promise<Selection | null> {
  const [candidates, recent] = [await loadAreaCandidates(), await recentlyShownIds(slotKey)];
  for (const area of areasInOrderFor(slotKey)) {
    const ranked = rankCandidates(area, candidates, recent).slice(0, LISTINGS_PER_POST);
    if (ranked.length < LISTINGS_PER_POST) continue;
    const cards = await cardsForIds(ranked.map((c) => c.id));
    if (cards) return { area, cards };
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

/** Fetch the collage once ourselves: proves it renders, and warms the CDN before Meta asks. */
async function warmImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(45_000) });
    if (!res.ok) return `Collage returned HTTP ${res.status}`;
    if (!(res.headers.get('content-type') ?? '').startsWith('image/jpeg')) return 'Collage is not a JPEG';
    await res.arrayBuffer();
    return null;
  } catch (err) {
    return `Collage fetch failed: ${err instanceof Error ? err.message : String(err)}`;
  }
}

async function publishTo(
  adapter: SocialAdapter,
  caption: string,
  imageUrl: string,
  listingUrl: string,
  firstListingId: number
): Promise<PlatformResult> {
  try {
    const res = await adapter.publish({ listingId: firstListingId, caption, imageUrls: [imageUrl], listingUrl });
    if (!res.ok) return { ok: false, error: res.error };
    return { ok: true, postId: res.remotePostId, permalink: res.permalink, dryRun: isDryRunPost(res.remotePostId) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function runAreaRoundup(slotKey: string): Promise<RoundupOutcome> {
  const existing = await findSlot(slotKey);
  if (existing?.status === 'posted') return { status: 'skipped', slotKey, reason: 'already posted' };

  const fresh = existing ? null : await selectFresh(slotKey);
  if (!existing && !fresh) {
    return { status: 'skipped', slotKey, reason: `no area has ${LISTINGS_PER_POST} eligible listings` };
  }

  const row = await claim(slotKey, existing, fresh);
  if (!row) return { status: 'skipped', slotKey, reason: 'another run holds this slot' };

  const area = AREAS.find((a) => a.slug === row.areaSlug);
  const listingIds = parseIds(row.listingIds);
  const imageUrl = roundupImageUrl(slotKey);
  const fail = async (error: string): Promise<RoundupOutcome> => {
    await db
      .update(socialAreaPosts)
      .set({ status: 'failed', error, updatedAt: new Date() })
      .where(eq(socialAreaPosts.id, row.id));
    return { status: 'failed', slotKey, area: row.areaSlug, listingIds, imageUrl, platforms: {}, error };
  };

  if (!area) return fail(`Unknown area ${row.areaSlug}`);
  const cards = fresh?.cards ?? (await cardsForIds(listingIds));
  if (!cards) return fail('A listing in this slot is no longer active');

  const warmError = await warmImage(imageUrl);
  if (warmError) return fail(warmError);

  const captionInput: CaptionInput = {
    area,
    cards,
    areaTotal: await areaTotal(area),
    baseUrl: baseUrl(),
    areaUrl: await areaPageUrl(area),
  };
  const landing = captionInput.areaUrl ?? `${baseUrl().replace(/\/+$/, '')}/listings`;

  const platforms: Partial<Record<Platform, PlatformResult>> = {};
  const set: Partial<typeof socialAreaPosts.$inferInsert> = {};

  if (isFeatureEnabled('socialPublishFacebookPage')) {
    platforms.facebook = row.facebookPostId
      ? { ok: true, postId: row.facebookPostId, already: true }
      : await publishTo(facebookPageAdapter, facebookCaption(captionInput), imageUrl, landing, cards[0].id);
    if (platforms.facebook.ok && !row.facebookPostId) {
      set.facebookPostId = platforms.facebook.postId;
      set.facebookPermalink = platforms.facebook.permalink ?? null;
    }
  }
  if (isFeatureEnabled('socialPublishInstagram')) {
    platforms.instagram = row.instagramPostId
      ? { ok: true, postId: row.instagramPostId, already: true }
      : await publishTo(instagramAdapter, instagramCaption(captionInput), imageUrl, landing, cards[0].id);
    if (platforms.instagram.ok && !row.instagramPostId) {
      set.instagramPostId = platforms.instagram.postId;
      set.instagramPermalink = platforms.instagram.permalink ?? null;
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

  await db
    .update(socialAreaPosts)
    .set({ ...set, status, error, updatedAt: new Date() })
    .where(eq(socialAreaPosts.id, row.id));

  return {
    status,
    slotKey,
    area: area.slug,
    listingIds,
    imageUrl,
    platforms,
    ...(error ? { error } : {}),
  };
}
