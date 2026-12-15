import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  AREAS,
  BROWSE,
  HEADER_ITEMS,
  HOME,
  headerAriaCurrent,
  headerSection,
  listingTrail,
} from '@/lib/navigation/sections';

describe('headerSection', () => {
  it('lights a section for every page inside it, not just its own url', () => {
    expect(headerSection('/listings')).toBe('/listings');
    expect(headerSection('/listings/123')).toBe('/listings');
    expect(headerSection('/rentals')).toBe('/rentals');
    expect(headerSection('/rentals/nugegoda')).toBe('/rentals');
    expect(headerSection('/how-to-use')).toBe('/how-to-use');
  });

  it('lights Home only on / itself', () => {
    expect(headerSection('/')).toBe('/');
    expect(headerSection('/safety')).toBeNull();
    expect(headerSection('/some-publisher')).toBeNull();
  });

  it('does not treat a shared prefix as the same section', () => {
    expect(headerSection('/listingsfoo')).toBeNull();
    expect(headerSection('/rentals-guide')).toBeNull();
  });

  it('has an Areas item pointing at /rentals', () => {
    expect(HEADER_ITEMS.map((i) => i.label)).toContain('Areas');
    expect(HEADER_ITEMS.find((i) => i.label === 'Areas')?.href).toBe('/rentals');
  });
});

describe('headerAriaCurrent', () => {
  it('is "page" on the section page and "true" deeper inside it', () => {
    expect(headerAriaCurrent('/rentals', '/rentals')).toBe('page');
    expect(headerAriaCurrent('/rentals/nugegoda', '/rentals')).toBe('true');
    expect(headerAriaCurrent('/rentals/nugegoda', '/listings')).toBeUndefined();
  });
});

describe('listingTrail', () => {
  it('goes through the area page when the town has one', () => {
    const area = { name: 'Nugegoda', href: '/rentals/nugegoda' };
    expect(listingTrail(area)).toEqual([HOME, AREAS, area]);
  });
  it('falls back to Browse Listings, so a breadcrumb never links to a 404', () => {
    expect(listingTrail(null)).toEqual([HOME, BROWSE]);
  });
});

describe('back bar', () => {
  // Comments stripped: the source explains WHY history.length is not used.
  const src = readFileSync('components/navigation/back-button.tsx', 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  it('only goes "back" when the previous entry is ours (same-origin Navigation API)', () => {
    expect(src).toContain('currentEntry');
    expect(src).not.toMatch(/history\.length/);
  });
  it('is a real link to the parent, so it works with JS off and never leaves the site', () => {
    expect(src).toMatch(/<Link[\s\S]*href=\{parent\.href\}/);
  });
});
