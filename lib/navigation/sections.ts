/**
 * Site-wide wayfinding rules for the public marketplace.
 *
 * Spec: _bmad-output/planning-artifacts/ux-designs/ux-stay-rental-supabase-2026-12-15/
 * (EXPERIENCE.md › Information Architecture). Every page has exactly ONE parent;
 * the parent drives the breadcrumb, where the back arrow goes "up" to, and which
 * header section is lit.
 *
 * The header used to light an item only on an EXACT url match, so /rentals,
 * /rentals/<area> and /listings/<id> lit nothing and a visitor could not tell
 * where they were (reported 2026-12-15). Sections are a prefix match.
 */

import { msg } from '@/lib/i18n/msg';

export type Crumb = { name: string; href: string };

export const HOME: Crumb = { name: msg('Home'), href: '/' };
export const BROWSE: Crumb = { name: msg('Browse Listings'), href: '/listings' };
export const AREAS: Crumb = { name: msg('Areas'), href: '/rentals' };

/** The public header, in order. `Areas` was added 2026-12-15. */
export const HEADER_ITEMS = [
  { href: '/', label: msg('Home') },
  { href: '/listings', label: msg('Browse Listings') },
  { href: '/rentals', label: msg('Areas') },
  { href: '/list-your-property', label: msg('List Property') },
  { href: '/how-to-use', label: msg('How to Use') },
] as const;

export type HeaderHref = (typeof HEADER_ITEMS)[number]['href'];

function inSection(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * The header item whose section contains `pathname`, or null. At most one item
 * is ever lit, and Home only on `/` itself — every path starts with `/`.
 */
export function headerSection(pathname: string | null | undefined): HeaderHref | null {
  if (!pathname) return null;
  if (pathname === '/') return '/';
  for (const { href } of HEADER_ITEMS) {
    if (href !== '/' && inSection(pathname, href)) return href;
  }
  return null;
}

/**
 * `aria-current` for a header item: "page" on the section's own page, "true"
 * on a page deeper inside it, absent otherwise.
 */
export function headerAriaCurrent(
  pathname: string | null | undefined,
  href: HeaderHref
): 'page' | 'true' | undefined {
  if (headerSection(pathname) !== href) return undefined;
  return pathname === href ? 'page' : 'true';
}

/**
 * Ancestors of a listing page. Through its area page when its town has one
 * (matching what Google is sent), else through Browse Listings. Only the
 * NEAREST area is used: city pages sit directly under Areas, never under their
 * district — three levels is what one phone line holds.
 */
export function listingTrail(nearestArea: Crumb | null): Crumb[] {
  return nearestArea ? [HOME, AREAS, nearestArea] : [HOME, BROWSE];
}
