/**
 * Choosing the four listings a roundup shows. Pure — the query lives in run.ts.
 */

import { broadPropertyType } from '@/lib/listings/property-types';
import type { RoundupArea } from './areas';

export const LISTINGS_PER_POST = 4;
/** Below this a listing looks like a room, not a home people commute from. */
export const MIN_RENT_LKR = 40_000;
/** A tile needs a cover; three photos is the floor for an advert worth showing. */
export const MIN_PHOTOS = 3;
/** How many past slots count as history when choosing what has waited longest. */
export const SHOWN_HISTORY_SLOTS = 120;

export interface Candidate {
  id: number;
  city: string;
  propertyType: string | null;
  bedrooms: number;
  rent: number | null;
  photoCount: number;
  publishedAt: Date | null;
}

/** What a tile, a detail slide and a caption line need. */
export interface RoundupCard {
  id: number;
  city: string;
  propertyType: string;
  bedrooms: number;
  rent: number;
  /** Public URL of the cover photo (the listing's first publishable photo). */
  photoUrl: string;
  /** Up to three publishable photos, cover first — the detail slide shows them all. */
  photoUrls: string[];
  bathrooms: number | null;
  areaSqft: number | null;
  priceNegotiable: boolean;
  /** Short, positive-only facts ("Parking", "Solar backup"). See featureChips. */
  features: string[];
}

/** The listing fields featureChips reads. */
export interface FeatureSource {
  parking: boolean | null;
  parkingSpaces: number | null;
  powerBackup: string | null;
  hasFiber: boolean | null;
  acUnits: number | null;
  isGated: boolean | null;
  hasCCTV: boolean | null;
  petsAllowed: boolean | null;
  waterSource: string | null;
}

/**
 * Up to `max` facts worth printing on a slide.
 *
 * POSITIVE ONLY. Most of these columns default to false, and an imported
 * advert never sets them, so `false` means "nobody told us", not "no". Printing
 * "No parking" on a house whose owner simply didn't mention it would be a lie.
 */
export function featureChips(l: FeatureSource, max = 4): string[] {
  const out: string[] = [];
  if (l.parking) out.push(l.parkingSpaces && l.parkingSpaces > 1 ? `Parking for ${l.parkingSpaces}` : 'Parking');
  const backup = norm(l.powerBackup ?? '');
  if (backup === 'solar') out.push('Solar power');
  else if (backup === 'generator') out.push('Generator backup');
  else if (backup === 'ups') out.push('UPS backup');
  if (l.acUnits && l.acUnits > 0) out.push(l.acUnits === 1 ? '1 A/C' : `${l.acUnits} A/C`);
  if (l.hasFiber) out.push('Fiber internet');
  if (l.isGated) out.push('Gated');
  else if (l.hasCCTV) out.push('CCTV');
  if (norm(l.waterSource ?? '') === 'mains') out.push('Mains water');
  if (l.petsAllowed) out.push('Pets OK');
  return out.slice(0, max);
}

const norm = (s: string) => s.trim().toLowerCase();

export function inArea(area: RoundupArea, city: string): boolean {
  const c = norm(city);
  return area.cities.some((name) => norm(name) === c);
}

export function isEligible(area: RoundupArea, c: Candidate): boolean {
  const type = broadPropertyType(c.propertyType);
  return (
    inArea(area, c.city) &&
    (type === 'house' || type === 'apartment') &&
    c.rent !== null &&
    c.rent >= MIN_RENT_LKR &&
    c.photoCount >= MIN_PHOTOS
  );
}

/**
 * Eligible listings, best first: never shown (newest first), then the ones
 * shown longest ago. Shown listings are a fallback rather than excluded
 * outright, so a thin area still fills four tiles.
 *
 * Ordering by HOW LONG ago matters: "shown in the last six slots, yes or no"
 * made every area alternate between its newest eight homes forever.
 *
 * `lastShown` maps a listing id to the slot it last appeared in, as any number
 * that grows with time.
 */
export function rankCandidates(
  area: RoundupArea,
  candidates: Candidate[],
  lastShown: ReadonlyMap<number, number>
): Candidate[] {
  const time = (c: Candidate) => c.publishedAt?.getTime() ?? 0;
  const shown = (c: Candidate) => lastShown.get(c.id) ?? -1;
  return candidates
    .filter((c) => isEligible(area, c))
    .sort(
      (a, b) =>
        shown(a) - shown(b) ||
        time(b) - time(a) ||
        b.id - a.id
    );
}

/** `4BR House` · `Studio Apartment`. */
export function homeLabel(card: Pick<RoundupCard, 'bedrooms' | 'propertyType'>): string {
  const type = broadPropertyType(card.propertyType) === 'apartment' ? 'Apartment' : 'House';
  return card.bedrooms > 0 ? `${card.bedrooms}BR ${type}` : `Studio ${type}`;
}

export function formatRent(rent: number): string {
  return `LKR ${Math.round(rent).toLocaleString('en-US')}`;
}

export function listingCode(id: number): string {
  return `EZR${id}`;
}

/** `LKR 55,000 – 120,000` across the cards, or one figure when they're all equal. */
export function rentRange(cards: Pick<RoundupCard, 'rent'>[]): string {
  const rents = cards.map((c) => c.rent);
  const lo = Math.min(...rents);
  const hi = Math.max(...rents);
  return lo === hi ? formatRent(lo) : `${formatRent(lo)} – ${Math.round(hi).toLocaleString('en-US')}`;
}
