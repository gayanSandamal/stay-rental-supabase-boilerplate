/**
 * Google Tag Manager — container id + a dataLayer push that can never throw.
 *
 * GTM is the only Google script the page loads. GA4 is configured INSIDE the
 * container (a Google tag + event tags), so adding a pixel or changing what GA
 * records is a container publish, not a deploy.
 *
 * `NEXT_PUBLIC_GTM_ID` is inlined at build time. Set it in Vercel's PRODUCTION
 * scope only: previews and local dev then render no tag at all, so QA clicks
 * never land in the real property.
 */

const GTM_ID_RE = /^GTM-[A-Z0-9]{4,12}$/;

/**
 * The validated container id, or null. The id is interpolated into an inline
 * script, so anything that is not exactly the GTM shape is refused rather than
 * escaped — a typo in an env var must not become script injection.
 */
export function gtmContainerId(raw = process.env.NEXT_PUBLIC_GTM_ID): string | null {
  const id = raw?.trim();
  return id && GTM_ID_RE.test(id) ? id : null;
}

/**
 * Paths where the container is not loaded on a fresh page load. Back-office
 * traffic is ops staff, not users, and would inflate every report.
 */
export function isUntrackedPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === '/back-office' || pathname.startsWith('/back-office/');
}

/**
 * Ops/admin sessions, and any impersonation session, are internal traffic and
 * get no tag at all.
 */
export function isStaffSession(
  user: { role?: string | null; impersonatedBy?: unknown } | null | undefined
): boolean {
  if (!user) return false;
  return user.role === 'ops' || user.role === 'admin' || Boolean(user.impersonatedBy);
}

/**
 * The events the site pushes. GTM triggers match on these names, so this
 * union is the contract with the container — renaming one silently stops a
 * GA4 event tag from firing.
 */
export type AnalyticsEvent =
  | { event: 'contact_click'; channel: 'call' | 'whatsapp'; listing_id: number }
  | { event: 'sign_up' };

type DataLayerWindow = Window & { dataLayer?: unknown[] };

/**
 * Pushes onto `window.dataLayer`. Safe before GTM has loaded (the array is
 * created and GTM replays it), with GTM blocked, and on the server (no-op).
 * Nothing here may throw into a click handler.
 */
export function pushEvent(payload: AnalyticsEvent): void {
  try {
    if (typeof window === 'undefined') return;
    const w = window as DataLayerWindow;
    (w.dataLayer = w.dataLayer || []).push(payload);
  } catch {
    // Analytics is never allowed to break the page.
  }
}
