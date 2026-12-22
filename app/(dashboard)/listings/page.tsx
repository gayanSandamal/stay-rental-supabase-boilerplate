import { SignedUpBanner } from '@/components/signed-up-banner';
import { clampDescription } from '@/lib/seo/snippet';
import { Suspense } from 'react';
import { ListingsResults } from './listings-results';
import { ListingsResultsSkeleton } from './listings-results-skeleton';
import { ActiveFiltersChips } from '@/components/active-filters-chips';
import { ResultsRegion, SearchTransitionProvider } from '@/components/search-transition';
import { ListingsSearchFilter } from '@/components/listings-search-filter';
import type { Metadata } from 'next';
import { listingsIndexability } from '@/lib/seo/indexability';
import { cachedLiveAreaNames } from '@/lib/seo/area-eligibility';
import { PageNav } from '@/components/navigation/page-nav';
import { HOME } from '@/lib/navigation/sections';

import { Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
const PROPERTY_TYPE_LABELS: Record<string, string> = {
  apartment: 'Apartments',
  house: 'Houses',
  room: 'Rooms',
};


export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const city = typeof params.city === 'string' ? params.city : undefined;
  const propertyType = typeof params.propertyType === 'string' ? params.propertyType : undefined;
  const minPrice = params.minPrice ? parseInt(String(params.minPrice)) : undefined;
  const maxPrice = params.maxPrice ? parseInt(String(params.maxPrice)) : undefined;
  const bedrooms = params.bedrooms ? parseInt(String(params.bedrooms)) : undefined;
  const search = typeof params.search === 'string' ? params.search : undefined;

  const parts: string[] = [];
  if (city) parts.push(`in ${city}`);
  if (propertyType && PROPERTY_TYPE_LABELS[propertyType]) parts.push(PROPERTY_TYPE_LABELS[propertyType]);
  if (maxPrice && !minPrice) parts.push(`under LKR ${maxPrice.toLocaleString()}`);
  if (minPrice && !maxPrice) parts.push(`from LKR ${minPrice.toLocaleString()}`);
  if (minPrice && maxPrice) parts.push(`LKR ${minPrice.toLocaleString()} - ${maxPrice.toLocaleString()}`);
  if (bedrooms) parts.push(`${bedrooms} bedroom${bedrooms > 1 ? 's' : ''}`);
  if (search) parts.push(`"${search}"`);

  /*
   * No `| Easy Rent` here. The root layout applies `template: '%s | Easy Rent'`
   * to every non-absolute title, so appending it produced
   * "3 bedrooms | Easy Rent | Easy Rent" on every filtered view.
   */
  const title = parts.length > 0
    ? `Rentals ${parts.join(' ')} in Sri Lanka`
    : 'Houses & Apartments for Rent in Sri Lanka';
  // Same correction as the site-wide description in app/layout.tsx: there is no
  // landlord KYC and no property has ever been visited. What is true is the
  // verified contact number and the pre-publish checks.
  const description = parts.length > 0
    ? clampDescription(`Rentals ${parts.join(' ')} in Sri Lanka with verified contact numbers. Contact the owner or their agent directly — free to browse and free to contact.`)
    : 'Apartments, houses and rooms for rent in Sri Lanka with verified contact numbers. Contact owners and agents directly — free to browse and free to contact.';

  /*
   * The canonical used to be built FROM the query string, which made every
   * filter permutation self-canonical and indexable. `search` is free text, so
   * that was an unbounded set of near-identical thin pages all competing with
   * each other. lib/seo/indexability.ts now owns which shapes may be indexed
   * and where the rest point — see the policy table there.
   */
  /*
   * cachedLiveAreaNames() is SYNCHRONOUS and never queries — see the long note
   * on it. generateMetadata runs concurrently with the page body, which is
   * already querying, and a second concurrent checkout on the `max: 1` pool
   * wedges the request until the 300s function ceiling. That is exactly what
   * an awaited call here did to production on 2026-09-07.
   */
  const { canonical, robots } = listingsIndexability({
    params,
    liveAreaCities: cachedLiveAreaNames(),
  });

  return {
    title,
    description,
    robots,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'Easy Rent',
      locale: 'en_LK',
      // Explicit: declaring openGraph replaces the parent's, which drops the
      // file-convention app/opengraph-image.tsx. See app/(dashboard)/page.tsx.
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Easy Rent' }],
    },
  };
}

