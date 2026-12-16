/* Dependency-free on purpose: server code (emails, WhatsApp, metadata) marks
 * strings with msg() without pulling the Sinhala dictionary into its bundle. */

/**
 * Marks English text that is translated LATER, somewhere else — an array of
 * labels, a helper that picks one sentence of several — so the coverage test
 * can find it (gettext's `N_()`). Returns its argument unchanged.
 *
 *   const LINKS = [{ href: '/listings', label: msg('Browse Listings') }];
 *   …  <Tr>{link.label}</Tr>
 */
export function msg<T extends string>(english: T): T {
  return english;
}
