import { afterEach, describe, expect, it, vi } from 'vitest';
import { embeddedAlbum, mergePhotos, photoSetUrls } from '@/lib/imports/facebook/album';
import { resolvePost } from '@/lib/imports/facebook/resolve';

const img = (id: number, host = 'scontent.fcmb1-2.fna.fbcdn.net', q = '') =>
  `https://${host}/v/t39/9000000${id}_7000000${id}_8000000${id}_n.jpg${q}`;
const esc = (o: unknown) => JSON.stringify(o).replace(/\//g, '\\/');
const node = (id: number, extra = {}) => ({
  media: { __typename: 'Photo', image: { uri: img(id, undefined, '?s=590') }, viewer_image: { uri: img(id, undefined, '?s=1280') }, caption: 'a "}{" b', ...extra },
});
const page = (ids: number[], count: number, token = 'pcb.123') =>
  `<meta property="og:title" content="House"><meta property="og:description" content="For rent"><meta property="og:image" content="${img(1)}">` +
  `<script>{"mediaset_token":"${token}","url":"x","all_subattachments":${esc({ count, nodes: ids.map((i) => node(i)) })}}</script>`;
const setPage = (ids: number[]) => `{"media":${esc({ edges: ids.map((i) => ({ node: { __typename: 'Photo', image: { uri: img(i) } } })) })}}`;

describe('embeddedAlbum', () => {
  it('returns every photo, full size, in album order', () => {
    const album = embeddedAlbum(page([1, 2, 3], 3), img(1));
    expect(album).toEqual({ urls: [1, 2, 3].map((i) => img(i, undefined, '?s=1280')), count: 3, setToken: 'pcb.123' });
  });
  it("never takes another post's album", () => {
    expect(embeddedAlbum(page([2, 3], 2), img(1))).toBeNull();
    const both = page([5, 6], 2) + page([1, 2], 2);
    expect(embeddedAlbum(both, img(1))?.urls).toHaveLength(2);
    expect(embeddedAlbum(both, img(1))?.urls[0]).toContain('70000001_');
  });
  it('refuses URLs off the photo CDN, and videos', () => {
    const bad = `"all_subattachments":${esc({ count: 4, nodes: [node(1), { media: { image: { uri: img(2, 'evil-fbcdn.net') } } }, { media: { image: { uri: 'http://169.254.169.254/1_2_3_n.jpg' } } }, node(4, { __typename: 'Video' })] })}`;
    expect(embeddedAlbum(bad, img(1))?.urls).toHaveLength(1);
  });
  it('gives up quietly on broken markup', () => {
    expect(embeddedAlbum('"all_subattachments":{"nodes":[', img(1))).toBeNull();
    expect(embeddedAlbum(page([1], 1), null)).toBeNull();
    expect(photoSetUrls('nothing', [img(1)])).toEqual([]);
  });
});

describe('mergePhotos', () => {
  it('dedupes sizes of one photo and stops at six', () => {
    expect(mergePhotos([img(1, undefined, '?a')], [img(1, undefined, '?b'), img(2)])).toHaveLength(2);
    expect(mergePhotos([1, 2, 3, 4, 5].map((i) => img(i)), [6, 7, 8].map((i) => img(i)))).toHaveLength(6);
  });
});

describe('resolvePost', () => {
  afterEach(() => vi.unstubAllGlobals());
  const url = 'https://www.facebook.com/groups/1/permalink/123/';
  const stub = (...bodies: string[]) => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (u: string) => {
      calls.push(String(u));
      return new Response(bodies[calls.length - 1] ?? '', { headers: { 'content-type': 'text/html' } });
    }));
    return calls;
  };

  it('fetches the photo set only when Facebook cut the album short', async () => {
    let calls = stub(page([1, 2, 3, 4, 5], 8), setPage([1, 2, 3, 4, 5, 6, 7, 8]));
    expect((await resolvePost(url)).imageUrls).toHaveLength(6);
    expect(calls[1]).toBe('https://www.facebook.com/media/set/?set=pcb.123&type=1');

    calls = stub(page([1, 2, 3], 3));
    expect((await resolvePost(url)).imageUrls).toHaveLength(3);
    expect(calls).toHaveLength(1);
  });
  it('keeps what it has when the photo set is refused or is not this album', async () => {
    stub(page([1, 2, 3, 4, 5], 8), '');
    expect((await resolvePost(url)).imageUrls).toHaveLength(5);
    stub(page([1, 2, 3, 4, 5], 8), setPage([40, 41]));
    expect((await resolvePost(url)).imageUrls).toHaveLength(5);
  });
  it('falls back to the single og:image', async () => {
    stub(page([2, 3], 2));
    expect((await resolvePost(url)).imageUrls).toEqual([img(1)]);
  });
});
