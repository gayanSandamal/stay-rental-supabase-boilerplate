/**
 * One slot of the area roundup, public:
 *
 *   <slot>.jpg     the collage (slide 1), homes numbered 1–4
 *   <slot>-<n>.jpg home n on its own slide (slides 2–5); n = 5 is the
 *                  closing slide (see more, email alerts, list free)
 *   <slot>.json    the slide URLs and every caption — what the TikTok laptop
 *                  task reads so it posts exactly what Facebook/Instagram get
 *
 * Meta fetches images by URL when we publish, so this is deliberately
 * unauthenticated — same reasoning as ../../img. It serves only a slot that
 * exists in `social_area_posts`, and only while every listing in it is still
 * active, so it can never be used to draw arbitrary listings. Everything in it
 * is already public on the listing pages; captions carry no landlord numbers.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isSlotKey, AREAS } from '@/lib/social/area-posts/areas';
import { facebookCaption, instagramCaption, tiktokCaption, tiktokTitle } from '@/lib/social/area-posts/caption';
import { cardsForIds, findSlot, parseIds, parsePicks } from '@/lib/social/area-posts/data';
import { renderCta, renderRoundup, renderSlide, RoundupPhotoError } from '@/lib/social/area-posts/render';
import { bigLine, headlineFor } from '@/lib/social/area-posts/headline';
import { ImageToolchainUnavailableError } from '@/lib/images/process';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 });

const NAME_RE = /^(\d{4}-\d{2}-\d{2}-(?:am|pm))(?:-(\d))?\.(jpe?g|json)$/i;

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const raw = (await params).slot;
  // A bare slot key (no extension) is the collage, as it always was.
  const m = NAME_RE.exec(isSlotKey(raw) ? `${raw}.jpg` : raw);
  if (!m || !isSlotKey(m[1])) return notFound();
  const [, slotKey, nRaw, ext] = m;
  const n = nRaw ? Number(nRaw) : 0;

  const row = await findSlot(slotKey);
  const area = row && AREAS.find((a) => a.slug === row.areaSlug);
  if (!row || !area) return notFound();

  const cards = await cardsForIds(parseIds(row.listingIds), parsePicks(row.photoPicks));
  if (!cards) return notFound();
  if (n > cards.length + 1 || (n > 0 && ext.toLowerCase() === 'json')) return notFound();

  if (ext.toLowerCase() === 'json') {
    const { captionInputFor, roundupImageUrls } = await import('@/lib/social/area-posts/run');
    const input = await captionInputFor(slotKey, area, cards);
    return NextResponse.json(
      {
        slotKey,
        status: row.status,
        area: { slug: area.slug, name: area.name, si: area.si },
        headline: (() => {
          const h = headlineFor(slotKey, area, cards);
          return { big: bigLine(h), en: h.en, si: h.si };
        })(),
        listings: cards.map((c, i) => ({ n: i + 1, id: c.id, code: `EZR${c.id}` })),
        slides: roundupImageUrls(slotKey, cards.length),
        captions: {
          facebook: facebookCaption(input),
          instagram: instagramCaption(input),
          tiktok: tiktokCaption(input),
          tiktokTitle: tiktokTitle(area),
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    let jpeg: Buffer;
    if (n === 0) jpeg = await renderRoundup({ slotKey, area, cards, layout: row.layout });
    else if (n <= cards.length) jpeg = await renderSlide({ card: cards[n - 1], n, total: cards.length });
    else {
      const { captionInputFor } = await import('@/lib/social/area-posts/run');
      const input = await captionInputFor(slotKey, area, cards);
      const seeAllPath = (input.areaUrl ?? `${input.baseUrl.replace(/\/+$/, '')}/listings`).replace(/^https?:\/\/(www\.)?/, '');
      jpeg = await renderCta({ area, areaTotal: input.areaTotal, seeAllPath });
    }
    return new NextResponse(new Uint8Array(jpeg), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': String(jpeg.length),
        // A slot's listings never change once claimed (retries reuse them).
        // A day, not a year: a listing taken down should drop out of the CDN.
        'Cache-Control': 'public, max-age=86400',
      },
    });
  } catch (err) {
    if (err instanceof RoundupPhotoError || err instanceof ImageToolchainUnavailableError) {
      console.error('[area-img] transient render failure', raw, err.message);
      return NextResponse.json({ error: 'Image unavailable' }, { status: 503 });
    }
    console.error('[area-img] render failed', raw, err);
    return NextResponse.json({ error: 'Render failed' }, { status: 500 });
  }
}
