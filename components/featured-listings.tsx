import { getActiveListings, getUser } from '@/lib/db/queries';
import { trackImpressions } from '@/lib/analytics/impressions';
import { isUserPremium, newListingHideHours } from '@/lib/subscription';
import { ListingCard } from './listing-card';
import { resolveViewTotals } from '@/lib/listings/view-totals';
import { ScrollReveal } from './scroll-reveal';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

import { Tr } from '@/lib/i18n/client';
export async function FeaturedListings() {
  const user = await getUser();
  const isPremium = isUserPremium(user);
  const allListings = await getActiveListings({
    limit: 1000,
    excludeExclusive: !isPremium,
    sortExclusiveFirst: isPremium,
    hideNewListingsHours: newListingHideHours(user),
  });

  // Ranking already: Featured > Boost > Plan > Urgent > verified > newest. Take top 6.
  const display = allListings.slice(0, 6);
  if (display.length === 0) return null;

  // The six on screen, not the thousand fetched — same reasoning as the
  // impression count below, and two set-based queries rather than six lookups.
  const viewTotals = await resolveViewTotals(display.map((l) => l.id));

  // The SIX that are rendered, not the thousand that were fetched. This strip
  // is where a Featured purchase earns its money, so counting the whole query
  // here would inflate exactly the number a landlord is being sold on.
  trackImpressions(display.map((l) => l.id));

  const isFeatured = (l: { featuredUntil?: string | Date | null }) =>
    l.featuredUntil && new Date(l.featuredUntil) > new Date();
  const hasFeatured = display.some(isFeatured);
  const isVerified = display.some((l) => l.verified || l.visited);

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-block px-3 py-1 text-xs font-semibold tracking-widest text-teal-800 bg-teal-50 border border-teal-200 rounded-full uppercase mb-3">
                <Tr>{hasFeatured ? 'Featured' : isVerified ? 'Hand-picked' : 'Latest'}</Tr>
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight">
                <Tr>{hasFeatured ? 'Featured Properties' : isVerified ? 'Verified Properties' : 'Browse Properties'}</Tr>
              </h2>
              <p className="text-slate-500 mt-1.5">
                <Tr>
                  {hasFeatured
                    ? 'Top placement for maximum visibility'
                    : isVerified
                    ? 'Checked by our team before going live'
                    : 'Explore available rentals across Sri Lanka'}
                </Tr>
              </p>
            </div>
            <Link
              href="/listings"
              className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-800 hover:text-white hover:border-teal-800 transition-all duration-200"
            >
              <Tr>View All Listings</Tr>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>

        <ScrollReveal stagger className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {display.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={{ ...listing, viewTotal: viewTotals.get(listing.id) }}
            />
          ))}
        </ScrollReveal>
      </div>
    </section>
  );
}
