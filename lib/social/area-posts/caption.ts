/**
 * Captions for the area roundup carousel. Pure.
 *
 * The carousel is: slide 1 = the collage, slides 2–5 = homes 1–4, then a
 * closing slide (see more, email alerts, list free). Every home
 * carries the same number on the collage, on its own slide and in the caption,
 * so "3️⃣" in the text is always the tile marked 3 and the fourth slide.
 *
 * Sinhala first, then English (owner's call, 2026-12-17).
 *
 * NEVER a landlord's phone number: every line is composed from structured
 * fields (bedrooms, type, city, rent, id), never from listing text. The only
 * number is Easy Rent's own WhatsApp line.
 *
 * Copy rules (marketing/README + CLAUDE.md): no "no commission", "no brokers",
 * "direct from owner", "100% free" or "affordable" — brokers are a revenue
 * line. "Listing your property is free" stays, because it is true on every tier.
 */

import { broadPropertyType } from '@/lib/listings/property-types';
import { CITIES } from '@/lib/intake/parser/gazetteer';
import type { RoundupArea } from './areas';
import { headlineFor } from './headline';
import { formatRent, homeLabel, listingCode, type RoundupCard } from './pick';

export const EASY_RENT_WHATSAPP = '077 071 1939';

const BASE_TAGS = ['EasyRent', 'HouseForRent', 'SriLanka', 'RentInColombo', 'ගෙවල්කුලියට', 'HouseForRentSriLanka'];
const NUMBERS = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣'];
const SINHALA = /[඀-෿]/;

export function numberEmoji(i: number): string {
  return NUMBERS[i] ?? `${i + 1}.`;
}

function hashtags(area: RoundupArea): string {
  return [...BASE_TAGS, area.tag].map((t) => `#${t}`).join(' ');
}

/** TikTok refuses to publish more than 5 hashtags (TIKTOK_HASHTAG_MAX), so the area leads. */
function tiktokHashtags(area: RoundupArea): string {
  return [area.tag, 'HouseForRent', 'ගෙවල්කුලියට', 'SriLanka', 'EasyRent'].map((t) => `#${t}`).join(' ');
}

/** The town's Sinhala name from the gazetteer, or the English one if it has none. */
export function sinhalaCity(city: string): string {
  if (SINHALA.test(city)) return city;
  const entry = CITIES.find((c) => c.name.toLowerCase() === city.trim().toLowerCase());
  return entry?.aliases?.find((a) => SINHALA.test(a)) ?? city;
}

/** `කාමර 3ක නිවසක්` · `ස්ටුඩියෝ ඇපාර්ට්මන්ට් එකක්`. */
export function sinhalaHomeLabel(card: Pick<RoundupCard, 'bedrooms' | 'propertyType'>): string {
  const apartment = broadPropertyType(card.propertyType) === 'apartment';
  if (card.bedrooms <= 0) return apartment ? 'ස්ටුඩියෝ ඇපාර්ට්මන්ට් එකක්' : 'ස්ටුඩියෝ නිවසක්';
  return apartment ? `කාමර ${card.bedrooms}ක ඇපාර්ට්මන්ට් එකක්` : `කාමර ${card.bedrooms}ක නිවසක්`;
}

function sinhalaRent(card: RoundupCard): string {
  const rent = `මසකට රු. ${Math.round(card.rent).toLocaleString('en-US')}`;
  return card.priceNegotiable ? `${rent} (සාකච්ඡා කළ හැක)` : rent;
}

function englishRent(card: RoundupCard): string {
  const rent = `${formatRent(card.rent)}/month`;
  return card.priceNegotiable ? `${rent} (negotiable)` : rent;
}

function sinhalaLines(cards: RoundupCard[]): string {
  return cards
    .map((c, i) => `${numberEmoji(i)} ${sinhalaHomeLabel(c)} · ${sinhalaCity(c.city)} · ${sinhalaRent(c)} · ${listingCode(c.id)}`)
    .join('\n');
}

function englishLines(cards: RoundupCard[]): string {
  return cards
    .map((c, i) => `${numberEmoji(i)} ${homeLabel(c)} · ${c.city} · ${englishRent(c)} · ${listingCode(c.id)}`)
    .join('\n');
}

const swipeSi = (n: number) =>
  `➡️ ස්වයිප් කරලා ගෙවල් 1–${n} එකින් එක බලන්න. ඡායාරූපයේ ඇති අංකය මෙම ලැයිස්තුවේ අංකයට ගැළපේ. අවසාන ස්ලයිඩයේ තවත් ගෙවල් සොයන හැටි තියෙනවා.`;
