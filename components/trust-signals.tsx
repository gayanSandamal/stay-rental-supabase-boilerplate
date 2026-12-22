import type React from 'react';
import { ShieldCheck, CheckCircle2, Phone, Building2 } from 'lucide-react';
import { getPublicListingCounts, getUser } from '@/lib/db/queries';
import { isUserPremium, newListingHideHours } from '@/lib/subscription';
import { AnimatedCounter } from './animated-counter';
import { isPlatformFullyFree } from '@/lib/free-copy';
import { Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

/**
 * Every card here must be either a LIVE COUNT or a standing fact about how the
 * product works. Nothing hardcoded that reads as a measurement.
 *
 * Two cards were removed because they described things that do not happen:
 *
 * - "100% / Verified / All landlords verified" was a hardcoded string. No
 *   landlord has ever been KYC-verified — `landlords.kycVerified` is written
 *   only by the seed scripts, and the app has no document, ID or deed upload
 *   path at all. It also rendered "100%" beside three zeros.
 * - "Site Inspected / Visited by our team" counted `listings.visited`, which no
 *   code path ever sets. It advertised a site-inspection service that has never
 *   existed, and would have read 0 forever.
 *
 * "Checked Listings / Reviewed before going live" was a live count of the
 * hand-given Verified badge, so it read "3" beside 238 listings and told
 * renters the other 235 had never been looked at. It is a standing fact now.
 * Don't swap in a count of listings that passed moderation: an automatic
 * screen is not proof that a property or its owner is genuine, and a large
 * number would read as if it were.
 *
 * "Documents confirmed" is gone for the same reason — what actually happens
 * before a listing goes live is automated moderation plus an ops review.
 */
type Stat = {
  icon: typeof ShieldCheck;
  /** A live count read from the database. */
  key?: 'total';
  /** A standing fact — rendered as-is, never animated like a measurement. */
  text?: string;
  label: string;
  sub: string;
  color: string;
  bg: string;
  border: string;
};

const STATS: Stat[] = [
  {
    icon: Building2,
    key: 'total',
    label: msg('Active Listings'),
    sub: msg('Available right now'),
    color: 'text-amber-600',
    bg: 'bg-amber-50',
    border: 'border-amber-100',
  },
  {
    icon: CheckCircle2,
    text: msg('Screened'),
    label: msg('Photos and Details'),
    sub: msg('Checked automatically for problems'),
    color: 'text-teal-700',
    bg: 'bg-teal-50',
    border: 'border-teal-100',
  },
  {
    icon: Phone,
    text: msg('Direct'),
    label: msg('Owner Contact'),
    sub: msg('By phone or WhatsApp'),
    color: 'text-teal-600',
    bg: 'bg-teal-50',
    border: 'border-teal-100',
  },
  {
    icon: ShieldCheck,
    // A standing fact about pricing, not a measurement. Overwritten below when
    // paid visibility is switched on — see PRICED_STAT.
    text: '100%',
    label: msg('Free of Charge'),
    sub: msg('To list and to rent — no fees'),
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    border: 'border-emerald-100',
  },
];

/**
 * What the price card says once `enablePricingSection` is on. Listings stay
 * free and unlimited on every tier, so the card keeps its place — it just stops
 * speaking for the whole platform.
 */
const PRICED_STAT = {
  text: msg('Free'),
  label: msg('To List'),
  sub: msg('No listing fees'),
};

/**
 * `children` render after this component's own queries have resolved — the
 * homepage uses that to sequence PopularAreas behind them (see that file).
 */
export async function TrustSignals({ children }: { children?: React.ReactNode } = {}) {
  const user = await getUser();
  const isPremium = isUserPremium(user);
  const fullyFree = isPlatformFullyFree();
  // One aggregate. This was `getActiveListings({ limit: 1000 })` — a thousand
  // full rows fetched, sorted and shipped just to be counted, on the homepage.
  const counts = await getPublicListingCounts({
    excludeExclusive: !isPremium,
    hideNewListingsHours: newListingHideHours(user),
  });

  return (
    <>
    <section className="bg-white py-14 border-b border-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Was "Trusted by renters across Sri Lanka" — a claim about an
            existing user base the platform does not have yet. */}
        <p className="text-center text-xs font-semibold tracking-widest text-slate-500 uppercase mb-10">
          <Tr>
            {fullyFree
              ? 'Contact owners and agents directly — 100% free of charge'
              : 'Contact owners and agents directly'}
          </Tr>
        </p>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {STATS.map((stat, i) => {
            const Icon = stat.icon;
            const priced = !fullyFree && stat.label === 'Free of Charge';
            const text = priced ? PRICED_STAT.text : stat.text;
            const label = priced ? PRICED_STAT.label : stat.label;
            const sub = priced ? PRICED_STAT.sub : stat.sub;

            return (
              <div
                key={i}
                className={`flex flex-col items-center text-center p-4 sm:p-6 rounded-2xl border ${stat.border} ${stat.bg} card-hover`}
              >
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3 bg-white shadow-sm">
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className={`text-2xl sm:text-3xl font-extrabold ${stat.color} mb-1`}>
                  {text ? (
                    // A standing fact, not a measurement — never animate it
                    // like a counter, which is what made a hardcoded "100%"
                    // read as though something had been counted.
                    <Tr>{text}</Tr>
                  ) : (
                    <AnimatedCounter
                      value={counts[stat.key!]}
                      duration={1600 + i * 200}
                    />
                  )}
                </div>
                <div className="text-sm font-semibold text-slate-800"><Tr>{label}</Tr></div>
                <div className="text-xs text-slate-600 mt-0.5"><Tr>{sub}</Tr></div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
    {children}
    </>
  );
}
