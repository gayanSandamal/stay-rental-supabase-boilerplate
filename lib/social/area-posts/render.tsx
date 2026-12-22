/**
 * The roundup collage: four listings on one 1080×1350 (4:5) JPEG.
 *
 * Drawn with next/og (satori) because it ships its own text renderer — sharp's
 * SVG text depends on system fonts, which a Vercel function does not have.
 * satori cannot decode WebP, and our derived photos are WebP, so every photo is
 * cropped to its tile with sharp first and handed over as a JPEG data URL.
 * The PNG satori produces is re-encoded as JPEG: Instagram accepts nothing else.
 */

import { ImageResponse } from 'next/og';
import { fetchOriginal } from '@/lib/images/store';
import { loadSharp } from '@/lib/images/process';
import { SOCIAL_IMAGE_HEIGHT as H, SOCIAL_IMAGE_WIDTH as W } from '@/lib/social/config';
import type { RoundupArea } from './areas';
import { headlineFor, type Headline } from './headline';
import { formatRent, homeLabel, listingCode, rentRange, type RoundupCard } from './pick';

const TEAL = '#0F5C5A';
const STRONG = '#0A4240';
const GOLD = '#F2B530';
const PAPER = '#F6F3EC';
const INK = '#1F2933';

const PAD = 44;
// The header holds a headline of up to three lines that always names the area.
const GRID_TOP = 352;
export const GRID_W = W - PAD * 2; // 992
export const GRID_H = 858;
const GAP = 16;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  hero: boolean;
}

/** Tile geometry per layout, relative to the grid's top-left. Four boxes each. */
export function layoutBoxes(layout: number): Box[] {
  switch (layout % 3) {
    case 0: {
      // One wide hero, three below.
      const heroH = 520;
      const w = Math.floor((GRID_W - GAP * 2) / 3);
      const h = GRID_H - heroH - GAP;
      return [
        { x: 0, y: 0, w: GRID_W, h: heroH, hero: true },
        ...[0, 1, 2].map((i) => ({ x: i * (w + GAP), y: heroH + GAP, w, h, hero: false })),
      ];
    }
    case 1: {
      // Even 2×2.
      const w = Math.floor((GRID_W - GAP) / 2);
      const h = Math.floor((GRID_H - GAP) / 2);
      return [0, 1, 2, 3].map((i) => ({
        x: (i % 2) * (w + GAP),
        y: Math.floor(i / 2) * (h + GAP),
        w,
        h,
        hero: false,
      }));
    }
    default: {
      // Tall hero on the left, three stacked on the right.
      const heroW = 600;
      const w = GRID_W - heroW - GAP;
      const h = Math.floor((GRID_H - GAP * 2) / 3);
      return [
        { x: 0, y: 0, w: heroW, h: GRID_H, hero: true },
        ...[0, 1, 2].map((i) => ({ x: heroW + GAP, y: i * (h + GAP), w, h, hero: false })),
      ];
    }
  }
}

const THEMES = [
  { bg: TEAL, title: '#FFFFFF', sub: 'rgba(255,255,255,0.82)', footer: 'rgba(255,255,255,0.78)', accent: GOLD },
  // Gold on paper is unreadable, so the light theme takes teal for its accents.
  { bg: PAPER, title: STRONG, sub: INK, footer: INK, accent: TEAL },
  { bg: STRONG, title: '#FFFFFF', sub: 'rgba(255,255,255,0.82)', footer: 'rgba(255,255,255,0.78)', accent: GOLD },
];

// --- fonts -----------------------------------------------------------------

type Font = { name: string; data: ArrayBuffer; weight: 500 | 700; style: 'normal' };
const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

/**
 * A static Manrope instance from Google Fonts (the site's own typeface).
 * Asked with no User-Agent, the CSS API answers with TrueType, which satori
 * reads; browsers get WOFF2, which it cannot. Null on any failure — the image
 * then falls back to next/og's bundled Noto Sans rather than failing the post.
 */
