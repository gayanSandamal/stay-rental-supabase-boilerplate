'use client';

import Link from 'next/link';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { usePathname } from 'next/navigation';
import { Cookie } from 'lucide-react';
import {
  OPEN_CONSENT_EVENT,
  readConsent,
  setConsent,
  subscribeConsent,
  type ConsentChoice,
} from '@/lib/analytics/consent';
import { isAutomation } from '@/components/i18n/language-picker';
import { Tr, useChosenLocale, useLanguageEnabled } from '@/lib/i18n/client';

/**
 * The analytics-cookie question. Rendered by <GoogleTagManager />, so it only
 * exists where the tag does: never for staff, previews or local dev.
 *
 * DESIGN DECISIONS:
 * - A small bottom card, not a wall. The page stays usable behind it.
 * - "Accept" and "Essential only" look the same. A bright yes next to a grey
 *   no is the dark pattern regulators single out, and the consent it collects
 *   is worth less.
 * - Waits for the first-visit language picker, so the two never stack and the
 *   question is asked in the language just chosen.
 * - No ✕: closing without answering would be read as neither, and it would
 *   come back on the next page anyway.
 * - Reopened from the footer's "Cookie settings", so a "yes" can be withdrawn
 *   as easily as it was given.
 */

const SHOW_DELAY_MS = 900;
const EXCLUDED_PREFIXES = ['/back-office', '/oauth', '/auth', '/l/', '/preview', '/mcp'];

const serverNull = () => null;

export function ConsentBanner() {
  const consent = useSyncExternalStore<ConsentChoice | null>(subscribeConsent, readConsent, serverNull);
  const languageEnabled = useLanguageEnabled();
  const chosenLocale = useChosenLocale();
  const pathname = usePathname() ?? '/';
  const [ready, setReady] = useState(false);
  const [reopened, setReopened] = useState(false);

  const excluded = EXCLUDED_PREFIXES.some((p) => pathname.startsWith(p));
  const waitingForLanguage = languageEnabled && chosenLocale === null;

  useEffect(() => {
    if (isAutomation()) return;
    const id = window.setTimeout(() => setReady(true), SHOW_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  const open = reopened || (ready && consent === null && !excluded && !waitingForLanguage);
  if (!open) return null;

  function choose(choice: ConsentChoice) {
    setConsent(choice);
    setReopened(false);
  }

  const button =
    'flex-1 min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700 border';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="consent-title"
      aria-describedby="consent-body"
      className="fixed inset-x-0 bottom-0 z-[55] p-3 sm:inset-x-auto sm:left-5 sm:bottom-5 sm:p-0 sm:w-[400px] animate-in slide-in-from-bottom-6 fade-in duration-300 motion-reduce:animate-none"
    >
      <div className="rounded-2xl bg-white shadow-2xl ring-1 ring-black/10 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
            <Cookie className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="consent-title" className="text-base font-bold text-slate-900 leading-snug">
              <Tr>{'Cookies'}</Tr>
            </h2>
            <p id="consent-body" className="mt-1 text-sm text-slate-600 leading-relaxed">
              <Tr>
                {'We use essential cookies to keep you signed in. With your permission, we also use Google Analytics cookies to see how the site is used, so we can improve it.'}
              </Tr>{' '}
              <Link href="/privacy-policy#cookies" className="font-medium text-teal-700 underline">
                <Tr>{'Cookie details'}</Tr>
              </Link>
            </p>
          </div>
        </div>

        {consent && (
          <p className="mt-3 text-xs text-slate-500">
            <Tr>
              {consent === 'granted'
                ? 'You currently allow analytics cookies.'
                : 'You currently allow essential cookies only.'}
            </Tr>
          </p>
        )}

        <div className="mt-4 flex gap-2.5">
          <button
            type="button"
            onClick={() => choose('denied')}
            className={`${button} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}
          >
            <Tr>{'Essential only'}</Tr>
          </button>
          <button
            type="button"
            onClick={() => choose('granted')}
            className={`${button} border-slate-300 bg-white text-slate-900 hover:bg-slate-50`}
          >
            <Tr>{'Accept analytics'}</Tr>
          </button>
        </div>
      </div>
    </div>
  );
}
