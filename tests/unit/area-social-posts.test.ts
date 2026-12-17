import { describe, expect, it } from 'vitest';
import {
  AREAS,
  areasInOrderFor,
  isSlotKey,
  layoutFor,
  slotIndex,
  slotKeyFor,
} from '@/lib/social/area-posts/areas';
import { facebookCaption, instagramCaption, type CaptionInput } from '@/lib/social/area-posts/caption';
import { homeLabel, rankCandidates, type Candidate } from '@/lib/social/area-posts/pick';
import { layoutBoxes } from '@/lib/social/area-posts/render';

const area = (slug: string) => AREAS.find((a) => a.slug === slug)!;

describe('slots', () => {
  it('maps Colombo time to the morning and evening slot', () => {
    // 01:00 UTC = 06:30 Colombo, 12:00 UTC = 17:30 Colombo.
    expect(slotKeyFor(new Date('2026-12-18T01:00:00Z'))).toBe('2026-12-18-am');
    expect(slotKeyFor(new Date('2026-12-18T12:00:00Z'))).toBe('2026-12-18-pm');
    // 20:00 UTC on the 17th is already 01:30 on the 18th in Colombo.
    expect(slotKeyFor(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18-am');
  });

  it('validates slot keys', () => {
    expect(isSlotKey('2026-12-18-am')).toBe(true);
    expect(isSlotKey('2026-12-18-noon')).toBe(false);
    expect(isSlotKey('2026-12-18-am; drop')).toBe(false);
  });

  it('carries on the rotation the laptop task started', () => {
    expect(areasInOrderFor('2026-12-17-pm')[0].slug).toBe('nugegoda');
    expect(areasInOrderFor('2026-12-18-am')[0].slug).toBe('maharagama');
    expect(areasInOrderFor('2026-12-18-pm')[0].slug).toBe('malabe');
    expect(areasInOrderFor('2026-12-20-pm')[0].slug).toBe('nugegoda');
  });

  it('falls back through every area exactly once', () => {
    const order = areasInOrderFor('2027-01-05-am').map((a) => a.slug);
    expect(new Set(order).size).toBe(AREAS.length);
  });

  it('does not pin an area to one layout', () => {
    const start = slotIndex('2026-12-17-pm');
    const layouts = new Set<number>();
    for (let k = 0; k < 3; k++) {
      // The same area comes round every AREAS.length slots.
      const i = start + k * AREAS.length;
      const day = new Date(Math.floor(i / 2) * 86_400_000).toISOString().slice(0, 10);
      layouts.add(layoutFor(`${day}-${i % 2 ? 'pm' : 'am'}`));
    }
    expect(layouts.size).toBe(3);
  });
});

describe('picking listings', () => {
  const base: Candidate = {
    id: 1,
    city: 'Malabe',
    propertyType: 'house',
    bedrooms: 3,
    rent: 90_000,
    photoCount: 5,
    publishedAt: new Date('2026-12-01'),
  };

  it('keeps homes in the area that are worth a tile', () => {
    const m = area('malabe');
    const ranked = rankCandidates(
      m,
      [
        base,
        { ...base, id: 2, city: 'kaduwela' },
        { ...base, id: 3, city: 'Kandy' },
        { ...base, id: 4, propertyType: 'room' },
        { ...base, id: 5, rent: 25_000 },
        { ...base, id: 6, rent: null },
        { ...base, id: 7, photoCount: 1 },
      ],
      new Set()
    );
    expect(ranked.map((c) => c.id).sort()).toEqual([1, 2]);
  });

  it('puts recently shown homes last, newest first otherwise', () => {
    const m = area('malabe');
    const ranked = rankCandidates(
      m,
      [
        { ...base, id: 1, publishedAt: new Date('2026-12-10') },
        { ...base, id: 2, publishedAt: new Date('2026-12-01') },
        { ...base, id: 3, publishedAt: new Date('2026-12-15') },
      ],
      new Set([3])
    );
    expect(ranked.map((c) => c.id)).toEqual([1, 2, 3]);
  });

  it('labels a home', () => {
    expect(homeLabel({ bedrooms: 4, propertyType: 'house' })).toBe('4BR House');
    expect(homeLabel({ bedrooms: 0, propertyType: 'Apartment' })).toBe('Studio Apartment');
  });
});

describe('captions', () => {
  const input: CaptionInput = {
    area: area('maharagama'),
    cards: [223, 229, 236, 191].map((id) => ({
      id,
      city: 'Maharagama',
      propertyType: 'house',
      bedrooms: 3,
      rent: 95_000,
      photoUrl: 'https://example.test/x.webp',
    })),
    areaTotal: 21,
    baseUrl: 'https://easyrent.lk',
    areaUrl: 'https://easyrent.lk/rentals/maharagama',
  };

  it('links every listing on Facebook and codes every listing on Instagram', () => {
    const fb = facebookCaption(input);
    for (const id of [223, 229, 236, 191]) expect(fb).toContain(`https://easyrent.lk/listings/${id}`);
    expect(fb).toContain('See all 21+ homes in this area: https://easyrent.lk/rentals/maharagama');
    const ig = instagramCaption(input);
    for (const id of [223, 229, 236, 191]) expect(ig).toContain(`EZR${id}`);
    expect(ig).not.toContain('https://');
  });

  it('falls back to /listings when the area page is not live', () => {
    expect(facebookCaption({ ...input, areaUrl: null })).toContain('https://easyrent.lk/listings\n');
  });

  it('never makes the claims the business cannot stand behind', () => {
    for (const text of [facebookCaption(input), instagramCaption(input)]) {
      expect(text).not.toMatch(/commission|broker|direct from owner|100% free|affordable|budget/i);
    }
  });

  it("carries no phone number but Easy Rent's own WhatsApp line", () => {
    for (const text of [facebookCaption(input), instagramCaption(input)]) {
      const numbers = text.match(/\b0\d{2}[ -]?\d{3}[ -]?\d{4}\b/g) ?? [];
      expect(numbers).toEqual(['077 071 1939']);
    }
  });
});

describe('collage layouts', () => {
  it('fits four non-overlapping tiles inside the grid for every layout', () => {
    for (const layout of [0, 1, 2]) {
      const boxes = layoutBoxes(layout);
      expect(boxes).toHaveLength(4);
      for (const b of boxes) {
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.x + b.w).toBeLessThanOrEqual(992);
        expect(b.y + b.h).toBeLessThanOrEqual(910);
      }
      for (let i = 0; i < 4; i++)
        for (let j = i + 1; j < 4; j++) {
          const [a, b] = [boxes[i], boxes[j]];
          const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
          expect(overlap, `layout ${layout} tiles ${i},${j}`).toBe(false);
        }
    }
  });
});
