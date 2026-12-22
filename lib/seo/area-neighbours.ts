/**
 * The order an area page lists other areas in: nearest first.
 *
 * It used to be the twelve areas with most listings, the same twelve on every
 * page. The other thirteen (Kottawa, Homagama, Colombo 5…) were linked from no
 * area page at all, and all four areas Google had not indexed on 2026-12-22
 * were among them. Nearest-first is also what a renter wants: someone looking
 * in Maharagama will consider Kottawa, not Gampaha.
 *
 * Coordinates are a small table here, not a read of `locations`: that table has
 * no row for seven live areas (Mount Lavinia, Battaramulla, the Colombo wards…)
 * and its only "Malabe" is a hamlet in Kurunegala. Town centres to about a
 * kilometre are plenty for ordering. A town missing from the table still gets
 * linked, after the known ones: same district first, then by listing count.
 */
import { CITIES } from '@/lib/intake/parser/gazetteer';
import type { EligibleArea } from './area-eligibility';

/** High enough that today every area page links to every other one. */
export const MAX_AREA_LINKS = 30;

/** [latitude, longitude], keyed by area slug. */
const CENTRES: Record<string, readonly [number, number]> = {
  colombo: [6.927, 79.861],
  'colombo-1': [6.936, 79.844],
  'colombo-2': [6.923, 79.851],
  'colombo-3': [6.905, 79.852],
  'colombo-4': [6.889, 79.857],
  'colombo-5': [6.885, 79.872],
  'colombo-6': [6.874, 79.861],
  'colombo-7': [6.91, 79.867],
  'colombo-8': [6.912, 79.879],
  'colombo-9': [6.932, 79.879],
  'colombo-10': [6.928, 79.866],
  dehiwala: [6.856, 79.865],
  'mount-lavinia': [6.839, 79.866],
  moratuwa: [6.788, 79.885],
  nugegoda: [6.873, 79.89],
  nawala: [6.894, 79.888],
  rajagiriya: [6.91, 79.894],
  kolonnawa: [6.933, 79.885],
  wellampitiya: [6.938, 79.892],
  battaramulla: [6.9, 79.918],
  thalawathugoda: [6.872, 79.935],
  malabe: [6.904, 79.955],
  kaduwela: [6.934, 79.982],
  athurugiriya: [6.869, 79.999],
  boralesgamuwa: [6.841, 79.902],
  maharagama: [6.848, 79.927],
  pannipitiya: [6.846, 79.945],
  kottawa: [6.841, 79.966],
  homagama: [6.844, 80.002],
  piliyandala: [6.8, 79.925],
  avissawella: [6.953, 80.208],
  gampaha: [7.09, 79.993],
  kadawatha: [7.001, 79.95],
  kelaniya: [6.955, 79.92],
  negombo: [7.209, 79.838],
};

const DISTRICT_BY_NAME = new Map<string, string>(
  CITIES.map((c) => [c.name.toLowerCase(), c.district])
);

function districtOf(area: EligibleArea): string | null {
  if (area.kind === 'district') return area.name;
  return DISTRICT_BY_NAME.get(area.name.toLowerCase()) ?? null;
}

/** Squared distance, corrected for longitude at Sri Lanka's latitude. Orders only. */
function distance(a: readonly [number, number], b: readonly [number, number]): number {
  const dLat = a[0] - b[0];
  const dLng = (a[1] - b[1]) * 0.993;
  return dLat * dLat + dLng * dLng;
}

/** Pure: the other areas, nearest first, capped at MAX_AREA_LINKS. */
export function neighbouringAreas(area: EligibleArea, all: readonly EligibleArea[]): EligibleArea[] {
  const here = CENTRES[area.slug];
  const district = districtOf(area);
  const rank = (other: EligibleArea) => {
    const there = CENTRES[other.slug];
    return {
      other,
      km: here && there ? distance(here, there) : Infinity,
      sameDistrict: district !== null && districtOf(other) === district,
    };
  };
  return all
    .filter((a) => a.slug !== area.slug)
    .map(rank)
    .sort((a, b) => {
      if (a.km !== b.km) return a.km < b.km ? -1 : 1;
      if (a.sameDistrict !== b.sameDistrict) return a.sameDistrict ? -1 : 1;
      return b.other.listingCount - a.other.listingCount;
    })
    .slice(0, MAX_AREA_LINKS)
    .map((r) => r.other);
}
