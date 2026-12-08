import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  clampDescription,
  fitTitle,
  plainSnippetText,
  renderedTitleLength,
  DESCRIPTION_MAX,
  TITLE_MAX,
} from '@/lib/seo/snippet';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8');

const execute = vi.fn();
vi.mock('@/lib/db/drizzle', () => ({ db: { execute: (...a: unknown[]) => execute(...a) } }));

describe('snippet sizing', () => {
  it('measures titles with the " | Easy Rent" template', () => {
    expect(renderedTitleLength('Rentals')).toBe('Rentals | Easy Rent'.length);
  });

  it('keeps the longest title that fits, and falls back to the shortest', () => {
    const forms = (w: string) => [
      `Houses & Apartments for Rent in ${w}, Sri Lanka`,
      `Houses & Apartments for Rent in ${w}`,
      `Houses for Rent in ${w}`,
    ];
    expect(fitTitle(forms('Colombo District'))).toBe('Houses & Apartments for Rent in Colombo District');
    expect(renderedTitleLength(fitTitle(forms('Thalawathugoda')))).toBeLessThanOrEqual(TITLE_MAX);
    expect(fitTitle(forms('Sri Jayewardenepura Kotte District'))).toBe(
      'Houses for Rent in Sri Jayewardenepura Kotte District'
    );
  });

  it('clamps at a word boundary and marks the cut', () => {
    const long = 'word '.repeat(60);
    const out = clampDescription(long);
    expect(out.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
    expect(out.endsWith('…')).toBe(true);
    expect(out).not.toMatch(/\s…$/);
    expect(clampDescription('short text')).toBe('short text');
  });

  it('strips landlord markdown and emoji from snippet text', () => {
    expect(plainSnippetText('🏡 **FULLY FURNISHED** house\r\n\r\n# For Rent ✅')).toBe(
      'FULLY FURNISHED house For Rent'
    );
    expect(plainSnippetText(null)).toBe('');
  });

  it('keeps Sinhala text intact', () => {
    expect(plainSnippetText('කඩුවෙල ගලඋඩ පාරේ')).toBe('කඩුවෙල ගලඋඩ පාරේ');
  });
});

describe('areaTrailForListing', () => {
  beforeEach(() => {
    vi.resetModules();
    execute.mockReset();
  });

  it('returns only areas with a live page, broadest first, deduplicated', async () => {
    execute.mockResolvedValue([
      { kind: 'district', value: 'Colombo', listing_count: 100 },
      { kind: 'city', value: 'Nugegoda', listing_count: 11 },
      { kind: 'city', value: 'Colombo', listing_count: 40 },
    ]);
    const { areaTrailForListing } = await import('@/lib/seo/area-eligibility');

    const trail = await areaTrailForListing({ city: 'Nugegoda', district: 'Colombo' });
    expect(trail.map((a) => a.slug)).toEqual(['colombo', 'nugegoda']);

    // City and district share a slug: one page, not two crumbs.
    const same = await areaTrailForListing({ city: 'Colombo', district: 'Colombo' });
    expect(same.map((a) => a.slug)).toEqual(['colombo']);

    // A town below the threshold has no page and must not be linked.
    const thin = await areaTrailForListing({ city: 'Kaduwela', district: 'Colombo' });
    expect(thin.map((a) => a.slug)).toEqual(['colombo']);
  });
});

describe('sprint-1 wiring', () => {
  it('the listing gallery no longer hides its photos until mount', () => {
    const src = read('components/property-images-gallery.tsx');
    expect(src).not.toMatch(/>Loading images/);
    expect(src).not.toMatch(/setMounted/);
  });

  it('the footer reads the area snapshot synchronously, never awaiting it', () => {
    const src = read('components/site-footer.tsx');
    expect(src).toMatch(/cachedEligibleAreas\(\)/);
    expect(src).not.toMatch(/await\s+eligibleAreas/);
  });

  it('the homepage area block renders as TrustSignals\' child, not a concurrent sibling', () => {
    const src = read('app/(dashboard)/page.tsx');
    expect(src).toMatch(/<TrustSignals>\s*<PopularAreas \/>\s*<\/TrustSignals>/);
  });

  it('the Organization schema carries a logo and an env-driven sameAs', () => {
    const src = read('app/layout.tsx');
    expect(src).toMatch(/logo: `\$\{baseUrl\}\/icon\.png`/);
    expect(src).toMatch(/sameAs: getSocialProfileUrls\(\)/);
  });
});
