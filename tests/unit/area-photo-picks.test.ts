import { describe, expect, it } from 'vitest';
import { choosePhotos, sceneOf, SCENES, type ScoredPhoto } from '@/lib/social/area-posts/photo-scenes';
import { headlineLines, headlineSize, headlineTokens } from '@/lib/social/area-posts/render';

const p = (url: string, scene: keyof typeof SCENES): ScoredPhoto => ({ url, scene, score: SCENES[scene] });

describe('photo picks', () => {
  it('never leads with or shows a bathroom or a bare room', () => {
    const chosen = choosePhotos([
      p('toilet', 'bathroom'),
      p('floor', 'empty_room'),
      p('kitchen', 'kitchen'),
      p('front', 'exterior'),
      p('bed', 'bedroom_empty'),
      p('lounge', 'living_room'),
    ]);
    expect(chosen).toEqual(['front', 'lounge', 'kitchen']);
  });

  it('skips a listing with nothing worth leading with', () => {
    expect(choosePhotos([p('a', 'bathroom'), p('b', 'kitchen'), p('c', 'empty_room')])).toBeNull();
    expect(choosePhotos([])).toBeNull();
  });

  it("keeps the landlord's order between equally good photos, and allows fewer than three", () => {
    expect(choosePhotos([p('lounge', 'living_room'), p('front', 'exterior')])).toEqual(['lounge', 'front']);
    expect(choosePhotos([p('bed', 'bedroom_furnished'), p('wc', 'bathroom')])).toEqual(['bed']);
  });

  it('reads model labels loosely but never invents a good one', () => {
    expect(sceneOf('Living Room')).toBe('living_room');
    expect(sceneOf('bathroom')).toBe('bathroom');
    expect(sceneOf('a lovely pool')).toBe('other');
    expect(SCENES[sceneOf('a lovely pool')]).toBeLessThan(1);
  });
});

describe('headline wrapping', () => {
  const h = { before: 'Houses for rent in ', area: 'Colombo to Moratuwa', after: ' from Rs. 60,000/month' };

  it('keeps the area and the price each in one piece', () => {
    const t = headlineTokens(h);
    expect(t.filter((x) => x.hi)).toEqual([{ w: 'Colombo to Moratuwa', hi: true, tight: false }]);
    expect(t.map((x) => x.w)).toContain('from Rs. 60,000/month');
  });

  it('puts punctuation after the area outside the highlight', () => {
    const t = headlineTokens({ before: 'Houses for rent in ', area: 'Malabe & Kaduwela', after: ', picked this evening' });
    const i = t.findIndex((x) => x.hi);
    expect(t[i].w).toBe('Malabe & Kaduwela');
    expect(t[i + 1]).toEqual({ w: ',', hi: false, tight: true });
  });

  it('fits every headline in three lines at a readable size, and short ones in two at a big size', () => {
    const areas = ['Nugegoda & Kohuwala', 'Malabe & Kaduwela', 'Colombo to Moratuwa', 'Boralesgamuwa & Piliyandala', 'Battaramulla & Rajagiriya'];
    for (const area of areas) {
      for (const after of [' from Rs. 150,000/month', ' under Rs. 1,300,000', ', picked this evening', '']) {
        const t = headlineTokens({ before: 'Houses for rent in ', area, after });
        expect(headlineLines(t, headlineSize(t)), `${area}${after}`).toBeLessThanOrEqual(3);
        expect(headlineSize(t)).toBeGreaterThanOrEqual(56);
      }
    }
    // The estimate errs wide on purpose (0.5em vs ~0.465em measured), so the
    // real render never wraps to more lines than this — it can't overflow the header.
    const short = headlineTokens({ before: 'Houses for rent in ', area: 'Nugegoda', after: ', picked this evening' });
    expect(headlineLines(short, headlineSize(short))).toBe(2);
    expect(headlineSize(short)).toBeGreaterThanOrEqual(72);
  });
});
