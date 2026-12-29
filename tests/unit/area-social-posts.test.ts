import { describe, expect, it } from 'vitest';
import {
  AREAS,
  areasInOrderFor,
  isSlotKey,
  layoutFor,
  nextSlotKeys,
  slotIndex,
  slotKeyFor,
} from '@/lib/social/area-posts/areas';
import {
  facebookCaption,
  instagramCaption,
  sinhalaCity,
  sinhalaHomeLabel,
  tiktokCaption,
  tiktokTitle,
  type CaptionInput,
} from '@/lib/social/area-posts/caption';
import { featureChips, homeLabel, rankCandidates, rentRange, type Candidate } from '@/lib/social/area-posts/pick';
import { factsLine, GRID_H, GRID_W, layoutBoxes, slidePhotoBoxes } from '@/lib/social/area-posts/render';
import { bigLine, headlineFor, headlineHooks, roundAbove } from '@/lib/social/area-posts/headline';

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
      new Map()
    );
    expect(ranked.map((c) => c.id).sort()).toEqual([1, 2]);
  });

  it('puts never-shown homes first, then the ones shown longest ago', () => {
    const ranked = rankCandidates(
      area('malabe'),
      [
        { ...base, id: 1, publishedAt: new Date('2026-12-10') },
        { ...base, id: 2, publishedAt: new Date('2026-12-01') },
        { ...base, id: 3, publishedAt: new Date('2026-12-15') },
        { ...base, id: 4, publishedAt: new Date('2026-12-14') },
      ],
      new Map([
        [3, 50],
        [4, 44],
      ])
    );
    expect(ranked.map((c) => c.id)).toEqual([1, 2, 4, 3]);
  });

  it('works through a whole area before repeating a home', () => {
    const homes = Array.from({ length: 12 }, (_, i) => ({ ...base, id: i + 1 }));
    const shown = new Map<number, number>();
    const sets = [0, 6, 12, 18].map((slot) => {
      const ids = rankCandidates(area('malabe'), homes, shown).slice(0, 4).map((c) => c.id);
      ids.forEach((id) => shown.set(id, slot));
      return ids;
    });
    expect(new Set(sets.slice(0, 3).flat()).size).toBe(12);
    expect(sets[3].sort()).toEqual(sets[0].sort());
  });

  it('labels a home', () => {
    expect(homeLabel({ bedrooms: 4, propertyType: 'house' })).toBe('4BR House');
    expect(homeLabel({ bedrooms: 0, propertyType: 'Apartment' })).toBe('Studio Apartment');
  });
});

