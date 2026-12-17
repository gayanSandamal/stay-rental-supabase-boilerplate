/**
 * Captions for the area roundup. Pure.
 *
 * NEVER a landlord's phone number: every line is composed from structured
 * fields (bedrooms, type, city, rent, id), never from listing text. The only
 * number is Easy Rent's own WhatsApp line.
 *
 * Copy rules (marketing/README + CLAUDE.md): no "no commission", "no brokers",
 * "direct from owner", "100% free" or "affordable" — brokers are a revenue
 * line. "Listing your property is free" stays, because it is true on every tier.
 */

import type { RoundupArea } from './areas';
import { formatRent, homeLabel, listingCode, type RoundupCard } from './pick';

export const EASY_RENT_WHATSAPP = '077 071 1939';

const BASE_TAGS = ['EasyRent', 'HouseForRent', 'SriLanka', 'RentInColombo', 'ගෙවල්කුලියට', 'HouseForRentSriLanka'];

function hashtags(area: RoundupArea): string {
  return [...BASE_TAGS, area.tag].map((t) => `#${t}`).join(' ');
}

function header(area: RoundupArea): string {
  return `🏡 Homes for rent in ${area.name}\n${area.si} කුලියට නිවාස`;
}

function line(card: RoundupCard): string {
  return `🔹 ${homeLabel(card)} · ${card.city} · ${formatRent(card.rent)}/month`;
}

/** "21+ homes" only when it says more than the four in the post. */
function moreLine(total: number): string | null {
  return total > 4 ? `${total}+ homes in this area on Easy Rent.` : null;
}

export interface CaptionInput {
  area: RoundupArea;
  cards: RoundupCard[];
  /** Active listings in the area — the "see all N+" figure. */
  areaTotal: number;
  baseUrl: string;
  /** The area page, or null when it is not live (thin areas 404). */
  areaUrl: string | null;
}

/** Facebook: links are clickable, so every listing gets its own. */
export function facebookCaption(input: CaptionInput): string {
  const base = input.baseUrl.replace(/\/+$/, '');
  const parts = [
    header(input.area),
    input.cards.map((c) => `${line(c)}\n👉 ${base}/listings/${c.id}`).join('\n\n'),
  ];
  const seeAll = input.areaUrl ?? `${base}/listings`;
  parts.push(
    input.areaTotal > 4
      ? `See all ${input.areaTotal}+ homes in this area: ${seeAll}`
      : `More homes for rent: ${seeAll}`
  );
  parts.push(`Listing your property on Easy Rent is free. WhatsApp us: ${EASY_RENT_WHATSAPP}`);
  parts.push(hashtags(input.area));
  return parts.join('\n\n');
}

/** Instagram: links don't click in captions, so each line carries its EZR code. */
export function instagramCaption(input: CaptionInput): string {
  const parts = [
    header(input.area),
    input.cards.map((c) => `${line(c)} · ${listingCode(c.id)}`).join('\n'),
    [
      '🔗 Link in bio → easyrent.lk, then search the EZR code for photos, details and contact numbers.',
      moreLine(input.areaTotal),
    ]
      .filter(Boolean)
      .join('\n'),
    `Listing your property on Easy Rent is free. WhatsApp us: ${EASY_RENT_WHATSAPP}`,
    hashtags(input.area),
  ];
  return parts.join('\n\n');
}
