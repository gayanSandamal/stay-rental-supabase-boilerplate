'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ListingCard } from './listing-card';
import type { Listing as ListingRow } from '@/lib/db/schema';

// Search results never carry `photosManifest` (see getActiveListings).
type Listing = Omit<ListingRow, 'photosManifest'>;
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Grid, List, Map, Loader2, ArrowRight } from 'lucide-react';
import { SaveSearchButton } from '@/components/save-search-button';
import { SortMenu } from '@/components/sort-menu';
import { useSearchTransition } from '@/components/search-transition';
import { useFeatureFlag } from '@/lib/hooks/use-feature-flags';
import { WhatsAppConciergeButton } from '@/components/whatsapp-concierge-button';

import { Tr, useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
type ViewMode = 'grid' | 'list' | 'map';

const VIEW_MODES = [
  { mode: 'grid', label: msg('Photo cards'), icon: Grid },
  { mode: 'list', label: msg('Compact list'), icon: List },
  { mode: 'map', label: msg('Map (coming soon)'), icon: Map },
] as const;

interface EnhancedListingsGridProps {
  initialListings: Listing[];
  showPublisher?: boolean;
}

export function EnhancedListingsGrid({ initialListings, showPublisher = true }: EnhancedListingsGridProps) {
  const searchParams = useSearchParams();
  const tr = useTr();
  const { isPending, navigate } = useSearchTransition();
  const quickListEnabled = useFeatureFlag('enableQuickList');
  const conciergeEnabled = useFeatureFlag('enableWhatsAppConcierge');
  const [listings, setListings] = useState<Listing[]>(initialListings);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const observerTarget = useRef<HTMLDivElement>(null);
  /*
   * New results: reset during render, not in an effect, so the old list is
   * never painted once under the new count. `resultSet` counts them, and keys
   * the list so its cards animate in. It stays 0 for the first load: hiding
   * server-rendered cards to fade them in would only delay the page.
   */
  const [shownFor, setShownFor] = useState(initialListings);
  const [resultSet, setResultSet] = useState(0);
  if (shownFor !== initialListings) {
    setShownFor(initialListings);
    setResultSet((n) => n + 1);
    setListings(initialListings);
    setCurrentPage(1);
    setHasMore(true);
  }
  /** First screenful staggers in; the rest, and later pages, just fade. */
  const enter = (index: number) =>
    resultSet === 0 && index < initialListings.length
      ? {}
      : {
          className:
            'animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300 motion-reduce:animate-none',
          style: { animationDelay: `${index < 8 ? index * 35 : 0}ms` },
        };

  // Fetch more listings
  const loadMoreListings = useCallback(async () => {
    if (isLoadingMore || !hasMore) return;

    setIsLoadingMore(true);
    try {
      const params = new URLSearchParams();
      // URL filters first, pagination second. The other order let a URL that
      // carried its own ?page= overwrite the cursor, so infinite scroll kept
      // refetching the same page.
      searchParams.forEach((value, key) => {
        params.set(key, value);
      });
      params.set('page', String(currentPage + 1));
      params.set('limit', '20');

      const response = await fetch(`/api/listings/paginated?${params.toString()}`);
      const data = await response.json();

      if (data.success) {
        setListings((prev) => [...prev, ...data.listings]);
        setHasMore(data.hasMore);
        setCurrentPage(data.page);
      }
    } catch (error) {
      console.error('Error loading more listings:', error);
    } finally {
      setIsLoadingMore(false);
    }
  }, [currentPage, hasMore, isLoadingMore, searchParams]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          loadMoreListings();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, isLoadingMore, loadMoreListings]);

  /*
   * NO CLIENT-SIDE RE-FILTER. There used to be one here, and it could only ever
   * do harm:
   *
   *  - It cannot add correctness. The server already applied these filters; the
   *    client can only REMOVE rows the server said matched.
   *  - Its semantics differed from the server's, so it removed real matches.
   *    `search` is Postgres full-text with prefix matching server-side and was a
   *    naive `String.includes` here; `city` is an exact `eq` server-side and was
   *    `.toLowerCase()` here.
   *  - It broke counts and pagination. Rows were hidden AFTER the server had
   *    computed `offset` and `hasMore`, so "Showing N" disagreed with the server
   *    and hiding enough of a 20-row page could leave the infinite-scroll
   *    sentinel above the fold forever.
   *
   * It also only implemented 13 of the 33 filters, which is the same drift that
   * `lib/listings/filter-params.ts` now exists to prevent.
   */

  return (
    <div>
      {/* Toolbar — one row at every width */}
      <div className="flex items-center justify-between gap-2 mb-4 sm:mb-6">
        <p className="text-sm text-gray-600 whitespace-nowrap" aria-live="polite">
          {isPending ? (
            <Tr>Searching…</Tr>
          ) : (
          <Tr
            classes={{ b: 'font-semibold text-gray-900' }}
            vars={{ n: `${listings.length}${hasMore && listings.length >= 20 ? '+' : ''}` }}
          >
            {listings.length === 1 ? '<b>{n}</b> listing' : '<b>{n}</b> listings'}
          </Tr>
          )}
        </p>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <SaveSearchButton />
          <SortMenu />
          <div
            role="group"
            aria-label={tr('Listing layout')}
            className="flex shrink-0 items-center border border-gray-300 rounded-lg overflow-hidden bg-white"
          >
            {VIEW_MODES.map(({ mode, label, icon: Icon }) => (
              <Button
                key={mode}
                variant={viewMode === mode ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode(mode)}
                aria-label={tr(label)}
                aria-pressed={viewMode === mode}
                className={`rounded-none border-0 h-10 w-11 sm:h-9 sm:w-9 ${
                  // Not built yet: a dead button is just noise on a phone.
                  mode === 'map' ? 'hidden sm:inline-flex' : ''
                }`}
                disabled={mode === 'map'}
              >
                <Icon className="h-4 w-4" />
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Listings Display */}
      {listings.length > 0 ? (
        <>
          {viewMode === 'grid' && (
            <>
              {/* `grid-cols-1` is load-bearing: without it the phone column is
                  implicit and sizes to the longest unbroken address, pushing
                  every card past the edge of the screen. */}
              <div key={resultSet} className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                {listings.map((listing, i) => {
                  const e = enter(i);
                  return (
                    <div key={listing.id} style={e.style} className={`h-full min-w-0 ${e.className ?? ''}`}>
                      <ListingCard listing={listing} showPublisher={showPublisher} />
                    </div>
                  );
                })}
              </div>
              {/* Infinite scroll trigger */}
              <div ref={observerTarget} className="h-20 flex items-center justify-center">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span><Tr>Loading more listings...</Tr></span>
                  </div>
                )}
                {!hasMore && listings.length > 20 && (
                  <p className="text-gray-500 text-sm"><Tr>No more listings to load</Tr></p>
                )}
              </div>
            </>
          )}
          {viewMode === 'list' && (
            <>
              <div key={resultSet} className="space-y-3 md:space-y-4">
                {listings.map((listing, i) => (
                  <div key={listing.id} {...enter(i)}>
                    <ListingCard listing={listing} viewMode="list" showPublisher={showPublisher} />
                  </div>
                ))}
              </div>
              {/* Infinite scroll trigger */}
              <div ref={observerTarget} className="h-20 flex items-center justify-center">
                {isLoadingMore && (
                  <div className="flex items-center gap-2 text-gray-600">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span><Tr>Loading more listings...</Tr></span>
                  </div>
                )}
                {!hasMore && listings.length > 20 && (
                  <p className="text-gray-500 text-sm"><Tr>No more listings to load</Tr></p>
                )}
              </div>
            </>
          )}
          {viewMode === 'map' && (
            <Card className="p-12 text-center">
              <Map className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-lg font-semibold text-gray-900 mb-2"><Tr>Map View Coming Soon</Tr></p>
              <p className="text-gray-600"><Tr>We're working on an interactive map to help you explore properties by location.</Tr></p>
            </Card>
          )}
        </>
      ) : (
        <Card
          key={resultSet}
          className={`p-6 sm:p-12 text-center ${
            resultSet ? 'animate-in fade-in duration-300 motion-reduce:animate-none' : ''
          }`}
        >
          <div className="max-w-md mx-auto">
            <p className="text-lg font-semibold text-gray-900 mb-2">
              {searchParams.get('search') ? (
                <>
                  <Tr vars={{ q: searchParams.get('search') }}>{'No listings found for “{q}”'}</Tr>{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/listings')}
                    className="font-semibold text-teal-600 hover:text-teal-700 hover:underline focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 rounded"
                  >
                    <Tr>Browse all</Tr>
                  </button>
                </>
              ) : (
                <Tr>No listings found</Tr>
              )}
            </p>
            <p className="text-gray-600 mb-6">
              <Tr>
                {searchParams.get('search')
                  ? 'Try a different search term, or browse all listings.'
                  : 'Try adjusting your filters to find more properties.'}
              </Tr>
            </p>
            <Button
              variant="outline"
              onClick={() => navigate('/listings')}
            >
              <Tr>Clear All Filters</Tr>
            </Button>

            {/* Landlord recruitment — an empty result is a supply opportunity */}
            <div className="mt-8 pt-6 border-t border-slate-200 text-left sm:text-center">
              <p className="text-sm font-semibold text-slate-900 mb-1">
                {searchParams.get('city') ? (
                  <Tr vars={{ city: searchParams.get('city') }}>{'Own a property in {city}?'}</Tr>
                ) : (
                  <Tr>Own a property in Sri Lanka?</Tr>
                )}
              </p>
              <p className="text-sm text-slate-600 mb-4">
                <Tr>Be the first to list it here — free, verified, and tenants contact
                you directly.</Tr>
              </p>
              <div className="flex flex-wrap gap-3 sm:justify-center">
                {quickListEnabled ? (
                  <Link
                    href="/dashboard/listings/new?mode=quick"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
                  >
                    <Tr>List it in 60 seconds</Tr>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <Link
                    href="/list-your-property"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
                  >
                    <Tr>List your property free</Tr>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {conciergeEnabled && (
                  <WhatsAppConciergeButton
                    variant="compact"
                    source="from empty listings results"
                    label={msg('WhatsApp us — we list it for you')}
                  />
                )}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
