/**
 * What an area page can say about its area that no other page can.
 *
 * ── Why this exists ────────────────────────────────────────────────────────
 * `/rentals/<area>` used to differ from its siblings only by the town name
 * swapped into one paragraph. That is the textbook "thin programmatic page":
 * the inventory gate in `area-eligibility.ts` keeps EMPTY pages out of the
 * index, but a page that clears it still said nothing about the place.
 *
 * Our own listings are the one data source a competitor cannot copy, so each
 * page now prints facts computed from them: rent per bedroom count, what kind
 * of homes dominate, how many are short-term. Every figure obeys the same floor
 * as the landlord analytics (`lib/analytics/comparables.ts`) — a statistic
 * without the sample size for it is not printed.
 *
 * ── Why rent is per bedroom count, never one area median ──────────────────
 * Nugegoda (2026-12-15) mixes 5 single rooms with 9 houses. One median across
 * them reads as "rent here is LKR 85,000" to the student looking for a room and
 * to the family looking for a 4-bedroom house, and is wrong for both.
 *
 * ── Cost ───────────────────────────────────────────────────────────────────
 * One small read of every live listing's seven columns, per instance per TTL —
 * the same snapshot shape as `area-eligibility.ts`, so it stays off the
 * `max: 1` pool on the hot path and the page body can await it without
 * postponing the prerendered shell (it touches no cookies).
 */

import {
  broadPropertyType,
  isStoredPropertyType,
  STORED_PROPERTY_TYPES,
  textMatchesType,
  type StoredPropertyType,
} from '@/lib/listings/property-types';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { MIN_COMPARABLES_FOR_RENT } from '@/lib/analytics/comparables';
import type { EligibleArea } from './area-eligibility';

export type LiveListingRow = {
  title: string;
  city: string | null;
  district: string | null;
  rent: number | null;
  propertyType: string | null;
  bedrooms: number | null;
  isTemporary: boolean | null;
};

export type BedroomRent = {
  /** 1, 2, 3, or 4 meaning "4 or more". */
  bedrooms: number;
  medianRent: number;
  sampleSize: number;
};

/** One kind of home with enough listings here to have its own heading. */
export type HomeTypeGroup = {
  type: StoredPropertyType;
  count: number;
  /** Only for rooms and boarding: other types mix bedroom counts, so one figure would mislead. */
  medianRent: number | null;
  /** 4 means "4 or more". `medianRent` is null below the sample floor. */
  byBedrooms: Array<{ bedrooms: number; count: number; medianRent: number | null }>;
};

export type AreaStats = {
  listingCount: number;
  /** Rent per bedroom count, only for counts with enough priced listings. */
  rentByBedrooms: BedroomRent[];
  /** The most common property type and how many, when one clearly leads. */
  leadingType: { type: 'house' | 'apartment' | 'room'; count: number } | null;
  typeCounts: { house: number; apartment: number; room: number };
  shortTermCount: number;
  /** Kinds of home, and bedroom counts within them, that reach the floor. Biggest first. */
  homeTypes: HomeTypeGroup[];
};

/** Median of a non-empty list. */
function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Typical rent to the nearest 500, or null without enough priced listings. */
function typicalRent(rows: LiveListingRow[]): number | null {
  const rents = rows.flatMap((r) => (r.rent !== null && r.rent > 0 ? [r.rent] : []));
  return rents.length >= MIN_COMPARABLES_FOR_RENT ? Math.round(median(rents) / 500) * 500 : null;
}

/**
 * What a renter would call it. Mirrors the "House" filter in getActiveListings:
 * an annex or boarding place is often stored as a house, and its title says so.
 */
function homeType(row: LiveListingRow): StoredPropertyType | null {
  const stored = row.propertyType?.trim().toLowerCase();
  if (!isStoredPropertyType(stored)) return null;
  if (stored === 'house') {
    if (textMatchesType('annex', row.title)) return 'annex';
    if (textMatchesType('boarding', row.title)) return 'boarding';
  }
  return stored;
}

/**
 * The searches people type are "2 bedroom house for rent in Dehiwala" and
 * "apartment for rent in Malabe", and one heading covering both answered
 * neither (apartment searches averaged position 27 against 16 for houses in
 * December 2026). These are sections of ONE page, not a page each: at three
 * listings a page per combination would be thin content.
 */
function groupHomeTypes(rows: LiveListingRow[]): HomeTypeGroup[] {
  return STORED_PROPERTY_TYPES.flatMap((type): HomeTypeGroup[] => {
    const ofType = rows.filter((r) => homeType(r) === type);
    if (ofType.length < MIN_COMPARABLES_FOR_RENT) return [];
    const isRoom = type === 'room' || type === 'boarding';
    const splitsByBedroom = !isRoom && type !== 'studio';
    const byBedrooms = !splitsByBedroom
      ? []
      : [1, 2, 3, 4].flatMap((bedrooms) => {
          const same = ofType.filter(
            (r) => r.bedrooms !== null && r.bedrooms >= 1 && Math.min(r.bedrooms, 4) === bedrooms
          );
          return same.length >= MIN_COMPARABLES_FOR_RENT
            ? [{ bedrooms, count: same.length, medianRent: typicalRent(same) }]
            : [];
        });
    return [{ type, count: ofType.length, medianRent: isRoom ? typicalRent(ofType) : null, byBedrooms }];
  }).sort((a, b) => b.count - a.count);
}

/** Same matching rule as the eligibility view: exact city, or exact district. */
function inArea(row: LiveListingRow, area: Pick<EligibleArea, 'kind' | 'name'>): boolean {
  const target = area.name.trim().toLowerCase();
  const value = area.kind === 'city' ? row.city : row.district;
  return (value ?? '').trim().toLowerCase() === target;
}

