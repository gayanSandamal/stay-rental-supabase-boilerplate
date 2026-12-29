import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The area roundup's TikTok drafts: MEDIA_UPLOAD puts a carousel in the inbox
 * and a person posts it. Pinned here: it never direct-posts, it asks for a
 * reconnect instead of calling TikTok without the scope, and a slot is never
 * sent twice.
 */

const h = vi.hoisted(() => ({
  account: vi.fn(),
  slot: vi.fn(),
  cards: vi.fn(),
  updates: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/lib/db/drizzle', () => ({
  db: {
    query: { socialAccounts: { findFirst: h.account } },
    update: () => ({
      set: (v: Record<string, unknown>) => {
        h.updates.push(v);
        return { where: () => Promise.resolve([]) };
      },
    }),
  },
}));
vi.mock('@/lib/seo/area-eligibility', () => ({ findEligibleArea: async () => null }));
vi.mock('@/lib/social/area-posts/data', async (orig) => ({
  ...(await orig<typeof import('@/lib/social/area-posts/data')>()),
  findSlot: h.slot,
  cardsForIds: h.cards,
  loadAreaCandidates: async () => [],
}));

let calls: Array<{ path: string; body: any }>;
function mockTikTok(state: string, initError?: string) {
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url).pathname;
      calls.push({ path, body: JSON.parse(String(init?.body ?? '{}')) });
      if (path.endsWith('/content/init/')) {
        return initError
          ? new Response(JSON.stringify({ error: { code: initError } }), { status: 403 })
          : new Response(JSON.stringify({ data: { publish_id: 'pub-1' }, error: { code: 'ok' } }));
      }
      return new Response(JSON.stringify({ data: { status: state, fail_reason: 'x' }, error: { code: 'ok' } }));
    })
  );
}

const card = (id: number) => ({
  id, city: 'Malabe', propertyType: 'house', bedrooms: 3, rent: 90_000, priceNegotiable: false,
});
const slot = (over = {}) => ({
  id: 1, slotKey: '2026-12-22-pm', areaSlug: 'malabe', listingIds: '[1,2,3,4]', photoPicks: null,
  status: 'posted', tiktokPublishId: null, ...over,
});

let run: typeof import('@/lib/social/area-posts/run');

beforeEach(async () => {
  vi.stubEnv('TIKTOK_CLIENT_KEY', 'k');
  vi.stubEnv('TIKTOK_CLIENT_SECRET', 's');
  vi.stubEnv('TIKTOK_POLL_INTERVAL_MS', '0');
  vi.resetModules();
  h.updates.length = 0;
  h.account.mockResolvedValue({
    accessToken: 't', refreshToken: 'r', externalAccountId: 'o',
    expiresAt: new Date(Date.now() + 3_600_000), scope: 'user.info.basic,video.publish,video.upload',
  });
  h.slot.mockResolvedValue(slot());
  h.cards.mockResolvedValue([1, 2, 3, 4].map(card));
  mockTikTok('SEND_TO_USER_INBOX');
  run = await import('@/lib/social/area-posts/run');
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('TikTok drafts', () => {
  it('sends the whole carousel to the inbox, never as a direct post', async () => {
    expect(await run.draftToTikTok('2026-12-22-pm')).toMatchObject({ status: 'sent', publishId: 'pub-1' });
    const init = calls.find((c) => c.path.endsWith('/content/init/'))!.body;
    expect(init.post_mode).toBe('MEDIA_UPLOAD');
    expect(init.source_info.photo_images).toEqual(run.roundupImageUrls('2026-12-22-pm', 4));
    expect(init.post_info).not.toHaveProperty('privacy_level');
    expect(init.post_info.title.length).toBeLessThanOrEqual(90);
    expect(init.post_info.description.length).toBeLessThanOrEqual(4000);
    expect(h.updates[0]).toMatchObject({ tiktokPublishId: 'pub-1', tiktokError: null });
  });

  it('never sends a slot twice', async () => {
    h.slot.mockResolvedValue(slot({ tiktokPublishId: 'old' }));
    expect(await run.draftToTikTok('2026-12-22-pm')).toEqual({ status: 'already', publishId: 'old' });
    expect(calls).toHaveLength(0);
  });

  it('keeps the id when TikTok is still processing, so a retry cannot duplicate it', async () => {
    mockTikTok('PROCESSING_DOWNLOAD');
    expect(await run.draftToTikTok('2026-12-22-pm')).toMatchObject({ status: 'sent' });
    expect(h.updates[0]).toMatchObject({ tiktokPublishId: 'pub-1' });
  });

  it('asks for a reconnect when the account never granted video.upload', async () => {
    h.account.mockResolvedValue({ accessToken: 't', scope: 'user.info.basic,video.publish' });
    const res = await run.draftToTikTok('2026-12-22-pm');
    expect(res).toMatchObject({ status: 'failed', error: expect.stringContaining('Connect TikTok') });
    expect(calls).toHaveLength(0);
  });

  it.each([
    ['a refused upload', 'x', 'spam_risk_too_many_pending_share'],
    ['a failed download', 'FAILED', undefined],
  ])('records %s and leaves the slot retriable', async (_n, state, initError) => {
    mockTikTok(state, initError);
    expect((await run.draftToTikTok('2026-12-22-pm')).status).toBe('failed');
    expect(h.updates[0]).toHaveProperty('tiktokError');
    expect(h.updates[0]).not.toHaveProperty('tiktokPublishId');
  });

  it('does not draft a slot that has not posted, or when the run is short of time', async () => {
    h.slot.mockResolvedValue(slot({ status: 'failed' }));
    expect((await run.draftToTikTok('2026-12-22-pm')).status).toBe('skipped');
    h.slot.mockResolvedValue(slot());
    expect((await run.draftToTikTok('2026-12-22-pm', Date.now() - 200_000)).status).toBe('skipped');
    expect(calls).toHaveLength(0);
  });
});