function loadManrope(weight: 500 | 700): Promise<ArrayBuffer | null> {
  const key = String(weight);
  let pending = fontCache.get(key);
  if (!pending) {
    pending = (async () => {
      try {
        const css = await fetch(`https://fonts.googleapis.com/css2?family=Manrope:wght@${weight}`, {
          signal: AbortSignal.timeout(8_000),
        }).then((r) => (r.ok ? r.text() : ''));
        const url = /src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
        if (!url) return null;
        const res = await fetch(url, { signal: AbortSignal.timeout(8_000) });
        return res.ok ? await res.arrayBuffer() : null;
      } catch {
        return null;
      }
    })();
    fontCache.set(key, pending);
    // Don't pin a failure for the life of the instance.
    pending.then((v) => v ?? fontCache.delete(key));
  }
  return pending;
}

async function fonts(): Promise<Font[]> {
  const [regular, bold] = await Promise.all([loadManrope(500), loadManrope(700)]);
  const out: Font[] = [];
  if (regular) out.push({ name: 'Manrope', data: regular, weight: 500, style: 'normal' });
  if (bold) out.push({ name: 'Manrope', data: bold, weight: 700, style: 'normal' });
  return out;
}

// --- photos ----------------------------------------------------------------

export class RoundupPhotoError extends Error {}

/** Crop a listing photo to its tile and return it as a JPEG data URL. */
async function tilePhoto(url: string, w: number, h: number): Promise<string> {
  const original = await fetchOriginal(url);
  if (!original) throw new RoundupPhotoError(`Photo unavailable: ${url.slice(0, 120)}`);
  const sharp = await loadSharp();
  const jpeg = await sharp(original.buffer)
    .rotate()
    // `attention` keeps the busiest region — usually the house, not the sky.
    .resize(w, h, { fit: 'cover', position: 'attention' })
    .jpeg({ quality: 82 })
    .toBuffer();
  return `data:image/jpeg;base64,${jpeg.toString('base64')}`;
}

// --- the headline ----------------------------------------------------------

export interface HeadlineToken {
  w: string;
  /** The area: drawn in the highlight. */
  hi: boolean;
  /** No space before it (punctuation). */
  tight: boolean;
}

/**
 * The big line as unbreakable pieces. The area is ONE piece, so its highlight
 * never splits across lines; "Rs." stays with its figure ("Rs. 60,000/month");
 * punctuation is its own tight piece so a comma sits outside the highlight.
 */
export function headlineTokens(h: Pick<Headline, 'before' | 'area' | 'after'>): HeadlineToken[] {
  const out: HeadlineToken[] = [];
  const plain = (text: string) => {
    const words = text.split(' ').filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      let w = words[i];
      // "from"/"under" + "Rs." + figure travel together: a price is one piece.
      if (/^(from|under)$/i.test(w) && /^rs\.?$/i.test(words[i + 1] ?? '') && words[i + 2]) {
        w = `${w} ${words[i + 1]} ${words[i + 2]}`;
        i += 2;
      } else if (/^rs\.?$/i.test(w) && words[i + 1]) w = `${w} ${words[++i]}`;
      const m = /^([,.;:!?]+)(.*)$/.exec(w);
      if (m) {
        out.push({ w: m[1], hi: false, tight: true });
        if (m[2]) out.push({ w: m[2], hi: false, tight: false });
      } else out.push({ w, hi: false, tight: false });
    }
  };
  plain(h.before);
  out.push({ w: h.area, hi: true, tight: false });
  plain(h.after);
  return out;
}

const HEADLINE_WIDTH = W - PAD * 2;
/** Measured 2026-12-18: Manrope bold headline text runs ~0.465em per character; 0.5 errs wide, which only shrinks the font. */
const CHAR_EM = 0.5;

