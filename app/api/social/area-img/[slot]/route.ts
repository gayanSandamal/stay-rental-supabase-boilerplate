/**
 * The area-roundup collage for one slot, as a public JPEG.
 *
 * Meta fetches the image by URL when we publish, so this is deliberately
 * unauthenticated — same reasoning as ../../img. It renders only a slot that
 * exists in `social_area_posts`, and only while every listing in it is still
 * active, so it can never be used to draw arbitrary listings.
 */

import { NextRequest, NextResponse } from 'next/server';
import { isSlotKey, AREAS } from '@/lib/social/area-posts/areas';
import { cardsForIds, findSlot, parseIds } from '@/lib/social/area-posts/data';
import { renderRoundup, RoundupPhotoError } from '@/lib/social/area-posts/render';
import { ImageToolchainUnavailableError } from '@/lib/images/process';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 });

export async function GET(_request: NextRequest, { params }: { params: Promise<{ slot: string }> }) {
  const slotKey = (await params).slot.replace(/\.jpe?g$/i, '');
  if (!isSlotKey(slotKey)) return notFound();

  const row = await findSlot(slotKey);
  const area = row && AREAS.find((a) => a.slug === row.areaSlug);
  if (!row || !area) return notFound();

  const cards = await cardsForIds(parseIds(row.listingIds));
  if (!cards) return notFound();

  try {
    const jpeg = await renderRoundup({ area, cards, layout: row.layout });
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
      console.error('[area-img] transient render failure', slotKey, err.message);
      return NextResponse.json({ error: 'Image unavailable' }, { status: 503 });
    }
    console.error('[area-img] render failed', slotKey, err);
    return NextResponse.json({ error: 'Render failed' }, { status: 500 });
  }
}
