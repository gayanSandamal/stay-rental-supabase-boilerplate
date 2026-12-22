import { describe, expect, it } from 'vitest';
import { buildTikTokCaption, TIKTOK_HASHTAG_MAX } from '@/lib/social/caption';

describe('single-listing TikTok caption', () => {
  it('stays within the hashtag count TikTok accepts', () => {
    const listing = { id: 1, title: 'House', city: 'Malabe', district: 'Colombo', propertyType: 'house', bedrooms: 3, rentPerMonth: '100000' };
    const text = buildTikTokCaption(listing as never, { baseUrl: 'https://easyrent.lk' } as never);
    const tags = text.match(/#\S+/g) ?? [];
    expect(tags.length).toBeGreaterThan(0);
    expect(tags.length).toBeLessThanOrEqual(TIKTOK_HASHTAG_MAX);
  });
});