/** Lines the tokens wrap to at `size`, wrapping the way the flex row does. */
export function headlineLines(tokens: HeadlineToken[], size: number): number {
  const gap = Math.round(size * 0.26);
  const width = (t: HeadlineToken) => t.w.length * size * CHAR_EM + (t.hi ? 24 : 0);
  let lines = 1;
  let x = 0;
  for (const t of tokens) {
    const w = width(t);
    if (x > 0 && !t.tight && x + gap + w > HEADLINE_WIDTH) {
      lines++;
      x = w;
    } else x += (x > 0 && !t.tight ? gap : 0) + w;
  }
  return lines;
}

/**
 * The largest size that keeps the headline to two lines. The area and the
 * price are unbreakable pieces, so a long pair ("…in Nugegoda & Kohuwala from
 * Rs. 150,000/month") cannot be two lines at a readable size; it gets three at
 * 60px rather than two at a size nobody reads on a phone. The header has room
 * for three.
 */
export function headlineSize(tokens: HeadlineToken[]): number {
  for (const size of [80, 72, 66, 60]) if (headlineLines(tokens, size) <= 2) return size;
  for (const size of [60, 56]) if (headlineLines(tokens, size) <= 3) return size;
  return 52;
}

// --- the picture -----------------------------------------------------------

/** The home's number, the same on the collage, its own slide and the caption. */
function NumberBadge({ n, size, left, top }: { n: number; size: number; left: number; top: number }) {
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        borderRadius: size,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        border: `${Math.round(size / 14)}px solid ${GOLD}`,
        color: STRONG,
        fontSize: Math.round(size * 0.56),
        fontWeight: 700,
      }}
    >
      {String(n)}
    </div>
  );
}

