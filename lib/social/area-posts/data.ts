/**
 * Database reads for the area roundup. Strictly sequential queries — the pool
 * is `max: 1` behind the transaction pooler (see commit a3ac4f9).
 */

import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { listings, socialAreaPosts, type SocialAreaPost } from '@/lib/db/schema';
import { publishablePhotos } from '@/lib/social/images';
import { AREAS, slotIndex } from './areas';
import { featureChips, SHOWN_HISTORY_SLOTS, type Candidate, type FeatureSource, type RoundupCard } from './pick';

const listingColumns = {
  id: true,
  city: true,
  propertyType: true,
  bedrooms: true,
  rentPerMonth: true,
  photos: true,
  photosManifest: true,
  publishedAt: true,
  status: true,
  bathrooms: true,
  areaSqft: true,
  priceNegotiable: true,
  parking: true,
  parkingSpaces: true,
  powerBackup: true,
  hasFiber: true,
  acUnits: true,
  isGated: true,
  hasCCTV: true,
  petsAllowed: true,
  waterSource: true,
} as const;

type ListingRow = {
  id: number;
  city: string;
  propertyType: string | null;
  bedrooms: number;
  rentPerMonth: string | null;
  photos: string | null;
  photosManifest: string | null;
  publishedAt: Date | null;
  bathrooms: number | null;
  areaSqft: number | null;
  priceNegotiable: boolean;
} & FeatureSource;

export interface CandidateWithCover extends Candidate {
  cover: string | null;
  photoUrls: string[];
  /** Every publishable photo, in the landlord's order — what photo-scenes chooses from. */
  allPhotos: string[];
  row: ListingRow;
}

function toCandidate(row: ListingRow): CandidateWithCover {
  const photos = publishablePhotos(row);
  return {
    id: row.id,
    city: row.city,
    propertyType: row.propertyType,
    bedrooms: row.bedrooms,
    rent: row.rentPerMonth === null ? null : Number(row.rentPerMonth),
    photoCount: photos.length,
    publishedAt: row.publishedAt,
    cover: photos[0] ?? null,
    photoUrls: photos.slice(0, 3),
    allPhotos: photos,
    row,
  };
}

/** Every ACTIVE listing in any roundup town, whatever its type or rent. */
export async function loadAreaCandidates(): Promise<CandidateWithCover[]> {
  const towns = [...new Set(AREAS.flatMap((a) => a.cities.map((c) => c.toLowerCase())))];
  const rows = await db.query.listings.findMany({
    where: and(eq(listings.status, 'active'), inArray(sql`lower(${listings.city})`, towns)),
    columns: listingColumns,
  });
  return rows.map(toCandidate);
}

/** The latest slot each listing appeared in, excluding this slot's own row. */
export async function lastShownSlots(slotKey: string): Promise<Map<number, number>> {
  const rows = await db
    .select({ slotKey: socialAreaPosts.slotKey, listingIds: socialAreaPosts.listingIds })
    .from(socialAreaPosts)
    .where(ne(socialAreaPosts.slotKey, slotKey))
    .orderBy(desc(socialAreaPosts.slotKey))
    .limit(SHOWN_HISTORY_SLOTS);
  const last = new Map<number, number>();
  for (const r of rows) {
    const at = slotIndex(r.slotKey);
    for (const id of parseIds(r.listingIds)) last.set(id, Math.max(at, last.get(id) ?? at));
  }
  return last;
}

export function parseIds(raw: string): number[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

export async function findSlot(slotKey: string): Promise<SocialAreaPost | null> {
  const row = await db.query.socialAreaPosts.findFirst({ where: eq(socialAreaPosts.slotKey, slotKey) });
  return row ?? null;
}

/** `{ "<listingId>": [cover, extra1, extra2] }`, as stored in social_area_posts.photo_picks. */
export type PhotoPicks = Record<string, string[]>;

export function parsePicks(raw: string | null | undefined): PhotoPicks | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as PhotoPicks) : null;
  } catch {
    return null;
  }
}

/**
 * Tiles for these listings, in the given order — or null if any is no longer
 * active or has lost its photos. A collage never shows a home that is gone.
 *
 * With `picks`, each listing shows exactly its picked photos; a pick the
 * listing no longer has makes the whole slot null (so a prepared slot is
 * re-picked) rather than falling back to an unchecked photo. Without picks
 * (rows from before 0071) the first photos are used, as before.
 */
export async function cardsForIds(ids: number[], picks?: PhotoPicks | null): Promise<RoundupCard[] | null> {
  if (!ids.length) return null;
  const rows = await db.query.listings.findMany({
    where: and(inArray(listings.id, ids), eq(listings.status, 'active')),
    columns: listingColumns,
  });
  const byId = new Map(rows.map((r) => [r.id, toCandidate(r)]));
  const cards: RoundupCard[] = [];
  for (const id of ids) {
    const c = byId.get(id);
    if (!c?.cover || c.rent === null) return null;
    const picked = picks?.[String(id)];
    if (picks && (!picked?.length || picked.some((u) => !c.allPhotos.includes(u)))) return null;
    const photoUrls = picked ?? c.photoUrls;
    cards.push({
      id: c.id,
      city: c.city,
      propertyType: c.propertyType ?? 'house',
      bedrooms: c.bedrooms,
      rent: c.rent,
      photoUrl: photoUrls[0],
      photoUrls,
      bathrooms: c.row.bathrooms,
      areaSqft: c.row.areaSqft,
      priceNegotiable: c.row.priceNegotiable,
      features: featureChips(c.row),
    });
  }
  return cards;
}
