import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { clearDraft, countPicked, draftFromParams, draftToQuery, withSort } from '@/lib/listings/filter-draft';
import { FILTER_KEYS } from '@/lib/listings/filter-params';

const read = (p: string) =>
  readFileSync(join(process.cwd(), p), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const round = (q: string) => draftToQuery(draftFromParams(new URLSearchParams(q)));

describe('filter draft', () => {
  it('round-trips applied filters, the search text included', () => {
    expect(round('search=kandy&city=Colombo&hasFiber=true&fiberISP=slt')).toBe(
      'search=kandy&city=Colombo&hasFiber=true&fiberISP=slt'
    );
  });
  it('drops what is not a filter, and unticked boxes', () => {
    expect(round('signed_up=1&page=3&parking=false&hasCCTV=1&bedrooms=')).toBe('');
  });
  it('gives one query for one selection, whatever the order', () => {
    expect(draftToQuery({ maxPrice: '9', city: 'Galle' })).toBe(draftToQuery({ city: 'Galle', maxPrice: '9' }));
  });
  it('reads a reversed range the way it was meant', () => {
    expect(draftToQuery({ minPrice: '200000', maxPrice: '50000' })).toBe('minPrice=50000&maxPrice=200000');
  });
  it('never sends a field whose parent choice was undone', () => {
    expect(
      draftToQuery({ fiberISP: 'slt', minParkingSpaces: '2', minWaterTankSize: '500', maxServiceCharge: '9', waterSource: 'mains', propertyType: 'house' })
    ).toBe('propertyType=house&waterSource=mains');
    expect(draftToQuery({ minWaterTankSize: '500', waterSource: 'mains_tank' })).toContain('minWaterTankSize');
  });
  it('never sets a sort nobody chose: that switches off paid ranking', () => {
    expect(draftToQuery({ city: 'Galle' })).not.toContain('sortBy');
  });
  it('counts a range once, and neither the search nor the sort', () => {
    const n = (q: string) => countPicked(new URLSearchParams(q));
    expect(n('minPrice=1&maxPrice=2&city=Galle&search=x&sortBy=newest&signed_up=1')).toBe(2);
    expect(n('maxPrice=2')).toBe(1);
  });
  it('clearing the panel keeps the search box', () => {
    expect(clearDraft({ search: 'kandy', city: 'Galle' })).toEqual({ search: 'kandy' });
  });
  it('clearing or applying the panel keeps the order chosen beside the results', () => {
    expect(clearDraft({ sortBy: 'price_asc', city: 'Galle' })).toEqual({ sortBy: 'price_asc' });
    expect(round('city=Galle&sortBy=price_asc')).toContain('sortBy=price_asc');
  });
  it('sorting keeps the filters, and Recommended leaves no sortBy behind', () => {
    const p = new URLSearchParams('city=Galle&page=3&sortBy=newest');
    expect(withSort(p, 'price_asc')).toBe('city=Galle&sortBy=price_asc');
    expect(withSort(p, '')).toBe('city=Galle');
  });
});

describe('filter panel', () => {
  const panel = read('components/filter-modal.tsx');
  it('offers every filter except the two that cannot match anything', () => {
    const missing = FILTER_KEYS.filter((k) => k !== 'search' && k !== 'sortBy' && !panel.includes(`'${k}'`));
    expect(missing).toEqual(['locationRadius', 'visitedOnly']);
  });
  it('never words an unknown count as zero', () => {
    expect(panel.indexOf('count === null')).toBeLessThan(panel.indexOf('count === 0'));
    expect(read('lib/hooks/use-filter-count.ts')).not.toMatch(/\?\? 0|\|\| 0/);
  });
});

describe('search feedback', () => {
  it('every way of changing the results shares the pending state', () => {
    for (const f of ['active-filters-chips', 'filter-modal', 'enhanced-listings-grid']) {
      const src = read(`components/${f}.tsx`);
      expect(src, f).toContain('useSearchTransition');
      expect(src, f).not.toMatch(/router\.(push|replace)/);
    }
    expect(read('components/listings-search-filter.tsx')).not.toMatch(/router\.push\(`\/listings\?/);
  });
  it('the count endpoint records neither impressions nor demand', () => {
    const route = read('app/api/listings/count/route.ts');
    expect(route).not.toMatch(/trackImpressions|logSearchQuery/);
    expect(route.indexOf('parseListingFilters(')).toBeLessThan(route.indexOf('excludeExclusive'));
  });
  it('counts and lists share one WHERE', () => {
    expect(read('lib/db/queries.ts').match(/activeListingConditions\(filters\)/g)).toHaveLength(2);
  });
});