function Tile({ box, card, src, n }: { box: Box; card: RoundupCard; src: string; n: number }) {
  const price = box.hero ? 46 : 30;
  const sub = box.hero ? 26 : 20;
  return (
    <div
      style={{
        position: 'absolute',
        left: PAD + box.x,
        top: GRID_TOP + box.y,
        width: box.w,
        height: box.h,
        display: 'flex',
        borderRadius: 22,
        overflow: 'hidden',
        backgroundColor: STRONG,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={src} width={box.w} height={box.h} style={{ position: 'absolute', left: 0, top: 0 }} />
      <div
        style={{
          position: 'absolute',
          left: 0,
          bottom: 0,
          width: box.w,
          height: Math.round(box.h * 0.55),
          display: 'flex',
          backgroundImage: 'linear-gradient(to bottom, rgba(5,31,30,0), rgba(5,31,30,0.88))',
        }}
      />
      <NumberBadge n={n} size={box.hero ? 76 : 58} left={14} top={14} />
      <div
        style={{
          position: 'absolute',
          right: 16,
          top: 16,
          display: 'flex',
          padding: box.hero ? '8px 16px' : '6px 12px',
          borderRadius: 999,
          backgroundColor: GOLD,
          color: STRONG,
          fontSize: box.hero ? 24 : 18,
          fontWeight: 700,
          letterSpacing: 1,
        }}
      >
        {listingCode(card.id)}
      </div>
      <div
        style={{
          position: 'absolute',
          left: box.hero ? 28 : 18,
          right: box.hero ? 28 : 18,
          bottom: box.hero ? 26 : 16,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ display: 'flex', color: '#FFFFFF', fontSize: price, fontWeight: 700, lineHeight: 1.1 }}>
          {`${formatRent(card.rent)}/mo`}
        </div>
        <div style={{ display: 'flex', color: 'rgba(255,255,255,0.9)', fontSize: sub, fontWeight: 500, marginTop: 4 }}>
          {`${homeLabel(card)} · ${card.city}`}
        </div>
      </div>
    </div>
  );
}

export interface RenderInput {
  slotKey: string;
  area: RoundupArea;
  cards: RoundupCard[];
  layout: number;
}

/** The finished collage as JPEG bytes. Throws RoundupPhotoError if a photo is gone. */
export async function renderRoundup({ slotKey, area, cards, layout }: RenderInput): Promise<Buffer> {
  const boxes = layoutBoxes(layout);
  if (cards.length < boxes.length) throw new Error(`Need ${boxes.length} listings, got ${cards.length}`);
  const theme = THEMES[layout % THEMES.length];

  // Sequential on purpose: four originals of up to 8 MB each, decoded at once,
  // is the memory spike a 1 GB function can do without.
  const srcs: string[] = [];
  for (let i = 0; i < boxes.length; i++) srcs.push(await tilePhoto(cards[i].photoUrl, boxes[i].w, boxes[i].h));

  const headline = headlineFor(slotKey, area, cards);
  const words = headlineTokens(headline);
  const bigSize = headlineSize(words);
  const gap = Math.round(bigSize * 0.26);
  // On the light theme a teal word next to dark-teal words is no highlight at
  // all, so the area gets a gold marker there; dark themes colour it gold.
  const marker = theme.bg === PAPER;
  const png = await new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: 'flex',
          position: 'relative',
          backgroundColor: theme.bg,
          fontFamily: 'Manrope',
        }}
      >
        <div style={{ position: 'absolute', left: PAD, top: 40, right: PAD, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', color: theme.accent, fontSize: 22, fontWeight: 700, letterSpacing: 6 }}>
            EASY RENT
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              fontSize: bigSize,
              fontWeight: 700,
              lineHeight: 1.08,
              marginTop: 10,
              letterSpacing: -1,
            }}
          >
            {words.map(({ w, hi }, i) => {
              // Punctuation hugs the word before it, outside any highlight.
              const marginRight = words[i + 1]?.tight ? 0 : gap;
              if (hi && marker) {
                return (
                  <div
                    key={i}
                    style={{ display: 'flex', color: STRONG, backgroundColor: GOLD, padding: '0 12px', marginRight }}
                  >
                    {w}
                  </div>
                );
              }
              return (
                <div key={i} style={{ display: 'flex', color: hi ? theme.accent : theme.title, marginRight }}>
                  {w}
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', color: theme.sub, fontSize: 28, fontWeight: 500, marginTop: 12 }}>
            {`${rentRange(cards)} a month · easyrent.lk`}
          </div>
        </div>

        {boxes.map((box, i) => (
          <Tile key={cards[i].id} box={box} card={cards[i]} src={srcs[i]} n={i + 1} />
        ))}

        <div
          style={{
            position: 'absolute',
            left: PAD,
            right: PAD,
            bottom: 40,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', color: theme.footer, fontSize: 25, fontWeight: 500 }}>
            {`Swipe » homes 1–${cards.length}, then how to get alerts`}
          </div>
          <div style={{ display: 'flex', color: theme.accent, fontSize: 36, fontWeight: 700 }}>easyrent.lk</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts() }
  ).arrayBuffer();

  return toJpeg(png);
}

async function toJpeg(png: ArrayBuffer): Promise<Buffer> {
  const sharp = await loadSharp();
  return sharp(Buffer.from(png)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}

// --- one slide per home ----------------------------------------------------

const SLIDE_MAIN_H = 740;
const STRIP_TOP = 756;
const STRIP_H = 200;
const STRIP_W = Math.floor((W - PAD * 2 - GAP) / 2); // 488

/** Where the detail slide's photos go: one big, and up to two below it. */
export function slidePhotoBoxes(photoCount: number): { x: number; y: number; w: number; h: number }[] {
  if (photoCount < 3) return [{ x: 0, y: 0, w: W, h: SLIDE_MAIN_H + STRIP_H + GAP }];
  return [
    { x: 0, y: 0, w: W, h: SLIDE_MAIN_H },
    { x: PAD, y: STRIP_TOP, w: STRIP_W, h: STRIP_H },
    { x: PAD + STRIP_W + GAP, y: STRIP_TOP, w: STRIP_W, h: STRIP_H },
  ];
}

export interface SlideInput {
  card: RoundupCard;
  /** 1-based: the number this home carries on the collage and in the caption. */
  n: number;
  total: number;
}

/** `3 bedrooms · 2 bathrooms · 1,200 sq ft`, leaving out what we don't know. */
export function factsLine(card: RoundupCard): string {
  const parts = [card.bedrooms > 0 ? `${card.bedrooms} bedroom${card.bedrooms === 1 ? '' : 's'}` : 'Studio'];
  if (card.bathrooms && card.bathrooms > 0) parts.push(`${card.bathrooms} bathroom${card.bathrooms === 1 ? '' : 's'}`);
  if (card.areaSqft && card.areaSqft > 0) parts.push(`${card.areaSqft.toLocaleString('en-US')} sq ft`);
  return parts.join(' · ');
}

/** Home `n` of the roundup on its own 1080×1350 slide, with its price and facts. */
export async function renderSlide({ card, n, total }: SlideInput): Promise<Buffer> {
  const boxes = slidePhotoBoxes(card.photoUrls.length);
  const urls = boxes.length === 1 ? [card.photoUrl] : card.photoUrls.slice(0, 3);
  const srcs: string[] = [];
  for (let i = 0; i < boxes.length; i++) srcs.push(await tilePhoto(urls[i], boxes[i].w, boxes[i].h));

  const infoTop = boxes.length === 1 ? SLIDE_MAIN_H + STRIP_H + GAP + 30 : STRIP_TOP + STRIP_H + 30;
  const png = await new ImageResponse(
    (
      <div style={{ width: W, height: H, display: 'flex', position: 'relative', backgroundColor: STRONG, fontFamily: 'Manrope' }}>
        {boxes.map((b, i) => (
          // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
          <img
            key={i}
            src={srcs[i]}
            width={b.w}
            height={b.h}
            style={{ position: 'absolute', left: b.x, top: b.y, borderRadius: i === 0 ? 0 : 18 }}
          />
        ))}
        <NumberBadge n={n} size={124} left={PAD} top={PAD} />
        <div
          style={{
            position: 'absolute',
            right: PAD,
            top: PAD + 30,
            display: 'flex',
            padding: '10px 20px',
            borderRadius: 999,
            backgroundColor: 'rgba(10,66,64,0.85)',
            color: '#FFFFFF',
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          {`Home ${n} of ${total}`}
        </div>

        <div
          style={{
            position: 'absolute',
            left: PAD,
            right: PAD,
            top: infoTop,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <div style={{ display: 'flex', color: '#FFFFFF', fontSize: 66, fontWeight: 700, lineHeight: 1 }}>
              {formatRent(card.rent)}
            </div>
            <div style={{ display: 'flex', color: 'rgba(255,255,255,0.8)', fontSize: 32, fontWeight: 500, marginLeft: 12, marginTop: 18 }}>
              / month
            </div>
            {card.priceNegotiable ? (
              <div
                style={{
                  display: 'flex',
                  marginLeft: 20,
                  marginTop: 8,
                  padding: '6px 16px',
                  borderRadius: 999,
                  border: `2px solid ${GOLD}`,
                  color: GOLD,
                  fontSize: 24,
                  fontWeight: 700,
                }}
              >
                Negotiable
              </div>
            ) : null}
          </div>
          <div style={{ display: 'flex', color: GOLD, fontSize: 36, fontWeight: 700, marginTop: 18 }}>
            {`${homeLabel(card)} · ${card.city}`}
          </div>
          <div style={{ display: 'flex', color: 'rgba(255,255,255,0.88)', fontSize: 28, fontWeight: 500, marginTop: 10 }}>
            {factsLine(card)}
          </div>
          {card.features.length ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 16 }}>
              {card.features.map((f) => (
                <div
                  key={f}
                  style={{
                    display: 'flex',
                    marginRight: 12,
                    padding: '6px 16px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    color: '#FFFFFF',
                    fontSize: 24,
                    fontWeight: 500,
                  }}
                >
                  {f}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        <div
          style={{
            position: 'absolute',
            left: PAD,
            right: PAD,
            bottom: 36,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', color: 'rgba(255,255,255,0.8)', fontSize: 26, fontWeight: 500 }}>
            {`Search ${listingCode(card.id)} on easyrent.lk`}
          </div>
          <div style={{ display: 'flex', color: GOLD, fontSize: 36, fontWeight: 700 }}>easyrent.lk</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts() }
  ).arrayBuffer();

  return toJpeg(png);
}


// --- the closing slide -----------------------------------------------------

export interface CtaInput {
  area: RoundupArea;
  /** Active homes in the area, for "see all N+". */
  areaTotal: number;
  /** `easyrent.lk/rentals/<page>` when that page is live, else `easyrent.lk/listings`. */
  seeAllPath: string;
}

// The badge is an arrow, not a number: numbers on this carousel mean homes 1–4.
function CtaRow({ title, body, link }: { title: string; body: string; link: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        padding: '34px 30px',
        borderRadius: 28,
        backgroundColor: 'rgba(255,255,255,0.08)',
      }}
    >
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 84,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: GOLD,
          color: STRONG,
          fontSize: 44,
          fontWeight: 700,
          flexShrink: 0,
        }}
      >
        →
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 28, width: W - PAD * 2 - 32 - 60 - 84 - 28 }}>
        <div style={{ display: 'flex', color: '#FFFFFF', fontSize: 46, fontWeight: 700, lineHeight: 1.15 }}>{title}</div>
        <div style={{ display: 'flex', color: 'rgba(255,255,255,0.85)', fontSize: 31, fontWeight: 500, marginTop: 10, lineHeight: 1.3 }}>
          {body}
        </div>
        <div style={{ display: 'flex', color: GOLD, fontSize: 38, fontWeight: 700, marginTop: 14 }}>{link}</div>
      </div>
    </div>
  );
}

/**
 * The last slide: where to go next. NO WhatsApp alerts — saved-search alerts
 * are EMAIL only (a WhatsApp account's address has no MX record, and
 * savedSearches.whatsappAlerts is read by nothing). See CLAUDE.md, renter
 * registration.
 */
export async function renderCta({ area, areaTotal, seeAllPath }: CtaInput): Promise<Buffer> {
  const png = await new ImageResponse(
    (
      <div
        style={{
          width: W,
          height: H,
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: TEAL,
          fontFamily: 'Manrope',
          padding: `${PAD + 30}px ${PAD + 16}px`,
          position: 'relative',
        }}
      >
        <div style={{ display: 'flex', color: GOLD, fontSize: 26, fontWeight: 700, letterSpacing: 6 }}>EASY RENT</div>
        <div style={{ display: 'flex', color: '#FFFFFF', fontSize: 92, fontWeight: 700, lineHeight: 1.05, marginTop: 18, letterSpacing: -2 }}>
          Didn’t find the one?
        </div>
        <div style={{ display: 'flex', color: 'rgba(255,255,255,0.85)', fontSize: 34, fontWeight: 500, marginTop: 18 }}>
          {areaTotal > 4 ? `${areaTotal}+ homes in ${area.name} are waiting.` : `More homes in ${area.name} and nearby.`}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-around', flexGrow: 1, marginBottom: 70 }}>
        <CtaRow title="See every home in the area" body="Photos, rent, details and contact numbers." link={seeAllPath} />
        <CtaRow
          title="Get alerts for new homes"
          body="Save a search for your area and we’ll email you when a match is listed."
          link="easyrent.lk → Save this search"
        />
        <CtaRow
          title="Renting out your place?"
          body="List it on Easy Rent free. Send the details on WhatsApp."
          link="WhatsApp 077 071 1939"
        />
        </div>

        <div
          style={{
            position: 'absolute',
            left: PAD + 16,
            right: PAD + 16,
            bottom: 52,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', color: 'rgba(255,255,255,0.78)', fontSize: 26, fontWeight: 500 }}>
            Follow us for new homes every morning and evening
          </div>
          <div style={{ display: 'flex', color: GOLD, fontSize: 40, fontWeight: 700 }}>easyrent.lk</div>
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts() }
  ).arrayBuffer();
  return toJpeg(png);
}
