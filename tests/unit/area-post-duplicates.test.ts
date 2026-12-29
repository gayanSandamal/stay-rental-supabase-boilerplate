import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * One slot, one post. Between 2026-12-23 and 12-29 five runs were killed at
 * the function's time limit after posting but before saving the post ids, and
 * the :30 retry published the same carousel again.
 */

const h = vi.hoisted(() => ({
  row: null as Record<string, any> | null,
  log: [] as string[],
  fbPublish: vi.fn(),
  fbRecent: vi.fn(),
  igPublish: vi.fn(),
  igRecent: vi.fn(),
}));

// One-row fake of social_area_posts: every write is applied, so the test can
// see what a retry would find after a run dies.
vi.mock('@/lib/db/drizzle', () => ({
  db: {
    update: () => ({
      set: (v: Record<string, unknown>) => ({
        where: () => {
          Object.assign(h.row!, v);
          h.log.push(`save:${Object.keys(v).filter((k) => k !== 'updatedAt').join(',')}`);
          return Object.assign(Promise.resolve([]), { returning: async () => [{ ...h.row }] });
        },
      }),
    }),
  },
}));
vi.mock('@/lib/feature-flags', async (orig) => ({
  ...(await orig<typeof import('@/lib/feature-flags')>()),
  isFeatureEnabled: (f: string) => f === 'socialPublishFacebookPage' || f === 'socialPublishInstagram',
}));
vi.mock('@/lib/seo/area-eligibility', () => ({ findEligibleArea: async () => null }));
vi.mock('@/lib/social/area-posts/data', async (orig) => ({
  ...(await orig<typeof import('@/lib/social/area-posts/data')>()),
  // Only the slot under test exists; the ones being prepared ahead look taken.
  findSlot: async (key: string) => (key === '2026-12-29-pm' ? h.row && { ...h.row } : { status: 'prepared' }),
  cardsForIds: async (ids: number[]) =>
    ids.map((id) => ({
      id, city: 'Nugegoda', propertyType: 'house', bedrooms: 3, rent: 90_000, priceNegotiable: false,
      photoUrl: 'x', photoUrls: ['x'], bathrooms: null, areaSqft: null, features: [],
    })),
  loadAreaCandidates: async () => [],
}));
vi.mock('@/lib/social/adapters/facebook-page', () => ({
  facebookPageAdapter: { platform: 'facebook_page', isConfigured: () => true, publish: h.fbPublish, recentPosts: h.fbRecent },
}));
vi.mock('@/lib/social/adapters/instagram', () => ({
  instagramAdapter: { platform: 'instagram', isConfigured: () => true, publish: h.igPublish, recentPosts: h.igRecent },
}));

import { runAreaRoundup } from '@/lib/social/area-posts/run';

const SLOT = '2026-12-29-pm';
const slot = (over = {}) => ({
  id: 1, slotKey: SLOT, areaSlug: 'nugegoda', listingIds: '[221,218,179,146]', photoPicks: null, layout: 0,
  status: 'prepared', facebookPostId: null, instagramPostId: null, error: null, updatedAt: new Date(), ...over,
});
const post = (id: string, codes: number[], minutesAgo = 30) => ({
  id, caption: codes.map((c) => `· EZR${c}`).join('\n'), permalink: `https://p/${id}`,
  createdAt: new Date(Date.now() - minutesAgo * 60_000),
});
const none = { ok: true, posts: [] };

beforeEach(() => {
  h.log.length = 0;
  h.row = slot();
  h.fbPublish.mockReset().mockImplementation(async () => (h.log.push('publish:fb'), { ok: true, remotePostId: 'fb-new' }));
  h.igPublish.mockReset().mockImplementation(async () => (h.log.push('publish:ig'), { ok: true, remotePostId: 'ig-new' }));
  h.fbRecent.mockReset().mockResolvedValue(none);
  h.igRecent.mockReset().mockResolvedValue(none);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('x', { headers: { 'content-type': 'image/jpeg' } })));
});

describe('area post duplicates', () => {
  it('saves each post id before doing anything else', async () => {
    expect((await runAreaRoundup(SLOT)).status).toBe('posted');
    const at = (s: string) => h.log.findIndex((l) => l.startsWith(s));
    expect(at('save:facebookPostId')).toBe(at('publish:fb') + 1);
    expect(at('publish:ig')).toBeGreaterThan(at('save:facebookPostId'));
    expect(at('save:instagramPostId')).toBe(at('publish:ig') + 1);
    // A first attempt has nothing to look for.
    expect(h.fbRecent).not.toHaveBeenCalled();
  });

  it('adopts posts a dead run left behind instead of posting again', async () => {
    h.row = slot({ status: 'claimed' });
    h.fbRecent.mockResolvedValue({ ok: true, posts: [post('fb-1', [221, 218, 179, 146])] });
    h.igRecent.mockResolvedValue({ ok: true, posts: [post('ig-1', [221, 218, 179, 146])] });
    expect((await runAreaRoundup(SLOT)).status).toBe('posted');
    expect(h.fbPublish).not.toHaveBeenCalled();
    expect(h.igPublish).not.toHaveBeenCalled();
    expect(h.row).toMatchObject({ facebookPostId: 'fb-1', instagramPostId: 'ig-1', status: 'posted' });
  });

  it('posts on a retry when nothing matching is up', async () => {
    h.row = slot({ status: 'claimed' });
    // Another slot, a longer id that merely starts the same, and last week's post.
    h.igRecent.mockResolvedValue({
      ok: true,
      posts: [post('a', [1, 2, 3, 4]), post('b', [2210, 218, 179, 146]), post('c', [221, 218, 179, 146], 6 * 24 * 60)],
    });
    expect((await runAreaRoundup(SLOT)).status).toBe('posted');
    expect(h.igPublish).toHaveBeenCalledTimes(1);
  });

  it('does not post blind when an earlier run may have, and stays careful next time', async () => {
    h.row = slot({ status: 'claimed' });
    h.igRecent.mockResolvedValue({ ok: false, error: 'nope' });
    for (let i = 0; i < 2; i++) {
      expect((await runAreaRoundup(SLOT)).status).toBe('partial');
      expect(h.igPublish).not.toHaveBeenCalled();
    }
    expect(h.row!.error).toContain('could not check');
  });

  it('still retries a plain refusal when the lookup is unavailable', async () => {
    h.row = slot({ status: 'partial', facebookPostId: 'fb-1', error: 'instagram: Invalid image' });
    h.igRecent.mockResolvedValue({ ok: false, error: 'nope' });
    expect((await runAreaRoundup(SLOT)).status).toBe('posted');
    expect(h.igPublish).toHaveBeenCalledTimes(1);
    expect(h.fbPublish).not.toHaveBeenCalled();
  });
});
