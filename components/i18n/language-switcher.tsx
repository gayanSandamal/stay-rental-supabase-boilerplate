'use client';

import { Languages } from 'lucide-react';
import { pushEvent } from '@/lib/analytics/gtm';
import { LOCALES, LOCALE_META, type Locale } from '@/lib/i18n/config';
import { setLocale, useLanguageEnabled, useLocale } from '@/lib/i18n/client';

/**
 * Each label is written in the language it switches TO: it is read by the
 * person looking for that language, who may not read the current one.
 */
const SWITCH_LABEL: Record<Locale, string> = {
  en: 'Switch to English',
  si: 'සිංහලට මාරු වන්න',
};

function switchTo(next: Locale) {
  pushEvent({ event: 'language_select', language: next, source: 'switcher' });
  setLocale(next);
}

/**
 * The way to change language after the first visit.
 *
 * - `compact` (header): one button that names the OTHER language in its own
 *   script — "සිං" on an English page, "EN" on a Sinhala page. One tap, and the
 *   label is readable by exactly the person looking for it.
 * - `segmented` (mobile menu, footer): both languages side by side with the
 *   current one pressed, so the state is visible as well as changeable.
 *
 * Renders nothing when Sinhala is switched off in Back Office → Settings.
 */
export function LanguageSwitcher({
  variant,
  tone = 'light',
  className = '',
}: {
  variant: 'compact' | 'segmented';
  /** `dark` for transparent-over-hero and the dark footer. */
  tone?: 'light' | 'dark';
  className?: string;
}) {
  const enabled = useLanguageEnabled();
  const locale = useLocale();
  if (!enabled) return null;

  if (variant === 'compact') {
    const other: Locale = locale === 'en' ? 'si' : 'en';
    return (
      <button
        type="button"
        onClick={() => switchTo(other)}
        lang={LOCALE_META[other].htmlLang}
        aria-label={SWITCH_LABEL[other]}
        title={SWITCH_LABEL[other]}
        className={`inline-flex h-11 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
          tone === 'dark' ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100'
        } ${className}`}
      >
        <Languages className="h-4 w-4" aria-hidden="true" />
        <span>{LOCALE_META[other].short}</span>
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Language · භාෂාව"
      className={`inline-flex items-center gap-1 rounded-full p-1 ${
        tone === 'dark' ? 'bg-white/10' : 'bg-slate-100'
      } ${className}`}
    >
      <Languages
        className={`ml-1.5 mr-0.5 h-4 w-4 ${tone === 'dark' ? 'text-slate-300' : 'text-slate-500'}`}
        aria-hidden="true"
      />
      {LOCALES.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            lang={LOCALE_META[l].htmlLang}
            aria-pressed={active}
            onClick={() => !active && switchTo(l)}
            className={`min-h-9 rounded-full px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              active
                ? tone === 'dark'
                  ? 'bg-white text-teal-900'
                  : 'bg-white text-teal-800 shadow-sm'
                : tone === 'dark'
                  ? 'text-slate-200 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {LOCALE_META[l].nativeName}
          </button>
        );
      })}
    </div>
  );
}