export default function ListingsPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  /*
   * NOT `async`, AND NOTHING IS AWAITED HERE — INCLUDING `searchParams`.
   *
   * This is the part that is easy to get wrong. Moving the database work into
   * <ListingsResults/> was necessary but not sufficient: in Next 15
   * `searchParams` is a Promise, and awaiting it is itself a DYNAMIC ACCESS.
   * Under PPR React postpones at the first one, so `await props.searchParams`
   * sitting up here postponed at the page root and the prerendered shell was
   * still 0 bytes — the same empty-shell symptom, from a different cause, with
   * `force-dynamic` already removed.
   *
   * So the promise is passed DOWN unawaited and resolved inside the Suspense
   * children. Everything in this function body is static and prerenderable,
   * which is what lets a click paint instantly instead of waiting on a full
   * server round trip.
   */
  return (
    <main className="min-h-screen bg-[#F7F4ED]">
      <PageNav trail={[HOME]} current={msg('Browse Listings')} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:pt-3">
        <Suspense fallback={null}>
          <SignedUpBannerSlot searchParams={props.searchParams} />
        </Suspense>
        {/* Page header + search/filter row */}
        <div className="mb-3 sm:mb-5">
              {/*
                Keyword-bearing but STATIC. A filter-aware heading would need
                `searchParams`, and awaiting that in the page body postpones PPR
                at the root and empties the prerendered shell — the exact
                regression documented in CLAUDE.md. The <title> is already
                filter-aware because generateMetadata may await; the visible
                heading trades that for a shell that paints instantly.
              */}
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">
                <Tr>Houses &amp; Apartments for Rent in Sri Lanka</Tr>
              </h1>
              <p className="text-sm text-gray-600">
                <Tr>Verified contact numbers, owners and agents.</Tr>{' '}
                <span className="hidden sm:inline">
                  <Tr>Filter by power backup, water source, fibre and deposit months.</Tr>
                </span>
              </p>
        </div>

        {/* One pending state for the search box, the panel, the chips and the
            results. A client wrapper, so everything above stays prerendered. */}
        <SearchTransitionProvider>
        {/* Search + Filters. Pinned under the site header on phones, so refining
            never means scrolling back up past a screen of photos. */}
        <div className="sticky top-16 z-30 -mx-4 px-4 py-2 mb-2 bg-[#F7F4ED] sm:static sm:z-auto sm:mx-0 sm:p-0 sm:mb-6">
          <Suspense fallback={
            <div className="flex gap-3">
              <div className="flex-1 h-11 bg-white rounded-xl animate-pulse" />
              <div className="w-24 h-11 bg-white rounded-xl animate-pulse" />
            </div>
          }>
            <ListingsSearchFilter />
          </Suspense>
        </div>

        {/* Active Filters Chips */}
        <Suspense fallback={null}>
          <ActiveFiltersChips />
        </Suspense>

        {/* Everything that needs the DB or the signed-in user. */}
        <ResultsRegion skeleton={<ListingsResultsSkeleton />}>
          <Suspense fallback={<ListingsResultsSkeleton />}>
            <ListingsResults searchParams={props.searchParams} />
          </Suspense>
        </ResultsRegion>
        </SearchTransitionProvider>
      </div>
    </main>
  );
}

/** Awaits searchParams below a boundary so the page body never has to. */
async function SignedUpBannerSlot({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  return <SignedUpBanner show={params.signed_up === '1'} />;
}
