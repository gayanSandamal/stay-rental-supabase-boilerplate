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
  | { event: 'sign_up' }
  | { event: 'listing_view'; listing_id: number }
  | { event: 'search'; search_term: string }
  | { event: 'filter_apply'; filters: string; filter_count: number }
  /**
   * A route change. GA4's own history-based page views are switched OFF in
   * the stream, because they also fire on `router.replace` — and the filters
   * rewrite the query string on every tweak, so one renter adjusting a price
   * slider read as a dozen page views. This fires on PATHNAME changes only.
   */
  | { event: 'spa_page_view'; page_location: string; page_path: string; page_title: string }
  /**
   * Wayfinding (2026-12-15). `mode` says whether the back arrow went BACK to
   * the previous Easy Rent page or UP to the parent because there was none —
   * "up, then another listing_view" is the signal that the arrow is rescuing
   * visitors who arrived from a shared link.
   */
  | { event: 'breadcrumb_click'; depth: number; target: string }
  | { event: 'back_bar_click'; mode: 'back' | 'up' }
  | { event: 'header_nav_click'; item: string }
  | { event: 'header_search'; from_page: string }
  /**
   * Website language (2026-12-15). `source` separates the first-visit picker
   * from a later switch; `suggested` is what the browser's language list
   * pre-selected, so "picked something other than the suggestion" is
   * measurable — it says how far navigator.language can be trusted here.
   */
  | {
      event: 'language_select';
      language: 'en' | 'si';
      source: 'first_visit_picker' | 'picker_dismissed' | 'switcher';
      suggested?: 'en' | 'si';
    };

/** Keys that are not "a filter the renter chose". `search` has its own event. */
const NOT_A_FILTER = new Set(['search', 'page', 'sortBy', 'view']);

/**
 * The filter param names actually set, sorted, as one comma list — the value
 * of `filters` on `filter_apply`. Values are deliberately dropped: "which
 * filters do renters use" is the question, and a free-text city or a price is
 * a high-cardinality dimension GA would bucket into (other) anyway.
 */
export function activeFilterNames(
  params: URLSearchParams,
  filterKeys: readonly string[]
): string[] {
  return filterKeys
    .filter((k) => !NOT_A_FILTER.has(k))
    .filter((k) => {
      const v = params.get(k);
      return v !== null && v !== '' && v !== 'false';
    })
    .sort();
}

/** key=value pairs of the active filters, so a changed VALUE is a new apply. */
export function filterSignature(params: URLSearchParams, filterKeys: readonly string[]): string {
  return activeFilterNames(params, filterKeys)
    .map((k) => `${k}=${params.get(k)}`)
    .join('&');
}

/**
 * A search term safe to send to Google. GA's terms forbid personal data, and
 * the search box is free text — someone WILL paste a phone number into it.
 * Any run of 7+ digits (spaces, dashes and dots allowed between them) is
 * replaced, and the term is trimmed to GA's 100-character parameter limit.
 * Returns null for an empty term.
 */
export function sanitizeSearchTerm(raw: string | null | undefined): string | null {
  const term = (raw ?? '').trim().replace(/\s+/g, ' ');
  if (!term) return null;
  const redacted = term.replace(/\+?\d(?:[\s.\-]?\d){6,}/g, '[number]');
  return redacted.slice(0, 100).toLowerCase();
}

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
