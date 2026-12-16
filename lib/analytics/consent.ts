/**
 * Analytics cookie consent.
 *
 * WHAT THIS GATES. Google Analytics (inside GTM) is the only thing on the site
 * that sets non-essential cookies. Under Consent Mode v2 the container still
 * loads for everyone, but until the visitor ACCEPTS, `analytics_storage` is
 * `denied`: GA sets no `_ga` cookie and sends only cookieless pings, which
 * Google uses for modelled counts. Accept → `granted` → normal measurement.
 * Advertising signals are denied for everyone, always — we run no ads.
 *
 * WHY A COOKIE, NOT localStorage. The GTM loader is an inline script that must
 * know the answer BEFORE gtm.js is requested, and it reads `document.cookie`
 * synchronously. The server never reads this cookie, so no page turns dynamic
 * because of it (same rule as the language cookie, lib/i18n/config.ts).
 *
 * The choice is remembered for six months and then asked again, so a "no" is
 * not a permanent loss of measurement and a "yes" is not consent forever.
 */

export type ConsentChoice = 'granted' | 'denied';

export const CONSENT_COOKIE = 'er_consent';
export const CONSENT_MAX_AGE = 60 * 60 * 24 * 182;

/** Fired on window to reopen the banner (the footer's "Cookie settings"). */
export const OPEN_CONSENT_EVENT = 'er:open-consent';

export function parseConsentCookie(cookieString: string | null | undefined): ConsentChoice | null {
  const m = (cookieString ?? '').match(new RegExp(`(?:^|;\\s*)${CONSENT_COOKIE}=(granted|denied)(?:;|$)`));
  return m ? (m[1] as ConsentChoice) : null;
}

/**
 * The Consent Mode default, as inline JS for the GTM loader. Undecided and
 * declined are both `denied` — silence is not consent.
 */
export const CONSENT_DEFAULT_SCRIPT =
  `var c=(document.cookie.match(/(?:^|;\\s*)${CONSENT_COOKIE}=(granted|denied)(?:;|$)/)||[])[1];` +
  `gtag('consent','default',{analytics_storage:c==='granted'?'granted':'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});`;

/* ── Client store ──────────────────────────────────────────────────────── */

const listeners = new Set<() => void>();
let current: ConsentChoice | null | undefined;

export function readConsent(): ConsentChoice | null {
  if (current === undefined) {
    current = typeof document === 'undefined' ? null : parseConsentCookie(document.cookie);
  }
  return current;
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type GtagWindow = Window & { dataLayer?: unknown[] };

/** Remember the choice, tell GTM now, and drop GA's cookies on a "no". */
export function setConsent(choice: ConsentChoice): void {
  try {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${CONSENT_COOKIE}=${choice}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;

    // gtag() is only `dataLayer.push(arguments)`; pushing an Arguments-shaped
    // object is what GTM recognises as a consent command.
    const w = window as GtagWindow;
    w.dataLayer = w.dataLayer || [];
    // eslint-disable-next-line prefer-rest-params
    (function gtag(..._args: unknown[]) {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    })('consent', 'update', { analytics_storage: choice });

    if (choice === 'denied') clearAnalyticsCookies();
  } catch {
    // Consent UI must never break the page.
  }
  current = choice;
  for (const l of listeners) l();
}

/**
 * Consent Mode stops NEW GA cookies but leaves existing ones in place, so a
 * visitor who withdraws consent would keep a `_ga` id. Expire them on this
 * host and on the registrable domain GA writes to (`.easyrent.lk`).
 */
function clearAnalyticsCookies(): void {
  const host = location.hostname;
  const parts = host.split('.');
  const domains = [host, parts.length > 1 ? `.${parts.slice(-2).join('.')}` : host];
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=')[0]?.trim();
    if (!name || !/^(_ga|_gid|_gat)/.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; Path=/; Max-Age=0; Domain=${d}`;
    }
    document.cookie = `${name}=; Path=/; Max-Age=0`;
  }
}

export function openConsentSettings(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
}
