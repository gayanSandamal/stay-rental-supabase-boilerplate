import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Bed, Bath, Zap, Droplet, Wifi, ShieldCheck, Eye, ArrowRight, Star, Clock, Building2, CalendarClock } from 'lucide-react';
import { PublisherInfo } from './publisher-info';
import { NEGOTIABLE_LABEL, parseRent, rentLabel } from '@/lib/listings/rent';
import { splitLocation, utilityLabel } from '@/lib/listings/display';
import { TEMPORARY_RENTAL_HELP_TEXT } from '@/lib/forms/listing-form-config';
import {
  LISTING_PLACEHOLDER_ALT,
  LISTING_PLACEHOLDER_IMAGE,
} from '@/lib/listings/placeholder';
import {
  VerificationBadges,
  VERIFIED_LISTING_LABEL,
} from './verification-badges';

import { Tr } from '@/lib/i18n/client';
interface ListingCardProps {
  listing: any;
  viewMode?: 'grid' | 'list';
  showPublisher?: boolean;
}

function isActiveUntil(until: string | Date | null): boolean {
  if (!until) return false;
  return new Date(until) > new Date();
}

function isAgencyLandlord(listing: { landlordPlanTier?: string | null; landlordPlanExpiresAt?: string | Date | null }): boolean {
  if (listing.landlordPlanTier !== 'agency') return false;
  const expiresAt = listing.landlordPlanExpiresAt;
  if (!expiresAt) return true;
  return new Date(expiresAt) > new Date();
}

function getListingImage(listing: any): string | null {
  if (!listing.photos) return null;
  try {
    const photos = typeof listing.photos === 'string' ? JSON.parse(listing.photos) : listing.photos;
    if (Array.isArray(photos) && photos.length > 0 && photos[0]) return photos[0];
  } catch {
    // invalid json
  }
  return null;
}

/**
 * Total views for this listing — website page views plus the views the social
 * platforms report for its posts.
 *
 * Rendered only when the server handed us a number. `viewTotal` is attached by
 * `resolveViewTotals`, which returns nothing at all when
 * `showPublicViewCounts` is off — so the flag decision lives on the server and
 * this card stays a dumb renderer. A card that was never given a count simply
 * has no line, which is also the honest state for a listing nobody has opened:
 * we show "0 views" only when the count really is zero, never as a stand-in for
 * "not loaded on this surface".
 *
 * The figure is a floor — see lib/listings/view-totals.ts. Deduplicated per
 * viewer per day, so a landlord reloading their own card does not move it.
 */
function ViewCount({ total }: { total: unknown }) {
  if (typeof total !== 'number' || !Number.isFinite(total)) return null;
  return (
    <span
      className="flex items-center gap-1"
      title="Views on Easy Rent plus our Facebook, Instagram and TikTok posts"
    >
      <Eye className="h-3.5 w-3.5 text-slate-400" />{' '}
      <Tr vars={{ n: total.toLocaleString('en-US') }}>{total === 1 ? '{n} view' : '{n} views'}</Tr>
    </span>
  );
}

/** Every badge over the photo, in one place so no layout can drop a paid one. */
function ImageBadges({ listing }: { listing: any }) {
  const badge =
    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-white text-[10px] font-bold shadow';
  return (
    <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 flex flex-wrap gap-1">
      <VerificationBadges kycVerified={listing.kycVerified} variant="overlay" />
      {isAgencyLandlord(listing) && (
        <span className={`${badge} bg-indigo-600`}>
          <Building2 className="h-2.5 w-2.5" /> <Tr>Agency</Tr>
        </span>
      )}
      {isActiveUntil(listing.featuredUntil) && (
        <span className={`${badge} bg-amber-500`}>
          <Star className="h-2.5 w-2.5" /> <Tr>Featured</Tr>
        </span>
      )}
      {isActiveUntil(listing.boostedUntil) && (
        <span className={`${badge} bg-amber-600`}>
          <Zap className="h-2.5 w-2.5" /> <Tr>Boosted</Tr>
        </span>
      )}
      {isActiveUntil(listing.urgentUntil) && (
        <span className={`${badge} bg-rose-500`}>
          <Clock className="h-2.5 w-2.5" /> <Tr>Urgent</Tr>
        </span>
      )}
      {listing.verified && (
        <span className={`${badge} bg-emerald-600`}>
          <ShieldCheck className="h-2.5 w-2.5" /> <Tr>{VERIFIED_LISTING_LABEL}</Tr>
        </span>
      )}
      {listing.visited && (
        <span className={`${badge} bg-teal-700`}>
          <Eye className="h-2.5 w-2.5" /> <Tr>Visited</Tr>
        </span>
      )}
    </div>
  );
}