const swipeEn = (n: number) =>
  `➡️ Swipe through homes 1–${n}; the number on each picture matches the list. The last slide shows how to find more.`;
// Saved-search alerts are EMAIL only — never promise WhatsApp alerts (CLAUDE.md, renter registration).
const ALERTS_SI = '🔔 easyrent.lk හි ඔබේ ප්‍රදේශයට සෙවුමක් සේව් කරන්න. අලුත් ගෙයක් දැම්මම අපි ඊමේල් එකක් එවනවා.';
const ALERTS_EN = '🔔 Save a search for your area on easyrent.lk and we’ll email you when a new home is listed.';
const FREE_SI = `🏠 ඔබේ ගෙදර කුලියට දෙන්නද? Easy Rent එකේ දැන්වීම් පළ කිරීම නොමිලේ. WhatsApp: ${EASY_RENT_WHATSAPP}`;
const FREE_EN = `🏠 Renting out your place? Listing it on Easy Rent is free. WhatsApp: ${EASY_RENT_WHATSAPP}`;

export interface CaptionInput {
  /** The slot — picks the headline hook. */
  slotKey: string;
  area: RoundupArea;
  cards: RoundupCard[];
  /** Active listings in the area — the "see all N+" figure. */
  areaTotal: number;
  baseUrl: string;
  /** The area page, or null when it is not live (thin areas 404). */
  areaUrl: string | null;
}

function sinhalaBlock(input: CaptionInput, howTo: string): string {
  const h = headlineFor(input.slotKey, input.area, input.cards);
  return [`🏡 ${h.si}`, sinhalaLines(input.cards), `${swipeSi(input.cards.length)}\n${howTo}`].join('\n\n');
}

function englishBlock(input: CaptionInput, howTo: string): string {
  const h = headlineFor(input.slotKey, input.area, input.cards);
  return [`🏡 ${h.en}`, englishLines(input.cards), `${swipeEn(input.cards.length)}\n${howTo}`].join('\n\n');
}

const closing = () => `${ALERTS_SI}\n${ALERTS_EN}\n\n${FREE_SI}\n${FREE_EN}`;

function moreLines(input: CaptionInput): string | null {
  if (input.areaTotal <= input.cards.length) return null;
  return `මෙම ප්‍රදේශයේ ගෙවල් ${input.areaTotal}+ ක් Easy Rent හි ඇත.\n${input.areaTotal}+ homes in this area on Easy Rent.`;
}

/** Facebook: links are clickable, so each home gets one, labelled with its number. */
export function facebookCaption(input: CaptionInput): string {
  const base = input.baseUrl.replace(/\/+$/, '');
  const seeAll = input.areaUrl ?? `${base}/listings`;
  return [
    sinhalaBlock(input, '🔗 අංකයට අදාළ ලින්ක් එක පහතින් 👇'),
    englishBlock(input, '🔗 Each home’s link is below, by number 👇'),
    input.cards.map((c, i) => `${numberEmoji(i)} ${base}/listings/${c.id}`).join('\n'),
    [moreLines(input), `👉 ${seeAll}`].filter(Boolean).join('\n'),
    closing(),
    hashtags(input.area),
  ].join('\n\n');
}

/** Instagram: links don't click in captions, so each line carries its EZR code. */
export function instagramCaption(input: CaptionInput): string {
  return [
    sinhalaBlock(input, '🔗 Bio එකේ ලින්ක් එකෙන් easyrent.lk වෙත ගොස් EZR අංකය සොයන්න.'),
    englishBlock(input, '🔗 Link in bio → easyrent.lk, then search the EZR code for photos, details and contact numbers.'),
    moreLines(input),
    closing(),
    hashtags(input.area),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** TikTok: no link in bio promise, just the search instruction. */
export function tiktokCaption(input: CaptionInput): string {
  return [
    sinhalaBlock(input, '🔗 easyrent.lk වෙත ගොස් EZR අංකය සොයන්න.'),
    englishBlock(input, '🔗 Go to easyrent.lk and search the EZR code for photos, details and contact numbers.'),
    moreLines(input),
    closing(),
    tiktokHashtags(input.area),
  ]
    .filter(Boolean)
    .join('\n\n');
}

/** TikTok's separate title field (90 characters max). */
export function tiktokTitle(area: RoundupArea): string {
  return `🏡 ${area.si} කුලියට ගෙවල් | Homes for rent in ${area.name}`.slice(0, 90);
}
