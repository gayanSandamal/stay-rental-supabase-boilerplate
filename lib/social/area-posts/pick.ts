/**
 * Choosing the four listings a roundup shows. Pure — the query lives in run.ts.
 */

import type { RoundupArea } from './areas';

export const LISTINGS_PER_POST = 4;
/** Below this a listing looks like a room, not a home people commute from. */
export const MIN_RENT_LKR = 40_000;
/** A tile needs a cover; three photos is the floor for an advert worth showing. */
export const MIN_PHOTOS = 3;
/** Listings shown in any of the last this-many posts are held back. */
export const RECENT_POSTS_WINDOW = 6;

export interface Candidate {
  id: number;
  city: string;
  propertyType: string | null;
  bedrooms: number;
  rent: number | null;
  photoCount: number;
  publishedAt: Date | null;
}

/** What a tile and a caption line need. */
export interface RoundupCard {
  id: number;
  city: string;
  propertyType: string;
  bedrooms: number;
  rent: number;
  /** Public URL of the cover photo (the listing's first publishable photo). */
  photoUrl: string;
}

const norm = (s: string) => s.trim().toLowerCase();

export function inArea(area: RoundupArea, city: string): boolean {
  const c = norm(city);
  return area.cities.some((name) => norm(name) === c);
}

export function isEligible(area: RoundupArea, c: Candidate): boolean {
  const type = norm(c.propertyType ?? '');
  return (
    inArea(area, c.city) &&
    (type === 'house' || type === 'apartment') &&
    c.rent !== null &&
    c.rent >= MIN_RENT_LKR &&
    c.photoCount >= MIN_PHOTOS
  );
}

/**
 * Eligible listings, best first: anything not shown recently before anything
 * that was, then newest first. Recently shown listings are a fallback rather
 * than excluded outright, so a thin area still fills four tiles.
 */
export function rankCandidates(
  area: RoundupArea,
  candidates: Candidate[],
  recentlyShown: ReadonlySet<number>
): Candidate[] {
  const time = (c: Candidate) => c.publishedAt?.getTime() ?? 0;
  return candidates
    .filter((c) => isEligible(area, c))
    .sort(
      (a, b) =>
        Number(recentlyShown.has(a.id)) - Number(recentlyShown.has(b.id)) ||
        time(b) - time(a) ||
        b.id - a.id
    );
}

/** `4BR House` · `Studio Apartment`. */
export function homeLabel(card: Pick<RoundupCard, 'bedrooms' | 'propertyType'>): string {
  const type = norm(card.propertyType) === 'apartment' ? 'Apartment' : 'House';
  return card.bedrooms > 0 ? `${card.bedrooms}BR ${type}` : `Studio ${type}`;
}

export function formatRent(rent: number): string {
  return `LKR ${Math.round(rent).toLocaleString('en-US')}`;
}

export function listingCode(id: number): string {
  return `EZR${id}`;
}