describe('captions', () => {
  const input: CaptionInput = {
    slotKey: '2026-12-18-am',
    area: area('maharagama'),
    cards: [223, 229, 236, 191].map((id, i) => ({
      id,
      city: 'Maharagama',
      propertyType: 'house',
      bedrooms: 3,
      rent: 95_000 + i * 5_000,
      photoUrl: 'https://example.test/x.webp',
      photoUrls: ['https://example.test/x.webp'],
      bathrooms: 2,
      areaSqft: null,
      priceNegotiable: i === 0,
      features: [],
    })),
    areaTotal: 21,
    baseUrl: 'https://easyrent.lk',
    areaUrl: 'https://easyrent.lk/rentals/maharagama',
  };

  it('links every listing on Facebook and codes every listing on Instagram', () => {
    const fb = facebookCaption(input);
    for (const id of [223, 229, 236, 191]) expect(fb).toContain(`https://easyrent.lk/listings/${id}`);
    expect(fb).toContain('21+ homes in this area on Easy Rent.\n👉 https://easyrent.lk/rentals/maharagama');
    const ig = instagramCaption(input);
    for (const id of [223, 229, 236, 191]) expect(ig).toContain(`EZR${id}`);
    expect(ig).not.toContain('https://');
  });

  it('falls back to /listings when the area page is not live', () => {
    expect(facebookCaption({ ...input, areaUrl: null })).toContain('https://easyrent.lk/listings\n');
  });

  it('gives TikTok at most the 5 hashtags it accepts, the area among them', () => {
    const tags = tiktokCaption(input).match(/#\S+/g) ?? [];
    expect(tags.length).toBeLessThanOrEqual(5);
    expect(tags).toContain(`#${input.area.tag}`);
  });

  it('never makes the claims the business cannot stand behind', () => {
    for (const text of [facebookCaption(input), instagramCaption(input), tiktokCaption(input)]) {
      expect(text).not.toMatch(/commission|broker|direct from owner|100% free|affordable|budget/i);
    }
  });

  it("carries no phone number but Easy Rent's own WhatsApp line", () => {
    for (const text of [facebookCaption(input), instagramCaption(input), tiktokCaption(input)]) {
      const numbers = text.match(/\b0\d{2}[ -]?\d{3}[ -]?\d{4}\b/g) ?? [];
      expect([...new Set(numbers)]).toEqual(['077 071 1939']);
    }
  });
});

describe('bilingual, numbered captions', () => {
  const base: Omit<CaptionInput, 'cards'> = {
    slotKey: '2026-12-17-pm',
    area: area('nugegoda'),
    areaTotal: 9,
    baseUrl: 'https://easyrent.lk',
    areaUrl: null,
  };
  const cards = [
    { id: 11, city: 'Nugegoda', propertyType: 'house', bedrooms: 3, rent: 85_000 },
    { id: 12, city: 'Kohuwala', propertyType: 'apartment', bedrooms: 2, rent: 120_000 },
    { id: 13, city: 'Mirihana', propertyType: 'house', bedrooms: 0, rent: 45_000 },
    { id: 14, city: 'Nugegoda', propertyType: 'house', bedrooms: 4, rent: 150_000 },
  ].map((c) => ({ ...c, photoUrl: '', photoUrls: [], bathrooms: null, areaSqft: null, priceNegotiable: false, features: [] }));
  const input = { ...base, cards };

  it('puts Sinhala first, then English', () => {
    for (const text of [facebookCaption(input), instagramCaption(input), tiktokCaption(input)]) {
      const heads = text.split('\n').filter((l) => l.startsWith('🏡 '));
      expect(heads).toHaveLength(2);
      expect(heads[0]).toMatch(/[\u0D80-\u0DFF]/);
      expect(heads[1]).toContain('Nugegoda & Kohuwala');
      expect(heads[1]).not.toMatch(/[\u0D80-\u0DFF]/);
    }
  });

  it('numbers every home the same way in both languages and in the links', () => {
    const fb = facebookCaption(input);
    cards.forEach((c, i) => {
      const n = ['1️⃣', '2️⃣', '3️⃣', '4️⃣'][i];
      // Sinhala line, English line, and the link line all carry the same number and code.
      const lines = fb.split('\n').filter((l) => l.startsWith(n));
      expect(lines).toHaveLength(3);
      expect(lines[0]).toContain(`EZR${c.id}`);
      expect(lines[1]).toContain(`EZR${c.id}`);
      expect(lines[2]).toBe(`${n} https://easyrent.lk/listings/${c.id}`);
    });
  });

  it('writes natural Sinhala labels and town names', () => {
    expect(sinhalaHomeLabel({ bedrooms: 3, propertyType: 'house' })).toBe('කාමර 3ක නිවසක්');
    expect(sinhalaHomeLabel({ bedrooms: 2, propertyType: 'Apartment' })).toBe('කාමර 2ක ඇපාර්ට්මන්ට් එකක්');
    expect(sinhalaCity('Nugegoda')).toBe('නුගේගොඩ');
    expect(sinhalaCity('Nowhere Town')).toBe('Nowhere Town');
    expect(tiktokTitle(area('maharagama')).length).toBeLessThanOrEqual(90);
  });

  it('gives the rent range for the cover', () => {
    expect(rentRange(cards)).toBe('LKR 45,000 – 150,000');
    expect(rentRange([cards[0]])).toBe('LKR 85,000');
  });
});

describe('cover headline', () => {
  const mk = (rents: number[], beds: number[], type = 'house') =>
    rents.map((rent, i) => ({
      id: i + 1,
      city: 'Nugegoda',
      propertyType: type,
      bedrooms: beds[i],
      rent,
      photoUrl: '',
      photoUrls: [],
      bathrooms: null,
      areaSqft: null,
      priceNegotiable: false,
      features: [],
    }));
  const a = area('nugegoda');

  it('only makes claims true of the four homes shown', () => {
    const cards = mk([80_500, 120_000, 185_000, 299_999], [3, 4, 3, 5]);
    const big = headlineHooks('2026-12-18-pm', a, cards).map(bigLine);
    expect(big).toContain('Houses for rent in Nugegoda & Kohuwala from Rs. 80,000/month'); // floored
    expect(big).toContain('Houses for rent in Nugegoda & Kohuwala under Rs. 300,000'); // strictly above 299,999
    expect(big).toContain('Houses for rent in Nugegoda & Kohuwala, picked this evening');
    expect(big).toContain('3+ bedroom houses for rent in Nugegoda & Kohuwala');
  });

  it('keeps "under" strictly true at a round figure', () => {
    expect(roundAbove(80_000)).toBe(90_000);
    expect(roundAbove(85_000)).toBe(90_000);
    expect(roundAbove(299_999)).toBe(300_000);
    expect(roundAbove(300_000)).toBe(325_000);
    expect(roundAbove(1_250_000)).toBe(1_300_000);
  });

  it('drops the bedroom hook when one home is smaller, and says Homes when not all are houses', () => {
    const cards = mk([60_000, 70_000, 80_000, 90_000], [2, 3, 3, 3]);
    cards[1].propertyType = 'apartment';
    const big = headlineHooks('2026-12-18-am', a, cards).map(bigLine);
    expect(big.some((h) => /bedroom/.test(h))).toBe(false);
    expect(big.every((h) => h.startsWith('Homes for rent in '))).toBe(true);
    expect(big).toContain('Homes for rent in Nugegoda & Kohuwala, picked this morning');
  });

  it('ALWAYS names the area in the big line, highlighted, and in both caption lines', () => {
    const cards = mk([45_000, 99_000, 150_000, 1_250_000], [3, 3, 4, 6]);
    for (const x of AREAS) {
      for (const slot of ['2026-12-18-am', '2026-12-18-pm']) {
        for (const h of headlineHooks(slot, x, cards)) {
          expect(h.area).toBe(x.short);
          expect(h.area.length).toBeGreaterThan(0);
          expect(bigLine(h)).toContain(x.short);
          expect(h.en).toContain(x.name);
          expect(h.si).toContain(x.si);
        }
      }
    }
  });

  it('shortens an area to at most two towns, and keeps its first town', () => {
    for (const x of AREAS) {
      expect(x.short.split(/,| & | to /).length).toBeLessThanOrEqual(2);
      expect(x.name.startsWith(x.short.split(/,| & | to /)[0])).toBe(true);
    }
  });

  it('leads differently on consecutive visits to the same area', () => {
    const cards = mk([80_000, 120_000, 185_000, 300_000], [3, 4, 3, 5]);
    // Nugegoda comes round every 6 slots.
    const visits = ['2026-12-17-pm', '2026-12-20-pm', '2026-12-23-pm', '2026-12-26-pm'];
    const leads = visits.map((s) => bigLine(headlineFor(s, a, cards)));
    expect(new Set(leads).size).toBe(leads.length);
  });

  it('fits three lines at the smallest size, has Sinhala, and keeps to the copy rules', () => {
    for (const x of AREAS) {
      for (const h of headlineHooks('2026-12-18-pm', x, mk([45_000, 99_000, 150_000, 1_250_000], [3, 3, 4, 6]))) {
        expect(bigLine(h).length).toBeLessThanOrEqual(80);
        expect(h.si).toMatch(/[\u0D80-\u0DFF]/);
        expect(`${bigLine(h)} ${h.en}`).not.toMatch(/affordable|budget|cheap|commission|broker|direct from owner|100% free|\bnew\b/i);
      }
    }
  });
});

describe('captions promise only what exists', () => {
  it('offers email alerts, never WhatsApp alerts', () => {
    const cards = [1, 2, 3, 4].map((id) => ({
      id, city: 'Malabe', propertyType: 'house', bedrooms: 3, rent: 90_000,
      photoUrl: '', photoUrls: [], bathrooms: null, areaSqft: null, priceNegotiable: false, features: [],
    }));
    const input: CaptionInput = { slotKey: '2026-12-18-pm', area: area('malabe'), cards, areaTotal: 8, baseUrl: 'https://easyrent.lk', areaUrl: null };
    for (const text of [facebookCaption(input), instagramCaption(input), tiktokCaption(input)]) {
      expect(text).toContain('email you');
      expect(text).toContain('ඊමේල්');
      expect(text).not.toMatch(/whatsapp (alert|notif)/i);
      expect(text).toContain('last slide');
    }
  });
});

describe('detail slides', () => {
  it('prints only facts that are true, never a default false as a "no"', () => {
    const none = {
      parking: false,
      parkingSpaces: null,
      powerBackup: 'none',
      hasFiber: false,
      acUnits: 0,
      isGated: false,
      hasCCTV: false,
      petsAllowed: false,
      waterSource: null,
    };
    expect(featureChips(none)).toEqual([]);
    expect(featureChips({ ...none, parking: true, parkingSpaces: 2, powerBackup: 'solar', acUnits: 3, hasFiber: true, isGated: true }))
      .toEqual(['Parking for 2', 'Solar power', '3 A/C', 'Fiber internet']);
  });

  it('leaves unknown facts out of the facts line', () => {
    const card = { bedrooms: 3, bathrooms: null, areaSqft: null } as Parameters<typeof factsLine>[0];
    expect(factsLine(card)).toBe('3 bedrooms');
    expect(factsLine({ ...card, bathrooms: 2, areaSqft: 1200 })).toBe('3 bedrooms · 2 bathrooms · 1,200 sq ft');
  });

  it('lays out one big photo and two small ones, inside the canvas', () => {
    for (const count of [1, 2, 3]) {
      const boxes = slidePhotoBoxes(count);
      expect(boxes).toHaveLength(count < 3 ? 1 : 3);
      for (const b of boxes) {
        expect(b.x + b.w).toBeLessThanOrEqual(1080);
        expect(b.y + b.h).toBeLessThanOrEqual(1000);
      }
    }
  });

  it('prepares the next two slots in order', () => {
    expect(nextSlotKeys('2026-12-18-am', 2)).toEqual(['2026-12-18-pm', '2026-12-19-am']);
    expect(nextSlotKeys('2026-12-31-pm', 2)).toEqual(['2027-01-01-am', '2027-01-01-pm']);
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
        expect(b.x + b.w).toBeLessThanOrEqual(GRID_W);
        expect(b.y + b.h).toBeLessThanOrEqual(GRID_H);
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
