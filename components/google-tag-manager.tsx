'use client';

import Script from 'next/script';
import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  activeFilterNames,
  filterSignature,
  gtmContainerId,
  isUntrackedPath,
  pushEvent,
  sanitizeSearchTerm,
} from '@/lib/analytics/gtm';
import { FILTER_KEYS } from '@/lib/listings/filter-params';
import { CONSENT_DEFAULT_SCRIPT } from '@/lib/analytics/consent';
import { ConsentBanner } from '@/components/consent-banner';

/**
 * Loads the GTM container. Renders nothing when `NEXT_PUBLIC_GTM_ID` is unset
 * or malformed (previews, local dev) and on a fresh load of the back office.
 *
 * Consent Mode v2 defaults are set BEFORE the container loads: analytics
 * storage follows the visitor's answer to <ConsentBanner /> and is DENIED
 * until they accept (GA then sets no cookies and sends cookieless pings —
 * see lib/analytics/consent.ts). Every advertising signal is denied for
 * everyone: we run no ads, and enabling that would be a deliberate change
 * here plus a new question in the banner.
 *
 * Page views: the Google tag sends the first one itself on load; every later
 * one is `spa_page_view` from RouteEvents below (history-based page views are
 * switched off in the GA4 stream — see AnalyticsEvent).
 */
export function GoogleTagManager() {
  const pathname = usePathname();
  const id = gtmContainerId();
  if (!id || isUntrackedPath(pathname)) return null;

  // ONE script, so the consent default is guaranteed to be on the dataLayer
  // before gtm.js is even requested — two afterInteractive scripts are not
  // promised to run in order.
  return (
    <>
    <RouteEvents />
    <ConsentBanner />
    <Script id="gtm-loader" strategy="afterInteractive">
      {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
${CONSENT_DEFAULT_SCRIPT}
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`}
    </Script>
    </>
  );
}

/**
 * Page views, searches and filter use, all derived from the URL — the search
 * bars, the hero search and both filter panels already write their state into
 * the query string, so reading it here covers all five without touching them
 * and cannot drift from them.
 */
function RouteEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastPath = useRef<string | null>(null);
  const lastSearch = useRef<string | null>(null);
  const lastFilters = useRef<string | null>(null);

  useEffect(() => {
    // The first render's page view is sent by the Google tag itself.
    if (lastPath.current !== null && lastPath.current !== pathname) {
      pushEvent({
        event: 'spa_page_view',
        page_location: window.location.href,
        page_path: pathname,
        page_title: document.title,
      });
    }
    lastPath.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());

    // Search counts on first load too: arriving at /listings?search=kandy
    // from the hero or a Google sitelinks box IS a search.
    const term = sanitizeSearchTerm(params.get('search'));
    if (term && term !== lastSearch.current) {
      pushEvent({ event: 'search', search_term: term });
    }
    lastSearch.current = term;

    // Filters count only when they CHANGE: landing on a shared filtered link
    // is not the renter choosing those filters.
    const signature = filterSignature(params, FILTER_KEYS);
    if (lastFilters.current !== null && signature && signature !== lastFilters.current) {
      const names = activeFilterNames(params, FILTER_KEYS);
      pushEvent({ event: 'filter_apply', filters: names.join(','), filter_count: names.length });
    }
    lastFilters.current = signature;
  }, [searchParams]);

  return null;
}
