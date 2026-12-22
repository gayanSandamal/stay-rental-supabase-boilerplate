import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
// The pure functions under test never query; the module only imports the pool.
vi.mock('@/lib/db/drizzle', () => ({ db: {} }));

import { computeAreaStats, describeArea, type LiveListingRow } from '@/lib/seo/area-stats';

const row = (over: Partial<LiveListingRow>): LiveListingRow => ({
  title: '2BR House in Nugegoda',
  city: 'Nugegoda',
  district: 'Colombo',
  rent: 80000,
  propertyType: 'house',
  bedrooms: 2,
  isTemporary: false,
  ...over,
});

const NUGEGODA = { kind: 'city' as const, name: 'Nugegoda' };

describe('computeAreaStats', () => {
  it('prints rent per bedroom count only with three or more priced listings', () => {
    const rows = [
      row({ bedrooms: 2, rent: 70000 }),
      row({ bedrooms: 2, rent: 80000 }),
      row({ bedrooms: 2, rent: 90000 }),
      row({ bedrooms: 3, rent: 150000 }),
      row({ bedrooms: 3, rent: 160000 }),
    ];
    const stats = computeAreaStats(rows, NUGEGODA)!;
    expect(stats.rentByBedrooms).toEqual([{ bedrooms: 2, medianRent: 80000, sampleSize: 3 }]);
  });

  it('never mixes rooms into a house median', () => {
    const rows = [
      row({ bedrooms: 1, rent: 15000, propertyType: 'room' }),
      row({ bedrooms: 1, rent: 18000, propertyType: 'room' }),
      row({ bedrooms: 1, rent: 20000, propertyType: 'room' }),
      row({ bedrooms: 3, rent: 150000 }),
      row({ bedrooms: 3, rent: 160000 }),
      row({ bedrooms: 3, rent: 170000 }),
    ];
    const stats = computeAreaStats(rows, NUGEGODA)!;
    expect(stats.rentByBedrooms.map((b) => b.medianRent)).toEqual([18000, 160000]);
  });

  it('buckets 4+ bedrooms together and ignores unpriced rows', () => {
    const rows = [
      row({ bedrooms: 4, rent: 200000 }),
      row({ bedrooms: 5, rent: 250000 }),
      row({ bedrooms: 6, rent: 300000 }),
      row({ bedrooms: 4, rent: null }),
      row({ bedrooms: 4, rent: 0 }),
    ];
    const stats = computeAreaStats(rows, NUGEGODA)!;
    expect(stats.rentByBedrooms).toEqual([{ bedrooms: 4, medianRent: 250000, sampleSize: 3 }]);
  });

  it('only calls a type the leader when it is a real majority', () => {
    const split = [
      ...Array.from({ length: 4 }, () => row({ propertyType: 'house' })),
      ...Array.from({ length: 3 }, () => row({ propertyType: 'apartment' })),
      ...Array.from({ length: 3 }, () => row({ propertyType: null })),
    ];
    expect(computeAreaStats(split, NUGEGODA)!.leadingType).toBeNull();

    const mostly = Array.from({ length: 5 }, () => row({})).concat(row({ propertyType: 'room' }));
    expect(computeAreaStats(mostly, NUGEGODA)!.leadingType).toEqual({ type: 'house', count: 5 });
  });

  it('matches districts by district, cities by city, case-insensitively', () => {
    const rows = [row({}), row({ city: 'Maharagama' }), row({ city: 'Kadawatha', district: 'Gampaha' })];
    expect(computeAreaStats(rows, { kind: 'district', name: 'colombo' })!.listingCount).toBe(2);
    expect(computeAreaStats(rows, { kind: 'city', name: 'maharagama' })!.listingCount).toBe(1);
    expect(computeAreaStats(rows, { kind: 'city', name: 'Kandy' })).toBeNull();
  });
});

describe('homeTypes', () => {
  it('groups by type and bedroom count, only from three listings up, biggest first', () => {
    const rows = [
      ...[70000, 80000, 90000].map((rent) => row({ propertyType: 'apartment', bedrooms: 2, rent })),
      ...[100000, 110000, 120000].map((rent) => row({ bedrooms: 3, rent })),
      row({ bedrooms: 5 }),
      row({ propertyType: 'room', bedrooms: 1 }),
    ];
    expect(computeAreaStats(rows, NUGEGODA)!.homeTypes).toEqual([
      { type: 'house', count: 4, medianRent: null, byBedrooms: [{ bedrooms: 3, count: 3, medianRent: 110000 }] },
      { type: 'apartment', count: 3, medianRent: null, byBedrooms: [{ bedrooms: 2, count: 3, medianRent: 80000 }] },
    ]);
  });

  it('gives no rent without three priced listings', () => {
    const rows = [row({ rent: null }), row({ rent: 80000 }), row({ rent: 90000 })];
    expect(computeAreaStats(rows, NUGEGODA)!.homeTypes[0].byBedrooms).toEqual([
      { bedrooms: 2, count: 3, medianRent: null },
    ]);
  });

  it('calls an annex stored as a house an annex, like the filter does', () => {
    const rows = Array.from({ length: 3 }, () => row({ title: '2BR Annex in Nugegoda' }));
    expect(computeAreaStats(rows, NUGEGODA)!.homeTypes.map((g) => g.type)).toEqual(['annex']);
  });
});

describe('describeArea', () => {
  it('says nothing it has no figure for', () => {
    const stats = computeAreaStats([row({}), row({ propertyType: 'apartment' })], NUGEGODA);
    const text = describeArea('Nugegoda', stats);
    expect(text).toBe('2 rentals are listed in Nugegoda right now.');
    expect(text).not.toMatch(/LKR/);
  });

  it('names the most-listed bedroom count with its typical rent', () => {
    const rows = [
      ...[70000, 80000, 90000, 100000].map((rent) => row({ bedrooms: 2, rent })),
      ...[150000, 160000, 170000].map((rent) => row({ bedrooms: 3, rent })),
    ];
    expect(describeArea('Nugegoda', computeAreaStats(rows, NUGEGODA))).toBe(
      '7 of the 7 rentals in Nugegoda are houses. A 2-bedroom place typically rents for about LKR 85,000 a month.'
    );
  });
});

describe('area page copy rules', () => {
  // .agents/product-marketing.md: brokers are a planned income source and
  // short stays are in scope, so these claims must not come back.
  const BANNED = /no commission|never takes a commission|deal directly with the owner|mid-to-long-term|1–12\+ months/i;
  for (const file of ['app/(dashboard)/rentals/page.tsx', 'app/(dashboard)/rentals/[area]/page.tsx', 'lib/seo/area-stats.ts']) {
    it(`${file} renders none of the banned claims`, () => {
      const src = readFileSync(join(process.cwd(), file), 'utf8')
        // Comments may name the rule they enforce.
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
        .replace(/^\s*\/\/.*$/gm, '');
      expect(src).not.toMatch(BANNED);
    });
  }
});
