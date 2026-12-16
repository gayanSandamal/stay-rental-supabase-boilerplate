/**
 * Website UI language — the one table of which languages exist and how the
 * visitor's choice is remembered.
 *
 * WHY A COOKIE AND NOT A /si/ URL PREFIX. The public pages are prerendered PPR
 * shells (see "Performance" in CLAUDE.md). A locale segment would mean moving
 * every route under `app/[locale]`, re-teaching the 404 middleware and the root
 * `[slug]` catch-all, and doubling the sitemap. Instead the shell stays the
 * English one it has always been, and translated text is rendered by tiny
 * client leaves (`<T>` in components/i18n) that read this cookie. Nothing
 * server-side reads it, so no page becomes dynamic because of language.
 *
 * Search engines therefore keep indexing the English page, which is what they
 * index today. Proper Sinhala SEO (hreflang alternates) is a separate,
 * URL-based piece of work.
 *
 * NOT `users.preferred_language`. That column steers WhatsApp intake replies,
 * whose Sinhala copy is flag-gated as an unreviewed draft. A website toggle
 * must not silently change what language a landlord's WhatsApp replies arrive
 * in, so the two are kept apart on purpose.
 */

export const LOCALES = ['en', 'si'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';

/** First-party, readable by JS (the switch is instant, with no reload). */
export const LOCALE_COOKIE = 'er_lang';
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const LOCALE_META: Record<
  Locale,
  { nativeName: string; englishName: string; short: string; htmlLang: string }
> = {
  en: { nativeName: 'English', englishName: 'English', short: 'EN', htmlLang: 'en' },
  si: { nativeName: 'සිංහල', englishName: 'Sinhala', short: 'සිං', htmlLang: 'si' },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** The locale stored in a `Cookie` header / `document.cookie`, or null if none was chosen. */
export function parseLocaleCookie(cookieString: string | null | undefined): Locale | null {
  if (!cookieString) return null;
  for (const part of cookieString.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== LOCALE_COOKIE) continue;
    const value = decodeURIComponent(part.slice(eq + 1).trim());
    return isLocale(value) ? value : null;
  }
  return null;
}

/**
 * The language to PRE-SELECT in the first-visit picker, from the browser's
 * language list. Only a suggestion: it never switches the site on its own,
 * because most Sri Lankan phones are set to English even for people who would
 * rather read Sinhala — guessing silently would be wrong both ways.
 */
export function suggestLocale(languages: readonly string[] | null | undefined): Locale {
  for (const tag of languages ?? []) {
    const primary = tag.toLowerCase().split(/[-_]/)[0];
    if (isLocale(primary)) return primary;
  }
  return DEFAULT_LOCALE;
}

/**
 * Runs in <head> before first paint: sets <html lang> from the cookie so a
 * screen reader and the browser's text shaping see Sinhala from the start,
 * before React hydrates. Kept dependency-free and tiny on purpose.
 */
export const LOCALE_HEAD_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|;\\s*)${LOCALE_COOKIE}=(${LOCALES.join('|')})(?:;|$)/);if(m){document.documentElement.lang=m[1];}}catch(e){}})();`;