/** Street truncates; the town never does — it is what a renter scans for. */
function LocationLine({ listing, className = '' }: { listing: any; className?: string }) {
  const { street, town } = splitLocation(listing.address, listing.city);
  return (
    <div className={`flex items-center text-slate-500 gap-1 min-w-0 ${className}`}>
      <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
      <span className="flex min-w-0">
        {street && <span className="truncate">{town ? `${street},` : street}</span>}
        {town && (
          <span className={`flex-shrink-0 max-w-full truncate ${street ? 'ml-1' : ''}`}>{town}</span>
        )}
      </span>
    </div>
  );
}

/** `!!` is load-bearing: JSX renders the NUMBER 0, so a bare `{x && …}` prints "0". */
function Facts({ listing, className = '' }: { listing: any; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-1 text-slate-700 ${className}`}>
      {!!listing.bedrooms && (
        <span className="flex items-center gap-1"><Bed className="h-3.5 w-3.5 text-slate-400" /> <Tr vars={{ n: listing.bedrooms }}>{'{n} bed'}</Tr></span>
      )}
      {!!listing.bathrooms && (
        <span className="flex items-center gap-1"><Bath className="h-3.5 w-3.5 text-slate-400" /> <Tr vars={{ n: listing.bathrooms }}>{'{n} bath'}</Tr></span>
      )}
      <ViewCount total={listing.viewTotal} />
    </div>
  );
}

function FeatureTags({ listing, className = '' }: { listing: any; className?: string }) {
  const power = utilityLabel(listing.powerBackup);
  const water = utilityLabel(listing.waterSource);
  if (!power && !water && !listing.hasFiber && !listing.isTemporary) return null;
  const tag = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-medium border';
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {power && (
        <span className={`${tag} bg-amber-50 text-amber-700 border-amber-200`}>
          <Zap className="h-3 w-3" /> <Tr>{power}</Tr>
        </span>
      )}
      {listing.hasFiber && (
        <span className={`${tag} bg-teal-50 text-teal-800 border-teal-200`}>
          <Wifi className="h-3 w-3" /> <Tr>Fiber</Tr>
        </span>
      )}
      {water && (
        <span className={`${tag} bg-sky-50 text-sky-700 border-sky-200`}>
          <Droplet className="h-3 w-3" /> <Tr>{water}</Tr>
        </span>
      )}
      {listing.isTemporary && (
        <span title={TEMPORARY_RENTAL_HELP_TEXT} className={`${tag} bg-violet-50 text-violet-700 border-violet-200`}>
          <CalendarClock className="h-3 w-3" /> <Tr>Temporary</Tr>
        </span>
      )}
    </div>
  );
}

function Publisher({ listing, className = '' }: { listing: any; className?: string }) {
  return (
    <div className={`border-t border-slate-100 pt-3 ${className}`}>
      <PublisherInfo
        publisherName={listing.publisherName}
        publisherType={listing.publisherType || 'individual'}
        teamMemberName={listing.teamMemberName}
        sourceContactName={listing.sourceContactName}
        createdAt={listing.createdAt}
        size="sm"
        showDate
        landlordPlanTier={listing.landlordPlanTier}
        landlordPlanExpiresAt={listing.landlordPlanExpiresAt}
        kycVerified={listing.kycVerified}
        whatsappVerified={listing.whatsappVerified}
      />
    </div>
  );
}

function Rent({ listing, className = '' }: { listing: any; className?: string }) {
  const rent = parseRent(listing.rentPerMonth);
  return (
    <div className={`font-extrabold text-slate-900 ${className}`}>
      {rent === null ? (
        <Tr>{rentLabel(listing)}</Tr>
      ) : (
        <>
          LKR {rent.toLocaleString('en-US')}
          <span className="text-xs font-normal text-slate-500 ml-1"><Tr>/mo</Tr></span>
          {listing.priceNegotiable && (
            <span className="ml-1.5 text-xs font-medium text-teal-700"><Tr>{NEGOTIABLE_LABEL}</Tr></span>
          )}
        </>
      )}
    </div>
  );
}

function UpfrontCost({ listing }: { listing: any }) {
  if (listing.keyMoney) {
    return (
      <div className="text-xs text-slate-500">
        <Tr vars={{ amount: Number(listing.keyMoney).toLocaleString('en-US') }}>{'Key money: LKR {amount}'}</Tr>
      </div>
    );
  }
  if (listing.depositMonths) {
    return <div className="text-xs text-slate-500"><Tr vars={{ n: listing.depositMonths }}>{'Deposit: {n} mo'}</Tr></div>;
  }
  return null;
}

/**
 * Two layouts, each with a phone arrangement.
 *
 * On a phone the photo card leads with the rent (the first thing a renter
 * filters on) instead of making them scroll past the publisher block to reach
 * it. `list` is a compact thumbnail row there, about a third of the height, so
 * the view toggle is a real choice rather than two nearly identical stacks.
 */
export function ListingCard({ listing, viewMode = 'grid', showPublisher = false }: ListingCardProps) {
  const imageUrl = getListingImage(listing);
  const src = imageUrl ?? LISTING_PLACEHOLDER_IMAGE;
  const alt = imageUrl ? listing.title || 'Property image' : LISTING_PLACEHOLDER_ALT;
  const hasPublisher = showPublisher && listing.publisherName;

  if (viewMode === 'list') {
    return (
      <Link href={`/listings/${listing.id}`} className="group block">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-250 overflow-hidden flex">
          <div className="w-32 sm:w-44 md:w-64 min-h-36 relative flex-shrink-0 bg-slate-100">
            <Image
              src={src}
              alt={alt}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 128px, (max-width: 768px) 176px, 256px"
            />
            <ImageBadges listing={listing} />
          </div>

          <div className="flex-1 min-w-0 p-3 md:p-6 flex flex-col gap-1.5 md:gap-3">
            <div className="flex flex-col-reverse md:flex-row md:justify-between md:items-start gap-1 md:gap-4">
              <div className="min-w-0">
                <h3 className="text-sm md:text-lg font-semibold md:font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-teal-700 transition-colors">
                  {listing.title}
                </h3>
                <LocationLine listing={listing} className="text-xs md:text-sm mt-0.5 md:mt-1" />
              </div>
              <div className="shrink-0 md:text-right">
                <Rent listing={listing} className="text-base md:text-xl leading-tight" />
                <UpfrontCost listing={listing} />
              </div>
            </div>
            <Facts listing={listing} className="text-xs md:text-sm" />
            <FeatureTags listing={listing} className="hidden sm:flex" />
            {hasPublisher && <Publisher listing={listing} className="hidden md:block mt-auto" />}
          </div>
        </div>
      </Link>
    );
  }

  // Grid view
  return (
    <Link href={`/listings/${listing.id}`} className="group block h-full min-w-0">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-250 overflow-hidden h-full flex flex-col">
        {/* Image */}
        <div className="relative aspect-[16/10] sm:aspect-auto sm:h-52 bg-slate-100 flex-shrink-0">
          <Image
            src={src}
            alt={alt}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
            sizes="(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          <ImageBadges listing={listing} />
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 flex flex-col flex-1">
          <div className="sm:hidden flex items-baseline justify-between gap-3 mb-1">
            <Rent listing={listing} className="text-xl leading-tight" />
            <UpfrontCost listing={listing} />
          </div>

          <h3 className="font-semibold sm:font-bold text-slate-900 leading-snug mb-1 sm:mb-1.5 line-clamp-2 group-hover:text-teal-700 transition-colors">
            {listing.title}
          </h3>
          <LocationLine listing={listing} className="text-sm sm:text-xs mb-2.5 sm:mb-3" />
          <Facts listing={listing} className="text-sm sm:text-xs mb-3 sm:mb-4" />
          <FeatureTags listing={listing} className="mb-3 sm:mb-4" />

          {hasPublisher && <Publisher listing={listing} className="sm:mb-3" />}

          {/* Rent sits at the top on phones */}
          <div className="hidden sm:flex mt-auto pt-4 border-t border-slate-100 items-end justify-between">
            <div>
              <Rent listing={listing} className="text-xl" />
              <UpfrontCost listing={listing} />
            </div>
            <span className="w-8 h-8 rounded-full bg-teal-50 flex items-center justify-center group-hover:bg-teal-800 transition-colors duration-200">
              <ArrowRight className="h-4 w-4 text-teal-600 group-hover:text-white transition-colors duration-200" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
