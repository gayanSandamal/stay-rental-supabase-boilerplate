import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/db/drizzle', () => ({ db: {} }));

import { neighbouringAreas } from '@/lib/seo/area-neighbours';
import { areaSlug } from '@/lib/seo/urls';
import type { EligibleArea } from '@/lib/seo/area-eligibility';

const city = (name: string, listingCount = 3): EligibleArea => ({
  kind: 'city',
  name,
  slug: areaSlug(name),
  listingCount,
});

const LIVE = [
  { ...city('Colombo', 208), kind: 'district' as const },
  { ...city('Gampaha', 15), kind: 'district' as const },
  ...['Nugegoda', 'Maharagama', 'Boralesgamuwa', 'Dehiwala', 'Mount Lavinia', 'Rajagiriya', 'Malabe',
    'Piliyandala', 'Athurugiriya', 'Pannipitiya', 'Battaramulla', 'Homagama', 'Thalawathugoda', 'Colombo 4',
    'Colombo 5', 'Kottawa', 'Kaduwela', 'Kolonnawa', 'Colombo 2', 'Avissawella', 'Kadawatha', 'Nawala',
    'Wellampitiya'].map((n) => city(n)),
];

describe('neighbouringAreas', () => {
  it('lists the nearest areas first', () => {
    const names = neighbouringAreas(city('Kottawa'), LIVE).map((a) => a.name);
    expect(names.slice(0, 3).sort()).toEqual(['Homagama', 'Maharagama', 'Pannipitiya']);
    expect(names).not.toContain('Kottawa');
  });

  it('every live area is linked from every other one, so none is orphaned', () => {
    for (const area of LIVE) {
      expect(neighbouringAreas(area, LIVE)).toHaveLength(LIVE.length - 1);
    }
  });

  it('a town without coordinates comes last but is still linked, same district first', () => {
    const all = [...LIVE, city('Kesbewa', 3), city('Kandy', 50)];
    const names = neighbouringAreas(city('Nugegoda'), all).map((a) => a.name);
    expect(names.slice(-2)).toEqual(['Kesbewa', 'Kandy']);
  });
});
