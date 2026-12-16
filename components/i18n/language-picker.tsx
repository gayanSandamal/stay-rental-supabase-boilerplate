'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Languages, X } from 'lucide-react';
import { pushEvent } from '@/lib/analytics/gtm';
import { LOCALES, LOCALE_META, suggestLocale, type Locale } from '@/lib/i18n/config';
import { setLocale, useChosenLocale, useLanguageEnabled, useLocale } from '@/lib/i18n/client';
import { translate } from '@/lib/i18n/translate';

/**
 * The one-time "which language?" question, asked on a first visit.
 *
 * DESIGN DECISIONS — each one is the UX choice, not an accident:
 *
 * - A bottom sheet, NOT a blocking modal. The visitor can already read and
 *   scroll the page behind it; nothing is held hostage. A full-screen language
 *   wall on arrival is exactly the "intrusive interstitial" Google demotes on
 *   mobile, and this site lives on search traffic.
 * - Asked in BOTH languages at once. We do not know which one the visitor
 *   reads yet — that is the question.
 * - Each option is written in its own script ("සිංහල", not "Sinhala"), never
 *   a flag: languages are not countries, and a reader scans for their script.
 * - The browser's language PRE-SELECTS (primary styling) but never decides:
 *   most phones in Sri Lanka are set to English by people who would rather
 *   read Sinhala, so switching silently would be wrong for many of them.
 * - One tap chooses AND closes. No separate "Continue" step.
 * - Closing it (✕ or Escape) keeps English and is remembered, so it is asked
 *   once, ever. The switcher in the header/menu/footer is the way back.
 * - Shown after the page has painted, so it never competes with the content
 *   for Largest Contentful Paint, and it slides in (unless reduced motion).
 * - Never shown to automation (e2e, Lighthouse, crawlers) or on staff, auth
 *   and token-link screens, where it would only be in the way.
 */

const SHOW_DELAY_MS = 700;

/** Paths where a language question would only be in the way. */
const EXCLUDED_PREFIXES = ['/back-office', '/oauth', '/auth', '/l/', '/preview', '/mcp'];

function isAutomation(): boolean {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver) return true;
  return /bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(navigator.userAgent);
}

export function LanguagePicker() {
  const enabled = useLanguageEnabled();
  const chosen = useChosenLocale();
  const locale = useLocale();
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const [suggested, setSuggested] = useState<Locale>('en');
  const [announcement, setAnnouncement] = useState('');

  const excluded = EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p));

  // Decide on the client only, after paint: the server cannot know the answer
  // and must keep rendering the same static shell for everyone.
  useEffect(() => {
    if (!enabled || chosen !== null || excluded || isAutomation()) {
      setOpen(false);
      return;
    }
    setSuggested(suggestLocale(navigator.languages ?? [navigator.language]));
    const id = window.setTimeout(() => setOpen(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [enabled, chosen, excluded]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function choose(next: Locale) {
    pushEvent({ event: 'language_select', language: next, source: 'first_visit_picker', suggested });
    setLocale(next);
    setAnnouncement(translate(next, 'language.changed'));
    setOpen(false);
  }

  function dismiss() {
    pushEvent({ event: 'language_select', language: 'en', source: 'picker_dismissed', suggested });
    setLocale('en');
    setOpen(false);
  }

  // The suggested language is listed first, so it is also the first tab stop.
  const ordered = [suggested, ...LOCALES.filter((l) => l !== suggested)];

  return (
    <>
      {/* Announces the switch to screen readers, in the language just chosen. */}
      <div aria-live="polite" className="sr-only" lang={LOCALE_META[locale].htmlLang}>
        {announcement}
      </div>

      {open && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="language-picker-title"
          aria-describedby="language-picker-hint"
          className="fixed inset-x-0 bottom-0 z-[60] p-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:p-0 sm:w-[380px] animate-in slide-in-from-bottom-6 fade-in duration-300 motion-reduce:animate-none"
        >
          <div className="relative rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={dismiss}
              aria-label="Close · වසන්න"
              className="absolute top-2.5 right-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="flex items-start gap-3 pr-10">
              <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                <Languages className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 id="language-picker-title" className="text-base font-bold text-slate-900 leading-snug">
                <span lang="si" className="block">ඔබේ භාෂාව තෝරන්න</span>
                <span className="block text-sm font-semibold text-slate-600">Choose your language</span>
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {ordered.map((l) => {
                const isSuggested = l === suggested;
                return (
                  <button
                    key={l}
                    type="button"
                    lang={LOCALE_META[l].htmlLang}
                    onClick={() => choose(l)}
                    className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl px-3 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700 ${
                      isSuggested
                        ? 'bg-teal-800 text-white hover:bg-teal-900 shadow-md shadow-teal-800/25'
                        : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                    }`}
                  >
                    <span className="text-lg font-bold leading-tight">{LOCALE_META[l].nativeName}</span>
                    <span
                      lang={l === 'en' ? 'si' : 'en'}
                      className={`mt-0.5 text-xs ${isSuggested ? 'text-teal-100' : 'text-slate-500'}`}
                    >
                      {l === 'en' ? 'ඉංග්‍රීසි' : 'Sinhala'}
                    </span>
                  </button>
                );
              })}
            </div>

            <p id="language-picker-hint" className="mt-3 text-xs text-slate-500 leading-relaxed">
              <span lang="si">පසුව මෙනුවෙන් වෙනස් කළ හැක.</span>{' '}
              <span>You can change this later from the menu.</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
