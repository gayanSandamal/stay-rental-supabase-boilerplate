/**
 * How a listing's rent reads. Pure, so server and client share it.
 *
 * `rentPerMonth` is NULL when the advert states no price (0069). Number(null)
 * is 0, so never format it directly: that prints "LKR 0", which reads as free.
 */
import { msg } from '@/lib/i18n/msg';

export const NO_RENT_LABEL = msg('Price on request');
export const NEGOTIABLE_LABEL = msg('Negotiable');

export interface RentFields {
  rentPerMonth?: string | number | null;
  priceNegotiable?: boolean | null;
}

/** A usable monthly rent, or null. Zero and junk are not prices. */
export function parseRent(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(String(value).replace(/[,\s]/g, ''));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** "LKR 85,000/mo", "LKR 85,000/mo (negotiable)", "Price negotiable", "Price on request". */
export function rentLabel(listing: RentFields, per = '/mo'): string {
  const rent = parseRent(listing.rentPerMonth);
  if (rent === null) return listing.priceNegotiable ? msg('Price negotiable') : NO_RENT_LABEL;
  return `LKR ${rent.toLocaleString('en-US')}${per}${listing.priceNegotiable ? ' (negotiable)' : ''}`;
}
