import { normalizePhone } from '@/lib/auth/phone-verification';

/**
 * The wa.me chat link for a landlord's contact number, or null when no working
 * link can be built (the caller then offers Call only).
 *
 * wa.me takes the full international number with no `+` and no leading zeros.
 * Contact numbers are free text, so "0771234567" and "0094771234567" have to
 * be converted, not just stripped of punctuation.
 */
export function whatsAppChatLink(phone: string | null | undefined): string | null {
  const e164 = normalizePhone(phone);
  if (e164) return `https://wa.me/${e164.slice(1)}`;

  // A foreign number typed without its "+". Usable as it stands, unless a
  // leading zero says the country code is missing.
  const digits = (phone ?? '').replace(/\D/g, '').replace(/^00/, '');
  return /^[1-9]\d{7,14}$/.test(digits) ? `https://wa.me/${digits}` : null;
}
