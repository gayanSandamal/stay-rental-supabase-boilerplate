import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  broadPropertyType,
  FILTER_PROPERTY_TYPES,
  FILTER_TYPE_OPTIONS,
  isStoredPropertyType,
  propertyTypeLabel,
  STORED_PROPERTY_TYPES,
  textMatchesType,
} from '@/lib/listings/property-types';
import { SI } from '@/lib/i18n/si';
import { isEligible } from '@/lib/social/area-posts/pick';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf-8');

describe('the advert says what it is', () => {
  // Wording taken from live listings, where the stored type was house or empty.
  it.each([
    ['annex', '1BR Annex in Kohuwala', ''],
    ['annex', '1BR House in Mount Lavinia', 'Mount lavnia wijaya road anex rent 40000/='],
    ['annex', 'Property in Biyagama', 'සියලු පහසුකම් සහිත ඇනෙක්ස් එකක්'],
    ['boarding', 'Boarding Room in Athurugiriya', null],
    ['boarding', '2BR Boarding in Pannipitiya', null],
    ['boarding', 'Annex for Boys in Colombo 2', 'COMFORTABLE BOARDING SPACE FOR BOYS'],
    ['boarding', 'Property in Dehiwala', 'පුද්ගලයන් තිදෙනෙකුට නවාතැන් ගැනීමට'],
    ['boarding', 'Room in Nugegoda for Girls', 'නවීන පහසුකම් සහිත බෝඩිං කාමර'],
    ['studio', 'Furnished Private Studio Room in Ambatale', ''],
    ['floor', '2BR Ground-Floor House in Madiwela, Kotte', ''],
    ['floor', '2BR Upstairs Unit at Wijerama Junction', ''],
    ['floor', '3BR House in Nugegoda', 'First Floor 3Br House For Rent'],
    ['floor', '3BR House in Malabe', 'නිවසක උඩුමහල කුලියට දීමට ඇත'],
  ] as const)('%s: %s', (type, title, description) => {
    expect(textMatchesType(type, title, description)).toBe(true);
  });

  it.each([
    ['floor', '4BR Two-Storey House in Maharagama', 'balconies, one for each of the 3 upstairs bedrooms'],
    ['floor', '4BR House in Nugegoda', 'Ground Floor - Large living and dining area'],
    ['boarding', '3BR House in Kandy', 'close to a boarding school'],
    ['annex', '4BR House in Galle', `${'Large garden. '.repeat(25)} The house also has an annex.`],
  ] as const)('not %s: %s', (type, title, description) => {
    expect(textMatchesType(type, title, description)).toBe(false);
  });
});

describe('types', () => {
  it('offers local types and nothing no form can produce', () => {
    expect(FILTER_TYPE_OPTIONS.map((o) => o.value).sort()).toEqual([...FILTER_PROPERTY_TYPES].sort());
    for (const gone of ['villa', 'townhouse']) expect(FILTER_PROPERTY_TYPES).not.toContain(gone);
    expect(isStoredPropertyType('floor')).toBe(false);
    for (const { label } of FILTER_TYPE_OPTIONS) expect(SI[label], label).toBeTruthy();
    expect(propertyTypeLabel('villa')).toBe('Villa');
  });
  it('keeps annexes in the area statistics and roundups they were always in', () => {
    for (const t of STORED_PROPERTY_TYPES) expect(broadPropertyType(t), t).not.toBeNull();
    expect(broadPropertyType('annex')).toBe('house');
    const area = { cities: ['Kandy'] } as any;
    const c = { city: 'Kandy', rent: 50000, photoCount: 6 } as any;
    expect(isEligible(area, { ...c, propertyType: 'annex' })).toBe(true);
    expect(isEligible(area, { ...c, propertyType: 'boarding' })).toBe(false);
  });
});

describe('header search', () => {
  it('shares the results page\'s pending state', () => {
    const layout = read('app/(dashboard)/layout.tsx');
    expect(layout).toContain('<SearchTransitionProvider>');
    expect(layout).not.toMatch(/router\.push\(/);
    // A second provider on the page would hide the header's searches again.
    expect(read('app/(dashboard)/listings/page.tsx')).not.toContain('SearchTransitionProvider');
  });
});
