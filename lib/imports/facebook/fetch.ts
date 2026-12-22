/**
 * Getting the content of a Facebook post, with no illusions about how often
 * that will work.
 *
 * WHAT ACTUALLY WORKS, IN ORDER:
 *
 *  1. Graph API, for OUR OWN Page only. Full message text and every attachment.
 *     Reliable, and irrelevant to the main use case.
 *  2. The public HTML Facebook serves to crawlers. `og:description` is cut at
 *     ~200 characters, but the same response embeds the WHOLE post text as JSON
 *     — group posts included — and ./embedded.ts recovers it. When it cannot,
 *     the preview is what comes back and the operator is told to paste.
 *  3. Nothing. Some posts return a login wall. Meta removed the Groups API on
 *     2024-04-22 and gated third-party page reads behind App Review + Business
 *     Verification, so there is no supported path when the public page refuses.
 *
 * Case 3 is a NORMAL OUTCOME, not an error: the caller routes it to the same
 * review screen with a note asking the operator to paste. Anything else would
 * make the common case look like a bug.
 *
 * NO HTML PARSER. Four meta tags do not justify a dependency this repo has
 * never had; a scoped regex over a capped prefix of the document is enough and
 * matches how the rest of the codebase reads provider payloads.
 */

import { GRAPH_API_BASE, socialConfig } from '@/lib/social/config';
import {
  embeddedAlbum,
  MAX_IMPORT_PHOTOS,
  mergePhotos,
  photoSetUrl,
  photoSetUrls,
} from './album';
import { embeddedPostText, isTruncatedPreview } from './embedded';
import { isAllowedFacebookHost, isAllowedImageHost } from './url';

/**
 * Enough for the embedded post body, not just <head>. It sits ~490-510 KB into
 * a live response, so the old 512 KB cap cleared it by luck on a good day.
 */
const MAX_HTML_BYTES = 2 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 10_000;
/** Redirect chains are short and legitimate ones stay on Facebook. */
const MAX_REDIRECTS = 3;

export interface OpenGraphPost {
  title: string | null;
  /** The whole post when the response embedded it, else Facebook's preview. */
  description: string | null;
  /** True when `description` is still the cut-off preview. */
  truncated: boolean;
  imageUrls: string[];
}

export interface GraphPost {
  message: string | null;
  imageUrls: string[];
  authorName: string | null;
}

/**
 * Follow redirects BY HAND, re-vetting every hop.
 *
 * `redirect: 'follow'` would let a facebook.com URL redirect us to an internal
 * address, which is the exact SSRF the allowlist exists to prevent — the guard
 * has to apply to where we END UP, not only to what was pasted.
 */
async function fetchAllowlisted(
  url: string,
  isAllowedHost: (host: string) => boolean = isAllowedFacebookHost
): Promise<Response | null> {
  let current = url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let target: URL;
    try {
      target = new URL(current);
    } catch {
      return null;
    }
    if (target.protocol !== 'https:' && target.protocol !== 'http:') return null;
    if (!isAllowedHost(target.hostname)) return null;

    let res: Response;
    try {
      res = await fetch(target.toString(), {
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          // Facebook serves OG tags to crawlers and a login wall to everyone
          // else. This is the same identification its own scraper sends; we are
          // asking for the public preview, not pretending to be a signed-in user.
          'user-agent': 'facebookexternalhit/1.1 (+https://easyrent.lk)',
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'en',
        },
      });
    } catch {
      return null;
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return null;
      current = new URL(location, target).toString();
      continue;
    }
    return res;
  }
  return null;
}

/** Read at most MAX_HTML_BYTES, so a huge response cannot exhaust memory. */
async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return (await res.text()).slice(0, MAX_HTML_BYTES);

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_HTML_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    total += value.length;
  }
  await reader.cancel().catch(() => {});
  return new TextDecoder().decode(
    Buffer.concat(chunks)
  );
}

/**
 * Every `<meta property="og:x">` value, IN DOCUMENT ORDER.
 *
 * Order matters and is why this scans tags rather than running each attribute-
 * order pattern to exhaustion: doing the latter would return every
 * property-first tag before every content-first one, silently reordering an
 * album. For images that means the cover photo might not come first.
 *
 * Most Facebook posts expose a single og:image. The rest of the album is in the
 * embedded JSON — see ./album.ts.
 */
function metaContentAll(html: string, property: string): string[] {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const values: string[] = [];

  for (const tag of html.match(/<meta[^>]*>/gi) ?? []) {
    // The quote right after the name is what stops og:image matching
    // og:image:width, so it must stay in the test.
    if (!new RegExp(`(?:property|name)=["']${escaped}["']`, 'i').test(tag)) continue;
    /*
     * Back-reference the OPENING quote rather than excluding both quote
     * characters. `content="…"` holding an apostrophe is ordinary English —
     * "the owner's annex" — and `content=["']([^"']*)["']` stops dead at it,
     * amputating the description mid-sentence with no error anywhere. Facebook
     * entity-escapes today, which is the only reason this has not bitten; that
     * is a property of their serialiser, not a guarantee to us.
     *
     * `[\s\S]*?` cannot overrun the tag: `tag` was matched by `<meta[^>]*>` and
     * therefore contains no `>` of its own.
     */
    const content = tag.match(/content=(["'])([\s\S]*?)\1/i);
    const value = content?.[2] ? decodeEntities(content[2]).trim() : '';
    if (value) values.push(value);
  }

  return [...new Set(values)];
}

/**
 * The first `<meta property="og:x">` value, or null.
 *
 * Delegates to `metaContentAll` instead of carrying its own attribute-order
 * patterns. Two copies of this parse drifted once already — the single-value
 * regex was left non-global when the album fix landed — and the quote handling
 * is exactly the kind of detail that gets fixed in one copy and not the other.
 * Document order is preserved there, so "first" means the same thing it did.
 */
function metaContent(html: string, property: string): string | null {
  return metaContentAll(html, property)[0] ?? null;
}

/**
 * Facebook appends its own name to og:title — "… RATMALANA | Facebook". Left in,
 * it becomes part of the listing title an operator then has to delete by hand.
 */
function stripSiteSuffix(title: string | null): string | null {
  if (!title) return null;
  const cleaned = title.replace(/\s*[|\u2013\u2014-]\s*Facebook\s*$/i, '').trim();
  return cleaned || null;
}

/** The handful of entities that actually appear in an og: attribute. */
function decodeEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_m, hex: string, code: string) => {
      const point = parseInt(code, hex ? 16 : 10);
      return Number.isFinite(point) && point > 0 ? String.fromCodePoint(point) : '';
    })
    .replace(/&amp;/g, '&');
}

