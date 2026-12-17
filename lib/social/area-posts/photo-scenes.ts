/**
 * Which photo of a listing the roundup shows, and whether a listing has one
 * worth showing at all.
 *
 * Until 2026-12-18 the roundup used each listing's FIRST photo blindly, and a
 * prepared cover came out with two toilets and a bare floor on it. Each
 * candidate photo is now classified once by the moderation vision model (the
 * cheap one) and the verdict cached by URL in `social_photo_scenes`, so a
 * photo is paid for once, ever.
 *
 * Rules: a COVER must be an exterior, a living area, a furnished bedroom, a
 * dining area or a balcony/view. The two extra photos on a home's slide may
 * also be a kitchen. Bathrooms, toilets, empty rooms and unusable shots are
 * never shown. A listing with no cover-worthy photo is skipped.
 *
 * DB access is strictly sequential (max: 1 pool, see commit a3ac4f9); only the
 * model calls run concurrently.
 */

import { inArray } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { socialPhotoScenes } from '@/lib/db/schema';
import { loadSharp } from '@/lib/images/process';
import { chatJson } from '@/lib/moderation/client';
import { isModerationConfigured, MODERATION_IMAGE_MODEL } from '@/lib/moderation/config';

export const SCENES = {
  exterior: 3,
  living_room: 3,
  bedroom_furnished: 2,
  dining: 2,
  balcony_or_view: 2,
  kitchen: 1,
  other: 0,
  bedroom_empty: -1,
  empty_room: -1,
  bathroom: -9,
  unusable: -9,
} as const;
export type Scene = keyof typeof SCENES;

/** Lowest score a cover may have, and lowest an extra photo on a slide may have. */
export const COVER_MIN = 2;
export const EXTRA_MIN = 1;
/** Photos of a listing looked at, in the landlord's order. */
export const PHOTOS_EXAMINED = 8;

export interface ScoredPhoto {
  url: string;
  scene: Scene;
  score: number;
}

const SYSTEM = `You label one photo from a house-rental advert in Sri Lanka.
Answer with JSON only: {"scene": "<label>"}. Labels:
- exterior: the outside of the house or building, garden, gate, driveway
- living_room: a lounge or sitting area (furnished or with clear living space)
- bedroom_furnished: a bedroom with a bed or furniture
- bedroom_empty: an empty bedroom
- dining: a dining area
- balcony_or_view: a balcony, terrace, rooftop or view
- kitchen: a kitchen or pantry
- bathroom: ANY bathroom, toilet, shower, washbasin or wash area — even partly visible
- empty_room: a bare room, empty floor, corridor, staircase, ceiling or wall with nothing to judge the home by
- unusable: blurry, dark, a screenshot, a floor plan, text or a document, a person in focus
- other: anything else
If a toilet, shower or washbasin is visible anywhere, the answer is bathroom.`;

export function sceneOf(raw: unknown): Scene {
  const s = String(raw ?? '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  return (s in SCENES ? s : 'other') as Scene;
}

async function thumbnail(url: string): Promise<Buffer | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return null;
    const sharp = await loadSharp();
    return await sharp(Buffer.from(await res.arrayBuffer()))
      .rotate()
      .resize(512, 512, { fit: 'inside' })
      .jpeg({ quality: 80 })
      .toBuffer();
  } catch {
    return null;
  }
}

/** Ask the model. Null when it can't answer — never cached, so a later run asks again. */
export async function classify(url: string): Promise<Scene | null> {
  const jpeg = await thumbnail(url);
  if (!jpeg) return null;
  const res = await chatJson<{ scene?: string }>({
    model: MODERATION_IMAGE_MODEL,
    system: SYSTEM,
    user: 'Which label fits this photo?',
    images: [{ buffer: jpeg, mimeType: 'image/jpeg' }],
    maxTokens: 30,
  });
  return res.data?.scene ? sceneOf(res.data.scene) : null;
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    })
  );
  return out;
}

/**
 * Scenes for these photos, from the cache or the model. Photos the model could
 * not judge are left out. Null when no classifier is configured at all.
 */
export async function scorePhotos(urls: string[]): Promise<ScoredPhoto[] | null> {
  if (!isModerationConfigured()) return null;
  const list = urls.slice(0, PHOTOS_EXAMINED);
  if (!list.length) return [];
  const cached = await db.select().from(socialPhotoScenes).where(inArray(socialPhotoScenes.url, list));
  const known = new Map(cached.map((r) => [r.url, sceneOf(r.scene)]));

  const missing = list.filter((u) => !known.has(u));
  const fresh = await mapLimit(missing, 4, classify);
  for (let i = 0; i < missing.length; i++) {
    const scene = fresh[i];
    if (!scene) continue;
    known.set(missing[i], scene);
    await db
      .insert(socialPhotoScenes)
      .values({ url: missing[i], scene, score: SCENES[scene], model: MODERATION_IMAGE_MODEL })
      .onConflictDoNothing();
  }
  return list.filter((u) => known.has(u)).map((u) => ({ url: u, scene: known.get(u)!, score: SCENES[known.get(u)!] }));
}

/**
 * Cover first, then up to two extras — or null if nothing is good enough to
 * lead with. Pure. Best score wins; ties keep the landlord's order.
 */
export function choosePhotos(scored: ScoredPhoto[]): string[] | null {
  const ranked = scored.map((p, i) => ({ ...p, i })).sort((a, b) => b.score - a.score || a.i - b.i);
  const cover = ranked.find((p) => p.score >= COVER_MIN);
  if (!cover) return null;
  const extras = ranked.filter((p) => p !== cover && p.score >= EXTRA_MIN).slice(0, 2);
  return [cover.url, ...extras.map((p) => p.url)];
}
