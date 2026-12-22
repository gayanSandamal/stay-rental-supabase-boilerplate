/**
 * The filter panel's draft: what a renter has picked but not applied yet.
 *
 * Pure, so the rules (dependent fields, swapped ranges, what reaches the URL)
 * are testable without rendering the panel.
 */
import { FILTER_KEYS, isBooleanFilterKey, type FilterKey } from './filter-params';

/** URL-shaped: '' and absent both mean "no preference"; a ticked box is 'true'. */
export type FilterDraft = Partial<Record<FilterKey, string>>;

export function draftFromParams(params: URLSearchParams): FilterDraft {
  const draft: FilterDraft = {};
  for (const key of FILTER_KEYS) {
    const value = params.get(key)?.trim();
    if (!value) continue;
    if (isBooleanFilterKey(key) && value !== 'true') continue;
    draft[key] = value;
  }
  return draft;
}

/** A field that only makes sense beside another. Hidden means not sent. */
const REQUIRES: Array<[FilterKey, (d: FilterDraft) => boolean]> = [
  ['fiberISP', (d) => d.hasFiber === 'true'],
  ['minParkingSpaces', (d) => d.parking === 'true'],
  ['minWaterTankSize', (d) => !!d.waterSource?.includes('tank')],
  ['maxServiceCharge', (d) => d.propertyType === 'apartment'],
];

const RANGES: Array<[FilterKey, FilterKey]> = [
  ['minPrice', 'maxPrice'],
  ['minArea', 'maxArea'],
];

/** The query string to apply. Same selections always give the same string. */
export function draftToQuery(draft: FilterDraft): string {
  const d: FilterDraft = { ...draft };
  for (const [key, applies] of REQUIRES) if (!applies(d)) delete d[key];
  // "200,000 to 50,000" means 50,000 to 200,000, not nothing.
  for (const [lo, hi] of RANGES) {
    if (d[lo] && d[hi] && Number(d[lo]) > Number(d[hi])) [d[lo], d[hi]] = [d[hi], d[lo]];
  }
  const params = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = d[key]?.trim();
    if (value && value !== '0') params.set(key, value);
  }
  return params.toString();
}

/** Everything the panel itself controls; the search box and the sort menu keep theirs. */
export function clearDraft({ search, sortBy }: FilterDraft): FilterDraft {
  return { ...(search && { search }), ...(sortBy && { sortBy }) };
}

/** The same search in another order. '' is Recommended: no `sortBy` at all. */
export function withSort(params: URLSearchParams, sortBy: string): string {
  const next = new URLSearchParams(params);
  if (sortBy) next.set('sortBy', sortBy);
  else next.delete('sortBy');
  next.delete('page');
  return next.toString();
}

/**
 * Filters as a renter counts them: a from-to range is one. The search text and
 * the ordering have their own controls and are not filters here.
 */
export function countPicked(params: URLSearchParams): number {
  const keys = new Set(
    FILTER_KEYS.filter((k) => k !== 'search' && k !== 'sortBy' && params.get(k))
  );
  for (const [lo, hi] of RANGES) if (keys.has(lo) && keys.has(hi)) keys.delete(hi);
  return keys.size;
}

export function countIn(draft: FilterDraft, keys: readonly FilterKey[]): number {
  return keys.filter((k) => draft[k]).length;
}
