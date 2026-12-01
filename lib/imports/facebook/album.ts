/**
 * The post's whole album, out of the same embedded JSON as ./embedded.ts.
 *
 * `og:image` is always exactly one photo. Measured 2026-12-01 on twelve real
 * imports (2 to 16 photos each): the crawler response ALSO carries the story's
 * `all_subattachments`, ~485-510 KB in, with full-size URLs. Facebook puts at
 * most five nodes there and says the true total in `count`; the rest are on the
 * post's public photo-set page (`media/set/?set=pcb.<id>`).
 *
 * THE OG IMAGE IS THE KEY, for embedded.ts's reason: a response also carries
 * other people's posts, and an album counts as this post's only if it contains
 * the photo Facebook served for this very URL. No match means the single
 * og:image stands, exactly as before.
 *
 * Undocumented markup, so every failure returns null and nothing here throws.
 * Every URL returned is https on Facebook's photo CDN.
 */

import { isAllowedImageHost } from './url';

/** What a listing can hold (maxPhotosPerListing); more would only be dropped. */
export const MAX_IMPORT_PHOTOS = 6;

export interface Album {
  urls: string[];
  /** How many photos the post really has. */
  count: number;
  /** `pcb.<postId>`, for the photo-set page. */
  setToken: string | null;
}

/** The photo's own id: the middle number of `<a>_<photo>_<c>_n.jpg`. */
export function photoId(url: string): string | null {
  return /\/\d+_(\d+)_\d+_[a-z]\.(?:jpe?g|png|webp)/i.exec(url)?.[1] ?? null;
}

function cdnUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && isAllowedImageHost(url.hostname) ? value : null;
  } catch {
    return null;
  }
}

/** The JSON object starting at `start`, or null. String-aware brace matching. */
function readObject(text: string, start: number): unknown {
  if (text[start] !== '{') return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) {
      try {
        return JSON.parse(text.slice(start, i + 1));
      } catch {
        return null;
      }
    }
  }
  return null;
}

interface PhotoNode {
  __typename?: string;
  image?: { uri?: string };
  viewer_image?: { uri?: string };
}

/** Largest version of each PHOTO. Videos have no still worth publishing. */
function photoUrls(nodes: Array<PhotoNode | null | undefined>): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const node of nodes) {
    if (!node || (node.__typename && node.__typename !== 'Photo')) continue;
    const url = cdnUrl(node.viewer_image?.uri) ?? cdnUrl(node.image?.uri);
    const key = url && (photoId(url) ?? url);
    if (!url || !key || seen.has(key)) continue;
    seen.add(key);
    urls.push(url);
  }
  return urls;
}

const ALBUM_KEY = '"all_subattachments":';

/** This post's album, or null when the page does not carry one we can prove is its. */
export function embeddedAlbum(html: string, ogImage: string | null): Album | null {
  const own = ogImage ? photoId(ogImage) : null;
  if (!own) return null;

  for (let at = html.indexOf(ALBUM_KEY); at !== -1; at = html.indexOf(ALBUM_KEY, at + 1)) {
    const album = readObject(html, at + ALBUM_KEY.length) as {
      count?: number;
      nodes?: Array<{ media?: PhotoNode } | null>;
    } | null;
    if (!Array.isArray(album?.nodes)) continue;

    const urls = photoUrls(album.nodes.map((n) => n?.media));
    if (!urls.some((u) => photoId(u) === own)) continue;
    // Later copies of the same album are thumbnails without a count.
    const before = html.slice(Math.max(0, at - 400), at);
    const setToken = [...before.matchAll(/"mediaset_token":"(pcb\.\d+)"/g)].pop()?.[1] ?? null;
    return { urls, count: typeof album.count === 'number' ? album.count : urls.length, setToken };
  }
  return null;
}

/** The photo-set page for a post whose album was cut at five. */
export function photoSetUrl(setToken: string): string {
  return `https://www.facebook.com/media/set/?set=${encodeURIComponent(setToken)}&type=1`;
}

/** Photos on a photo-set page, only if it is provably the same album. */
export function photoSetUrls(html: string, known: string[]): string[] {
  const key = '"media":{"edges"';
  const at = html.indexOf(key);
  if (at === -1) return [];
  const media = readObject(html, at + '"media":'.length) as {
    edges?: Array<{ node?: PhotoNode } | null>;
  } | null;
  if (!Array.isArray(media?.edges)) return [];

  const urls = photoUrls(media.edges.map((e) => e?.node));
  const ids = new Set(known.map(photoId));
  return urls.some((u) => ids.has(photoId(u))) ? urls : [];
}

/** `first` in order, then whatever `more` adds, at most MAX_IMPORT_PHOTOS. */
export function mergePhotos(first: string[], more: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const url of [...first, ...more]) {
    const key = photoId(url) ?? url;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(url);
  }
  return merged.slice(0, MAX_IMPORT_PHOTOS);
}