/**
 * Best-effort public preview. Returns null when Facebook served a login wall
 * (no og:title at all) — an expected outcome, logged but never thrown.
 */
export async function fetchOpenGraph(url: string): Promise<OpenGraphPost | null> {
  const res = await fetchAllowlisted(url);
  if (!res || !res.ok) return null;

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('html')) return null;

  const html = await readCapped(res).catch(() => '');
  if (!html) return null;

  const title = stripSiteSuffix(metaContent(html, 'og:title'));
  const preview = metaContent(html, 'og:description');
  const description = embeddedPostText(html, preview) ?? preview;
  const imageUrls = await albumPhotos(html, metaContentAll(html, 'og:image'));

  // A login wall still renders a generic og:title ("Facebook"), so a title on
  // its own proves nothing. Real content has a description or an image.
  if (!description && !imageUrls.length) return null;

  const truncated = isTruncatedPreview(description) && description === preview;
  if (truncated) {
    // Facebook's markup is undocumented; this is how we find out it moved.
    console.log('[imports] no embedded post body, using the preview', { htmlLength: html.length });
  }

  return { title, description, truncated, imageUrls };
}

/**
 * Every photo on the post, up to MAX_IMPORT_PHOTOS, or just the og:image(s)
 * when the page carries no album we can prove belongs to it. The second request
 * happens only when Facebook cut the album short and there is room for more.
 */
async function albumPhotos(html: string, ogImages: string[]): Promise<string[]> {
  const album = embeddedAlbum(html, ogImages[0] ?? null);
  if (!album) return mergePhotos(ogImages, []);

  let more: string[] = [];
  if (album.setToken && album.urls.length < Math.min(album.count, MAX_IMPORT_PHOTOS)) {
    const res = await fetchAllowlisted(photoSetUrl(album.setToken));
    const page = res?.ok ? await readCapped(res).catch(() => '') : '';
    more = photoSetUrls(page, album.urls);
  }
  return mergePhotos(album.urls, more);
}

/**
 * The complete post — text and every attached photo — for a Page we hold a
 * token for. Returns null for anyone else's page, which is every page that
 * matters here; kept because when it does apply it is strictly better than OG.
 */
export async function fetchOwnPagePost(graphId: string): Promise<GraphPost | null> {
  const token = socialConfig.facebookPageAccessToken;
  if (!token) return null;

  try {
    const res = await fetch(
      `${GRAPH_API_BASE}/${encodeURIComponent(graphId)}` +
        `?fields=message,from{name},attachments{media,subattachments}` +
        `&access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) }
    );
    if (!res.ok) {
      console.log('[imports] graph post fetch failed', res.status, await res.text());
      return null;
    }
    const body = (await res.json()) as GraphPostResponse;

    const imageUrls: string[] = [];
    for (const attachment of body.attachments?.data ?? []) {
      if (attachment.media?.image?.src) imageUrls.push(attachment.media.image.src);
      for (const sub of attachment.subattachments?.data ?? []) {
        if (sub.media?.image?.src) imageUrls.push(sub.media.image.src);
      }
    }

    return {
      message: body.message ?? null,
      imageUrls: mergePhotos(imageUrls, []),
      authorName: body.from?.name ?? null,
    };
  } catch (err) {
    console.log('[imports] graph post fetch error', err);
    return null;
  }
}

interface GraphMedia {
  media?: { image?: { src?: string } };
}
interface GraphPostResponse {
  message?: string;
  from?: { name?: string };
  attachments?: {
    data?: Array<GraphMedia & { subattachments?: { data?: GraphMedia[] } }>;
  };
}

/** Internals exposed for unit tests only. */
export const __test = { metaContentAll, stripSiteSuffix };

/**
 * Download an image an operator pasted a URL for, vetting every redirect hop.
 *
 * NOT `fetchOriginal`. That one is a bare `fetch(url)` with `redirect: 'follow'`,
 * which is fine while its input comes from a document we already allowlisted
 * and unacceptable for a string somebody typed: a single hop is all it takes to
 * turn a facebook.com URL into a request to an internal address from inside our
 * own network. Same rule the post fetcher follows, same reason.
 *
 * Returns null for anything not on Facebook's photo CDN, anything non-image, and
 * anything oversized — a refusal here costs the operator one photo they can
 * still upload by hand.
 */
export async function fetchPastedImage(
  url: string,
  maxBytes: number
): Promise<{ buffer: Buffer; contentType: string } | null> {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  if (!isAllowedImageHost(host)) return null;

  const res = await fetchAllowlisted(url, isAllowedImageHost);
  if (!res || !res.ok) return null;

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().startsWith('image/')) return null;

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > maxBytes) return null;

  return { buffer, contentType };
}
