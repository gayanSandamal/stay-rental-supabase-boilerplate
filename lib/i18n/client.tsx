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
import { parseRich, translate, type MessageKey } from './translate';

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

export function useT() {
  const locale = useLocale();
  return useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(locale, key, vars),
    [locale]
  );
}

/* ── Components ────────────────────────────────────────────────────────── */

/**
 * One translated string, usable from a SERVER component: the server page stays
 * static and only this leaf is client-rendered. `lang` is set on Sinhala text
 * so screen readers switch voice; English text inherits the page's lang.
 */
export function T({ k, vars }: { k: MessageKey; vars?: Record<string, string | number> }) {
  const locale = useLocale();
  const text = translate(locale, k, vars);
  return locale === DEFAULT_LOCALE ? <>{text}</> : <span lang={LOCALE_META[locale].htmlLang}>{text}</span>;
}

/**
 * A translated string whose `<tag>…</tag>` spans get a class from `classes` —
 * the span moves with the language's word order instead of being glued to
 * English sentence fragments. Classes, not render functions, so a SERVER
 * component (the footer) can use it too: props crossing into a client
 * component must be serialisable.
 */
export function RichT({ k, classes }: { k: MessageKey; classes: Record<string, string> }) {
  const locale = useLocale();
  const nodes = parseRich(translate(locale, k)).map((seg, i) =>
    seg.tag ? (
      <span key={i} className={classes[seg.tag]}>
        {seg.text}
      </span>
    ) : (
      <Fragment key={i}>{seg.text}</Fragment>
    )
  );
  return locale === DEFAULT_LOCALE ? <>{nodes}</> : <span lang={LOCALE_META[locale].htmlLang}>{nodes}</span>;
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
