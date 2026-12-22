'use client';

/**
 * Client-side language state.
 *
 * HOW A LOCALISED PAGE STAYS PRERENDERED. The server always renders English —
 * it never reads the language cookie, so no page turns dynamic because of it.
 * `useSyncExternalStore` hydrates with that same English (getServerSnapshot),
 * then immediately re-renders with the stored choice. React treats that as a
 * normal update, not a hydration mismatch, so there is no error and no
 * full-page re-render: only the `<T>` leaves change.
 *
 * Switching language is instant and needs no reload or navigation: the store
 * notifies every subscribed leaf. Another open tab follows within a moment
 * via the `storage` event (cookies emit none).
 */

import { Fragment, useCallback, useSyncExternalStore } from 'react';
import { useFeatureFlag } from '@/lib/hooks/use-feature-flags';
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_META,
  isLocale,
  parseLocaleCookie,
  type Locale,
} from './config';
import { parseRich, translate, type Vars } from './translate';

/* ── Store ─────────────────────────────────────────────────────────────── */

const listeners = new Set<() => void>();
/** undefined = not read yet; null = the visitor has never chosen. */
let chosen: Locale | null | undefined;

function readChosen(): Locale | null {
  if (chosen === undefined) {
    chosen = typeof document === 'undefined' ? null : parseLocaleCookie(document.cookie);
  }
  return chosen;
}

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1 && typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function onStorage(e: StorageEvent) {
  if (e.key !== LOCALE_COOKIE) return;
  chosen = undefined; // the other tab already rewrote the cookie
  const next = readChosen();
  if (next) document.documentElement.lang = LOCALE_META[next].htmlLang;
  emit();
}

/** Remember `locale` for a year and switch every mounted leaf to it now. */
export function setLocale(locale: Locale): void {
  if (!isLocale(locale)) return;
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  try {
    localStorage.setItem(LOCALE_COOKIE, `${locale}:${Date.now()}`);
  } catch {
    // Private mode — cross-tab sync is a nicety, the cookie is what matters.
  }
  chosen = locale;
  document.documentElement.lang = LOCALE_META[locale].htmlLang;
  emit();
}

/* ── Hooks ─────────────────────────────────────────────────────────────── */

const serverNull = () => null;

/**
 * What the visitor explicitly chose, or null if they never have. Null during
 * SSR and hydration too — callers that show UI for "has not chosen" must also
 * wait for mount (see LanguagePicker), never act on the server value.
 */
export function useChosenLocale(): Locale | null {
  return useSyncExternalStore(subscribe, readChosen, serverNull);
}

/** True when Sinhala is offered at all (Back Office → Settings). */
export function useLanguageEnabled(): boolean {
  return useFeatureFlag('enableSinhalaLanguage');
}

/** The language to render in. English when the flag is off or nothing was chosen. */
export function useLocale(): Locale {
  const enabled = useLanguageEnabled();
  const chosenLocale = useChosenLocale();
  return enabled && chosenLocale ? chosenLocale : DEFAULT_LOCALE;
}

/** `tr('English text', vars?)` in the current language — for attributes and computed strings. */
export function useTr() {
  const locale = useLocale();
  return useCallback((en: string, vars?: Vars) => translate(locale, en, vars), [locale]);
}

/* ── Components ────────────────────────────────────────────────────────── */

/**
 * Translated text, usable from a SERVER component: the page stays static and
 * only this leaf is client-rendered.
 *
 *   <Tr>Browse Listings</Tr>
 *   <Tr vars={{ n: count }}>{'{n} rentals'}</Tr>
 *   <Tr classes={{ free: 'text-amber-300' }}>{'Contact owners <free>free of charge</free>.'}</Tr>
 *
 * `classes` styles `<tag>…</tag>` spans, which move with each language's word
 * order. Classes rather than render functions, because props crossing from a
 * server component into this client one must be serialisable.
 *
 * Sinhala output carries `lang="si"` so screen readers switch voice.
 */
export function Tr({
  children,
  vars,
  classes,
  svg,
}: {
  children: string;
  vars?: Vars;
  classes?: Record<string, string>;
  /** Inside an SVG <text>: wrap in <tspan>, since an HTML <span> does not render there. */
  svg?: boolean;
}) {
  const locale = useLocale();
  const text = translate(locale, children, vars);
  if (svg) {
    return locale === DEFAULT_LOCALE ? <>{text}</> : <tspan lang={LOCALE_META[locale].htmlLang}>{text}</tspan>;
  }
  const body = classes
    ? parseRich(text).map((seg, i) =>
        seg.tag ? (
          <span key={i} className={classes[seg.tag]}>
            {seg.text}
          </span>
        ) : (
          <Fragment key={i}>{seg.text}</Fragment>
        )
      )
    : text;
  return locale === DEFAULT_LOCALE ? <>{body}</> : <span lang={LOCALE_META[locale].htmlLang}>{body}</span>;
}

/**
 * Data that already exists in both scripts, e.g. a town and its gazetteer
 * Sinhala name. Falls back to the English form when there is no Sinhala one.
 */
export function Localized({ en, si }: { en: string; si?: string | null }) {
  const locale = useLocale();
  if (locale === 'si' && si) return <span lang="si">{si}</span>;
  return <>{en}</>;
}

// Browsers' si-LK data is inconsistent (some print the traditional
// "උඳුවප්" for December), so the month names everyone reads are spelled out.
const SI_MONTHS = [
  'ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි',
  'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්',
];

function sinhalaDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  const parts: string[] = [];
  if (options.year) parts.push(String(date.getFullYear()));
  if (options.month) parts.push(SI_MONTHS[date.getMonth()]);
  if (options.day) parts.push(String(date.getDate()));
  return parts.join(' ');
}

/**
 * A date in the reader's language: "Dec 15, 2026" or "2026 දෙසැම්බර් 15".
 * The server and first client render use English, like every other leaf, so
 * hydration matches; Sinhala swaps in after.
 */
export function LocalDate({
  value,
  options = { year: 'numeric', month: 'short', day: 'numeric' },
}: {
  value: string | number | Date;
  options?: Intl.DateTimeFormatOptions;
}) {
  const locale = useLocale();
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const text = locale === 'si' ? sinhalaDate(date, options) : date.toLocaleDateString('en-US', options);
  return locale === 'si' ? (
    <span lang="si" suppressHydrationWarning>
      {text}
    </span>
  ) : (
    <span suppressHydrationWarning>{text}</span>
  );
}

/** Renders its children only while the page is read in `locale`. */
export function OnlyIn({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return useLocale() === locale ? <>{children}</> : null;
}