/**
 * Pure: the facts for one area from the live rows. Exported for tests.
 *
 * Returns null when the area holds no rows at all, which only happens when the
 * eligibility snapshot and this one disagree for a few minutes.
 */
export function computeAreaStats(
  rows: LiveListingRow[],
  area: Pick<EligibleArea, 'kind' | 'name'>
): AreaStats | null {
  const mine = rows.filter((r) => inArea(r, area));
  if (mine.length === 0) return null;

  const byBeds = new Map<number, number[]>();
  for (const r of mine) {
    if (r.rent === null || !(r.rent > 0) || r.bedrooms === null || r.bedrooms < 1) continue;
    const bucket = Math.min(r.bedrooms, 4);
    byBeds.set(bucket, [...(byBeds.get(bucket) ?? []), r.rent]);
  }
  const rentByBedrooms: BedroomRent[] = [...byBeds.entries()]
    .filter(([, rents]) => rents.length >= MIN_COMPARABLES_FOR_RENT)
    .sort(([a], [b]) => a - b)
    .map(([bedrooms, rents]) => ({
      bedrooms,
      medianRent: Math.round(median(rents) / 500) * 500,
      sampleSize: rents.length,
    }));

  const typeCounts = { house: 0, apartment: 0, room: 0 };
  for (const r of mine) {
    const t = broadPropertyType(r.propertyType);
    if (t) typeCounts[t]++;
  }
  const ranked = (Object.entries(typeCounts) as Array<[keyof typeof typeCounts, number]>).sort(
    (a, b) => b[1] - a[1]
  );
  // "Mostly houses" is only a fact when houses are a real majority of the
  // whole area, unknown types included — not merely the largest of three.
  const leadingType =
    ranked[0][1] >= MIN_COMPARABLES_FOR_RENT && ranked[0][1] * 2 > mine.length
      ? { type: ranked[0][0], count: ranked[0][1] }
      : null;

  return {
    listingCount: mine.length,
    rentByBedrooms,
    leadingType,
    typeCounts,
    shortTermCount: mine.filter((r) => r.isTemporary).length,
    homeTypes: groupHomeTypes(mine),
  };
}

const TYPE_PLURAL = { house: 'houses', apartment: 'apartments', room: 'rooms' } as const;

export function formatLkr(n: number): string {
  return `LKR ${n.toLocaleString('en-US')}`;
}

export function bedroomLabel(bedrooms: number): string {
  return bedrooms >= 4 ? '4+ bedrooms' : `${bedrooms} bedroom${bedrooms === 1 ? '' : 's'}`;
}

/**
 * One or two plain sentences describing the area, built only from facts that
 * cleared their floor. Never mentions a figure it does not have. Exported for
 * tests and for the meta description.
 */
export function describeArea(where: string, stats: AreaStats | null): string {
  if (!stats) return '';
  const parts: string[] = [];

  const n = stats.listingCount;
  if (stats.leadingType) {
    parts.push(
      `${stats.leadingType.count} of the ${n} rentals in ${where} are ${TYPE_PLURAL[stats.leadingType.type]}.`
    );
  } else {
    parts.push(`${n} rentals are listed in ${where} right now.`);
  }

  // The most-listed bedroom count is the one most renters here will compare.
  const typical = [...stats.rentByBedrooms].sort((a, b) => b.sampleSize - a.sampleSize)[0];
  if (typical) {
    parts.push(
      `A ${typical.bedrooms >= 4 ? '4+' : typical.bedrooms}-bedroom place typically rents for about ${formatLkr(typical.medianRent)} a month.`
    );
  }
  return parts.join(' ');
}

// ── Snapshot ────────────────────────────────────────────────────────────────

const TTL_MS = 5 * 60 * 1000;
let rowsSnapshot: LiveListingRow[] = [];
let loadedAt = 0;
let inFlight: Promise<LiveListingRow[]> | null = null;

async function fetchLiveRows(): Promise<LiveListingRow[]> {
  const rows = await db.execute<{
    title: string | null;
    city: string | null;
    district: string | null;
    rent: string | null;
    property_type: string | null;
    bedrooms: number | null;
    is_temporary: boolean | null;
  }>(sql`
    SELECT title, city, district, rent_per_month AS rent, property_type, bedrooms, is_temporary
    FROM listings
    WHERE status = 'active'
      AND (expires_at IS NULL OR expires_at >= NOW())
  `);
  return (Array.isArray(rows) ? rows : []).map((r) => ({
    title: r.title ?? '',
    city: r.city,
    district: r.district,
    rent: r.rent === null ? null : Number(r.rent),
    propertyType: r.property_type,
    bedrooms: r.bedrooms === null ? null : Number(r.bedrooms),
    isTemporary: r.is_temporary,
  }));
}

/**
 * Facts for one eligible area. On a database failure it serves the previous
 * snapshot (or null): the facts are an enrichment, and must never take the
 * page down with them.
 */
export async function getAreaStats(area: EligibleArea): Promise<AreaStats | null> {
  if (!(loadedAt > 0 && Date.now() - loadedAt < TTL_MS)) {
    if (!inFlight) {
      inFlight = (async () => {
        try {
          rowsSnapshot = await fetchLiveRows();
          loadedAt = Date.now();
        } catch (err) {
          console.error('[seo:area-stats] snapshot load failed — serving previous', err);
        } finally {
          inFlight = null;
        }
        return rowsSnapshot;
      })();
    }
    await inFlight;
  }
  return computeAreaStats(rowsSnapshot, area);
}
