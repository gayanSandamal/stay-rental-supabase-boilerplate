import { propertyTypeLabel } from '@/lib/listings/property-types';
import { utilityLabel } from '@/lib/listings/display';
import { publisherDisplayName } from '@/lib/publisher-name';
import { getListingById, getUser, getUserWithLandlord } from '@/lib/db/queries';
import { TEMPORARY_RENTAL_HELP_TEXT } from '@/lib/forms/listing-form-config';
import { VerificationBadges, VERIFIED_NUMBER_LABEL } from '@/components/verification-badges';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  MapPin,
  Bed,
  Bath,
  Zap,
  Droplet,
  Wifi,
  Shield,
  Calendar,
  Home,
  Building2,
  User,
  Phone,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';
import { PropertyImagesGallery } from '@/components/property-images-gallery';
import { SocialShare } from '@/components/social-share';
import { SimilarListings } from '@/components/similar-listings';
import { ListingViewTracker } from '@/components/listing-view-tracker';
import { ContactLink } from '@/components/contact-click-tracker';
import { SiblingAgents } from '@/components/sibling-agents';
import {
  ListingViewCounts,
  ListingViewCountsSkeleton,
} from '@/components/listing-view-counts';
import { Suspense } from 'react';
import { db } from '@/lib/db/drizzle';
import { businessAccountMembers, businessAccounts, users, landlords } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import type { Metadata } from 'next';
import { getFirstListingPhoto, absoluteUrl } from '@/lib/seo';
import {
  LISTING_PLACEHOLDER_ALT,
  LISTING_PLACEHOLDER_IMAGE,
  LISTING_PLACEHOLDER_SIZE,
} from '@/lib/listings/placeholder';
import { NEGOTIABLE_LABEL, parseRent, rentLabel } from '@/lib/listings/rent';
import { jsonLdHtml, breadcrumbList, isListingAvailable } from '@/lib/seo/jsonld';
import { areaTrailForListing } from '@/lib/seo/area-eligibility';
import { areaPath } from '@/lib/seo/urls';
import { clampDescription, plainSnippetText } from '@/lib/seo/snippet';
import Link from 'next/link';
import { PageNav } from '@/components/navigation/page-nav';
import { listingTrail } from '@/lib/navigation/sections';
import { whatsAppChatLink } from '@/lib/whatsapp-link';

import { LocalDate, Tr } from '@/lib/i18n/client';
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}): Promise<Metadata> {
  const resolvedParams = params instanceof Promise ? await params : params;
  const listingId = Number(resolvedParams.id);

  /*
   * A missing or non-active listing renders the not-found UI for anonymous
   * visitors, and the owner/admin view for everyone else — neither belongs in
   * an index. This used to `return {}`, which inherited the site-wide metadata
   * and relied on Next's not-found default to add the noindex. That worked, but
   * only by accident: the moment this page renders anything other than
   * `notFound()` for a non-active listing, the protection disappears silently.
   * State it here instead.
   */
  const HIDDEN: Metadata = { robots: { index: false, follow: false } };

  if (isNaN(listingId) || listingId <= 0) return HIDDEN;

  const listing = await getListingById(listingId);
  if (!listing || listing.status !== 'active') return HIDDEN;

  // Facts first (they are what a renter scans for), then the landlord's own
  // words with markdown and emoji stripped, clamped to snippet length. The
  // district is dropped when it only repeats the city ("Colombo, Colombo").
  const place =
    listing.district && listing.district !== listing.city
      ? `${listing.city}, ${listing.district}`
      : listing.city;
  const description = clampDescription(
    `${listing.bedrooms}-bedroom rental in ${place} – ${rentLabel(listing, '/month')}. ${plainSnippetText(listing.description)}`
  );
  const listingUrl = `${baseUrl}/listings/${listing.id}`;
  /**
   * A share card with no image previews badly everywhere, so a listing whose
   * landlord has not uploaded a photo falls back to the branded placeholder.
   * This is the OG card only — `jsonld.ts` deliberately emits no `image` for
   * such a listing, because there `image` claims to be a photo OF the property.
   */
  const firstPhoto = getFirstListingPhoto(listing.photos);
  const ogImage = firstPhoto
    ? { url: firstPhoto, width: 1200, height: 630, alt: listing.title }
    : {
        url: absoluteUrl(LISTING_PLACEHOLDER_IMAGE),
        width: LISTING_PLACEHOLDER_SIZE.width,
        height: LISTING_PLACEHOLDER_SIZE.height,
        alt: LISTING_PLACEHOLDER_ALT,
      };

  return {
    title: listing.title,
    description,
    alternates: {
      canonical: listingUrl,
    },
    openGraph: {
      title: listing.title,
      description,
      type: 'website',
      url: listingUrl,
      siteName: 'Easy Rent',
      images: [ogImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: listing.title,
      description,
      images: [ogImage.url],
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  // Handle both Promise and direct params (Next.js 15 compatibility)
  const resolvedParams = params instanceof Promise ? await params : params;
  const listingId = Number(resolvedParams.id);

  // Validate that the ID is a valid number
  if (isNaN(listingId) || listingId <= 0) {
    notFound();
  }

  /*
   * Sequential, not Promise.all. The pool is `max: 1` in production against
   * Supabase's transaction pooler, where pipelining two queries onto one
   * connection wedges the request (CLAUDE.md; commit a3ac4f9) — this was the
   * last instance on a request path and the gate test did not cover this file.
   *
   * It costs nothing now: getListingById is request-memoized, so the copy
   * generateMetadata already fetched is reused rather than queried again.
   */
  const listing = await getListingById(listingId);
  const user = await getUser();

  if (!listing) {
    notFound();
  }

  // Active listings are public — anyone can view them.
  // Non-active listings require authentication + ownership.
  if (listing.status !== 'active') {
    if (!user) {
      notFound();
    }

    let canView = false;

    if (user.role === 'admin' || user.role === 'ops') {
      canView = true;
    } else {
      const userWithLandlord = await getUserWithLandlord(user.id);
      if (userWithLandlord?.landlord && userWithLandlord.landlord.id === listing.landlordId) {
        canView = true;
      } else {
        try {
          const member = await db.query.businessAccountMembers.findFirst({
            where: and(
              eq(businessAccountMembers.userId, user.id),
              eq(businessAccountMembers.isActive, true)
            ),
          });
          
          if (member && listing.businessAccountId === member.businessAccountId) {
            canView = true;
          } else if (listing.createdBy === user.id) {
            canView = true;
          }
        } catch (error: any) {
          if (listing.createdBy === user.id) {
            canView = true;
          }
        }
      }
    }

    if (!canView) {
      notFound();
    }
  }

  // Fetch publisher information
  let publisherName = 'Unknown';
  let publisherType: 'individual' | 'business' = 'individual';
  // whatsappVerified stays false on the business path — there is no
  // business-level WhatsApp verification concept. kycVerified now reads the
  // BUSINESS ACCOUNT's own kyc_verified (0064) — a landlord's badge would
  // still be the wrong subject here, the business's own is the right one.
  // (Same rule as lib/listings/publisher-info.ts's resolvePublishers — this
  // page has its own separate inline resolution rather than calling that
  // one, so the fix had to be applied here too.)
  const rent = parseRent(listing.rentPerMonth);
  let publisherKycVerified = false;
  let publisherWhatsappVerified = false;

  if (listing.businessAccountId) {
    try {
      const businessAccount = await db.query.businessAccounts.findFirst({
        where: eq(businessAccounts.id, listing.businessAccountId),
      });
      
      if (businessAccount) {
        publisherType = 'business';
        publisherName = businessAccount.name;
        publisherKycVerified = businessAccount.kycVerified;
      }
    } catch (error) {
      console.error('Error fetching business account:', error);
    }
  }

  // If not a business account, get landlord info
  if (publisherType === 'individual' && !listing.businessAccountId) {
    try {
      const landlordInfo = await db.query.landlords.findFirst({
        where: eq(landlords.id, listing.landlordId),
        with: {
          user: true,
        },
      });
      
      if (landlordInfo?.user) {
        publisherName = publisherDisplayName(landlordInfo.user);
        publisherKycVerified = landlordInfo.kycVerified;
        // The timestamp is the proof, not wa_phone itself — migration 0057.
        publisherWhatsappVerified = landlordInfo.user.waPhoneVerifiedAt !== null;
      }
    } catch (error) {
      console.error('Error fetching landlord info:', error);
    }
  }

  // Published without the owner's consent (0069): no badge of any kind.
  if (listing.ownerUnconfirmed) {
    publisherKycVerified = false;
    publisherWhatsappVerified = false;
  }

  const pageBaseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';
  const listingUrl = `${pageBaseUrl}/listings/${listing.id}`;

  let photos: string[] = [];
  if (typeof listing.photos === 'string') {
    try {
      const parsed = JSON.parse(listing.photos);
      photos = Array.isArray(parsed) ? parsed : [];
    } catch {
      photos = [];
    }
  } else if (Array.isArray(listing.photos)) {
    photos = listing.photos;
  }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.title,
    description: listing.description ?? undefined,
    url: listingUrl,
    address: {
      '@type': 'PostalAddress',
      // Omitted rather than null: Google rejects a PostalAddress with an empty
      // streetAddress, and locality alone is a valid address for a listing
      // published on its town.
      streetAddress: listing.address ?? undefined,
      addressLocality: listing.city,
      addressRegion: listing.district ?? undefined,
      addressCountry: 'LK',
    },
    ...(listing.latitude && listing.longitude
      ? { geo: { '@type': 'GeoCoordinates', latitude: listing.latitude, longitude: listing.longitude } }
      : {}),
    // An Offer needs a price, so a listing with none carries no offer.
    ...(rent === null ? {} : { offers: {
      '@type': 'Offer',
      price: rent,
      priceCurrency: 'LKR',
      // Rent is monthly. Without a unit the figure reads as a sale price, which
      // for a Colombo apartment is off by two orders of magnitude.
      unitCode: 'MON',
      // `status === 'active'` alone was not enough: listings expire 30 days
      // after publish, and an expired one stayed marked InStock until somebody
      // archived it. isListingAvailable() checks both.
      availability: isListingAvailable(listing)
        ? 'https://schema.org/InStock'
        : 'https://schema.org/SoldOut',
    } }),
    numberOfBedrooms: listing.bedrooms,
    numberOfBathroomsTotal: listing.bathrooms ?? undefined,
    floorSize: listing.areaSqft ? { '@type': 'QuantitativeValue', value: listing.areaSqft, unitCode: 'FTK' } : undefined,
    ...(photos.length > 0 ? { image: photos } : {}),
  };

  /*
   * The visual breadcrumb below has existed since launch with no markup behind
   * it — which threw away the whole point of it. Same trail, same order, so the
   * two can never disagree.
   */
  /*
   * The trail runs through the listing's area pages (Home › Rentals › Colombo ›
   * Nugegoda › listing) rather than straight to /listings. Area pages are the
   * pages that rank for "houses for rent in <town>", and until this change no
   * listing linked to one — every listing is now an internal link to its town.
   * Only areas that currently have a page appear (areaTrailForListing).
   */
  const areaTrail =
    listing.status === 'active' ? await areaTrailForListing(listing) : [];
  const nearestArea = areaTrail[areaTrail.length - 1] ?? null;
  // One trail feeds both the visible breadcrumb and the JSON-LD, so the two
  // can never disagree. Only the NEAREST area: city pages sit under Areas.
  const trail = listingTrail(
    nearestArea ? { name: nearestArea.name, href: areaPath(nearestArea.name) } : null
  );
  const breadcrumbJsonLd = breadcrumbList([
    ...trail.map((c) => ({ name: c.name, path: c.href })),
    { name: listing.title, path: `/listings/${listing.id}` },
  ]);

  return (
    <>
      {listing.status === 'active' && <ListingViewTracker listingId={listing.id} />}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbJsonLd) }}
      />
      <PageNav trail={trail} current={listing.title} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-8 md:pt-5">

      {listing.status !== 'active' && (
        <div className={`mb-4 p-4 rounded-lg ${
          listing.status === 'pending' 
            ? 'bg-yellow-50 border border-yellow-200' 
            : listing.status === 'rented'
            ? 'bg-teal-50 border border-teal-200'
            : listing.status === 'rejected'
            ? 'bg-red-50 border border-red-200'
            : 'bg-gray-50 border border-gray-200'
        }`}>
          <p className={`text-sm font-medium ${
            listing.status === 'pending'
              ? 'text-yellow-800'
              : listing.status === 'rented'
              ? 'text-teal-800'
              : listing.status === 'rejected'
              ? 'text-red-800'
              : 'text-gray-800'
          }`}>
            <Tr>
              {listing.status === 'pending'
                ? 'Pending — this listing is awaiting approval'
                : listing.status === 'rented'
                ? 'Rented — this property has been rented'
                : listing.status === 'archived'
                ? 'Archived — this listing has been archived'
                : listing.status === 'rejected'
                ? 'Rejected — this listing was rejected'
                : listing.status === 'expired'
                ? 'Expired — this listing has expired'
                : 'This listing is not live'}
            </Tr>
          </p>
          {listing.status === 'rejected' && listing.rejectionReason && (
            <div className="mt-3 pt-3 border-t border-red-200">
              <p className="text-xs font-medium text-red-800 mb-1"><Tr>Rejection Reason:</Tr></p>
              <p className="text-xs text-red-700">{listing.rejectionReason}</p>
            </div>
          )}
        </div>
      )}
      {/*
        grid-cols-1 is minmax(0, 1fr), not `auto`. With no template the single
        phone column is sized `auto`, which can never be narrower than its
        content's min-content — and the swipeable thumbnail strip's is ~430px,
        so on a 375px phone the whole page grew sideways (reported 2026-12-15).
      */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {listing.title}
            </h1>
            <div className="flex items-center text-gray-600 mb-4">
              <MapPin className="h-5 w-5 mr-2" />
              {[listing.address, listing.city].filter(Boolean).join(", ")}
              {/* district repeats the city for district capitals ("Gampaha, Gampaha") */}
              {listing.district && listing.district !== listing.city && `, ${listing.district}`}
            </div>
            {nearestArea && (
              <Link
                href={areaPath(nearestArea.name)}
                className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 mb-4"
              >
                <Tr vars={{ area: nearestArea.name }}>{'More houses & apartments for rent in {area}'}</Tr>
                <ChevronRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* Property Images */}
          {(() => {
            let photos: string[] = [];
            if (typeof listing.photos === 'string') {
              try {
                const parsed = JSON.parse(listing.photos);
                photos = Array.isArray(parsed) ? parsed : [];
              } catch (e) {
                photos = [];
              }
            } else if (Array.isArray(listing.photos)) {
              photos = listing.photos;
            }
            return photos.length > 0 ? (
              <div className="mb-6">
                <PropertyImagesGallery images={photos} title={listing.title} />
              </div>
            ) : null;
          })()}

          <Card className="mb-6">
            <CardHeader>
              <CardTitle><Tr>Publisher Information</Tr></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center flex-wrap gap-4 text-sm text-gray-600">
                <div className="flex items-center flex-wrap gap-2">
                  {publisherType === 'business' ? (
                    <>
                      <Building2 className="h-5 w-5 text-teal-700" />
                      <span className="font-medium">{publisherName}</span>
                    </>
                  ) : (
                    <>
                      <User className="h-5 w-5 text-gray-600" />
                      <span className="font-medium">{publisherName}</span>
                    </>
                  )}
                  <VerificationBadges
                    kycVerified={publisherKycVerified}
                    whatsappVerified={publisherWhatsappVerified}
                  />
                </div>
                <div className="flex items-center text-gray-500">
                  <Calendar className="h-4 w-4 mr-1" />
                  <LocalDate value={listing.createdAt} />
                </div>
              </div>
              {listing.sourceContactName && (
                <p className="mt-2 text-sm text-gray-500">
                  <Tr vars={{ name: listing.sourceContactName }}>
                    {'From {name} — listed via the Easy Rent WhatsApp concierge'}
                  </Tr>
                </p>
              )}
            </CardContent>
          </Card>

          {listing.description && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle><Tr>Description</Tr></CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 whitespace-pre-line">
                  {listing.description}
                </p>
              </CardContent>
            </Card>
          )}

          <Card className="mb-6">
            <CardHeader>
              <CardTitle><Tr>Property Details</Tr></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center">
                  <Home className="h-5 w-5 mr-2 text-gray-600" />
                  <span className="text-gray-700">
                    <Tr>Type</Tr>:{' '}
                    {listing.propertyType ? (
                      <Tr>{propertyTypeLabel(listing.propertyType)}</Tr>
                    ) : (
                      'N/A'
                    )}
                  </span>
                </div>
                {!!listing.bedrooms && (
                  <div className="flex items-center">
                    <Bed className="h-5 w-5 mr-2 text-gray-600" />
                    <span className="text-gray-700">
                      <Tr vars={{ n: listing.bedrooms }}>{listing.bedrooms > 1 ? '{n} bedrooms' : '1 bedroom'}</Tr>
                    </span>
                  </div>
                )}
                {!!listing.bathrooms && (
                  <div className="flex items-center">
                    <Bath className="h-5 w-5 mr-2 text-gray-600" />
                    <span className="text-gray-700">
                      <Tr vars={{ n: listing.bathrooms }}>{listing.bathrooms > 1 ? '{n} bathrooms' : '1 bathroom'}</Tr>
                    </span>
                  </div>
                )}
                {!!listing.areaSqft && (
                  <div className="flex items-center">
                    <span className="text-gray-700">
                      <Tr vars={{ n: listing.areaSqft }}>{'Floor area: {n} sq ft'}</Tr>
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* WhatsApp-intake listings carry none of these fields — an empty
              card with a bare heading reads as broken UI. */}
          {(listing.powerBackup ||
            listing.waterSource ||
            listing.hasFiber ||
            listing.acUnits ||
            listing.fans ||
            listing.ventilation) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle><Tr>Sri Lanka-Specific Features</Tr></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                {listing.powerBackup && (
                  <div className="flex items-center">
                    <Zap className="h-5 w-5 mr-2 text-orange-500" />
                    <span className="text-gray-700">
                      <Tr>Power Backup</Tr>: <Tr>{utilityLabel(listing.powerBackup) ?? 'None'}</Tr>
                    </span>
                  </div>
                )}
                {listing.waterSource && (
                  <div className="flex items-center">
                    <Droplet className="h-5 w-5 mr-2 text-cyan-500" />
                    <span className="text-gray-700">
                      <Tr>Water Source</Tr>: <Tr>{utilityLabel(listing.waterSource) ?? 'None'}</Tr>
                      {!!listing.waterTankSize && (
                        <>
                          {' '}(<Tr vars={{ n: listing.waterTankSize }}>{'{n} L tank'}</Tr>)
                        </>
                      )}
                    </span>
                  </div>
                )}
                {listing.hasFiber && (
                  <div className="flex items-center">
                    <Wifi className="h-5 w-5 mr-2 text-teal-600" />
                    <span className="text-gray-700">
                      <Tr>Fiber Internet Available</Tr>
                      {listing.fiberISPs && ` (${listing.fiberISPs})`}
                    </span>
                  </div>
                )}
                {!!listing.acUnits && (
                  <div className="text-gray-700">
                    <Tr>AC Units</Tr>: {listing.acUnits}
                  </div>
                )}
                {!!listing.fans && (
                  <div className="text-gray-700"><Tr>Fans</Tr>: {listing.fans}</div>
                )}
                {listing.ventilation && (
                  <div className="text-gray-700">
                    <Tr>Ventilation</Tr>:{' '}
                    <Tr>{listing.ventilation.charAt(0).toUpperCase() + listing.ventilation.slice(1)}</Tr>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          )}

          {(listing.isGated || listing.hasGuard || listing.hasCCTV || listing.hasBurglarBars) && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle><Tr>Safety & Security</Tr></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-4">
                {listing.isGated && (
                  <div className="text-gray-700">✓ <Tr>Gated Community</Tr></div>
                )}
                {listing.hasGuard && (
                  <div className="text-gray-700">✓ <Tr>Security Guard</Tr></div>
                )}
                {listing.hasCCTV && (
                  <div className="text-gray-700">✓ CCTV</div>
                )}
                {listing.hasBurglarBars && (
                  <div className="text-gray-700">✓ <Tr>Burglar Bars</Tr></div>
                )}
              </div>
            </CardContent>
          </Card>
          )}

          {listing.verified && (
            <Card className="mb-6 border-green-200 bg-green-50">
              <CardContent className="pt-6">
                <div className="flex items-center">
                  <Shield className="h-5 w-5 mr-2 text-green-600" />
                  <span className="text-green-800 font-medium">
                    <Tr>Verified Property</Tr>
                  </span>
                </div>
                {listing.verifiedAt && (
                  <p className="text-sm text-green-700 mt-1" suppressHydrationWarning>
                    <Tr>Verified on</Tr> <LocalDate value={listing.verifiedAt} />
                  </p>
                )}
                {listing.visited && listing.visitedAt && (
                  <p className="text-sm text-green-700" suppressHydrationWarning>
                    <Tr>Property visited on</Tr> <LocalDate value={listing.visitedAt} />
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/*
            How many people have seen this listing — here and on our social
            accounts. Below a Suspense boundary so neither its queries nor its
            flag lookup sit on the critical path of the listing itself
            (CLAUDE.md: dynamic work belongs below a boundary). The
            `showPublicViewCounts` gate lives INSIDE the component for the same
            reason, and because a gate that reads the flag snapshot has to be
            somewhere that can await `loadFeatureFlags()` first.
          */}
          <Suspense fallback={<ListingViewCountsSkeleton />}>
            <ListingViewCounts listingId={listing.id} />
          </Suspense>
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle><Tr>Pricing</Tr></CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-6">
                <div className="text-3xl font-bold text-gray-900 mb-2">
                  {rent === null ? (
                    <Tr>{rentLabel(listing)}</Tr>
                  ) : (
                    <>
                      LKR {rent.toLocaleString('en-US')}
                      <span className="text-lg font-normal text-gray-600"><Tr>/month</Tr></span>
                    </>
                  )}
                </div>
                {rent !== null && listing.priceNegotiable && (
                  <div className="text-sm font-medium text-teal-700 mb-2"><Tr>{NEGOTIABLE_LABEL}</Tr></div>
                )}
                {!!listing.keyMoney && (
                  <div className="text-gray-600 mb-2">
                    <Tr vars={{ amount: Number(listing.keyMoney).toLocaleString('en-US') }}>{'Key money: LKR {amount}'}</Tr>
                  </div>
                )}
                {!listing.keyMoney && !!listing.depositMonths && (
                  <div className="text-gray-600 mb-2">
                    {rent !== null ? (
                      <Tr vars={{ n: listing.depositMonths, amount: (rent * listing.depositMonths).toLocaleString('en-US') }}>
                        {'Deposit: {n} months (LKR {amount})'}
                      </Tr>
                    ) : (
                      <Tr vars={{ n: listing.depositMonths }}>{'Deposit: {n} months'}</Tr>
                    )}
                  </div>
                )}
                {listing.utilitiesIncluded && (
                  <div className="text-sm text-green-600 mb-2">
                    ✓ <Tr>Utilities included</Tr>
                  </div>
                )}
                {!!listing.serviceCharge && (
                  <div className="text-sm text-gray-600">
                    <Tr vars={{ amount: Number(listing.serviceCharge).toLocaleString('en-US') }}>
                      {'Service charge: LKR {amount}/month'}
                    </Tr>
                  </div>
                )}
                {!!listing.noticePeriodDays && (
                  <div className="text-sm text-gray-600 mt-2">
                    <Tr vars={{ n: listing.noticePeriodDays }}>{'Notice period: {n} days'}</Tr>
                  </div>
                )}
                {listing.isTemporary && (
                  <div className="text-sm text-violet-700 mt-2" title={TEMPORARY_RENTAL_HELP_TEXT}>
                    <Tr>Temporary rental only</Tr>
                  </div>
                )}
              </div>

              {/* Contact Owner / Publisher - visible to all visitors */}
              {listing.status === 'active' && (
                <>
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                    <Phone className="h-4 w-4 text-teal-700" />
                    <Tr>{publisherType === 'business' ? 'Contact Publisher' : 'Contact Owner'}</Tr>
                  </h4>

                  {/* Who is on the other end of the number, at the moment the
                      visitor decides to call a stranger about a deposit. */}
                  <div className="flex items-center flex-wrap gap-2">
                    {publisherType === 'business' ? (
                      <Building2 className="h-4 w-4 text-teal-700" />
                    ) : (
                      <User className="h-4 w-4 text-gray-600" />
                    )}
                    <span className="text-sm font-medium text-gray-900">{publisherName}</span>
                    <VerificationBadges
                      kycVerified={publisherKycVerified}
                      whatsappVerified={publisherWhatsappVerified}
                    />
                  </div>

                  {(() => {
                    // Every active number, verified first.
                    //
                    // This used to show ONLY the verified ones whenever any
                    // were verified, falling back to all when none were. That
                    // silently hid a landlord's second number the moment their
                    // first became verified — a WhatsApp landlord (verified at
                    // intake) who added an office line in the dashboard lost it
                    // from the page without any indication. The badge is the
                    // trust signal; hiding a number the landlord deliberately
                    // published is not ours to do.
                    const activeContacts = [...(listing.contactNumbers ?? [])]
                      .filter((lc) => lc.contactNumber?.isActive)
                      .sort(
                        (a, b) =>
                          Number(Boolean(b.contactNumber?.verified)) -
                          Number(Boolean(a.contactNumber?.verified))
                      );

                    const publisherPhone = listing.landlord?.user?.phone ?? null;

                    if (activeContacts.length > 0) {
                      return (
                        <div className="space-y-2">
                          {activeContacts.map((lc) => {
                            const contact = lc.contactNumber;
                            if (!contact) return null;
                            const whatsAppHref = contact.isWhatsApp
                              ? whatsAppChatLink(contact.phoneNumber)
                              : null;
                            return (
                              <div key={contact.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="font-semibold text-sm text-gray-900">{contact.phoneNumber}</span>
                                  {contact.verified && !listing.ownerUnconfirmed && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded">
                                      <Tr>{VERIFIED_NUMBER_LABEL}</Tr>
                                    </span>
                                  )}
                                  {contact.label && (
                                    <span className="text-xs text-gray-500">· {contact.label}</span>
                                  )}
                                </div>
                                <div className="flex gap-2">
                                  {/* ContactLink is a plain <a> that also fires a
                                      beacon. The href is never gated on it — a
                                      blocked endpoint must still open the dialer. */}
                                  <ContactLink
                                    listingId={listing.id}
                                    channel="call"
                                    contactNumberId={lc.id}
                                    href={`tel:${contact.phoneNumber}`}
                                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors"
                                  >
                                    <Phone className="h-3.5 w-3.5" />
                                    <Tr>Call</Tr>
                                  </ContactLink>
                                  {whatsAppHref && (
                                    <ContactLink
                                      listingId={listing.id}
                                      channel="whatsapp"
                                      contactNumberId={lc.id}
                                      href={whatsAppHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" />
                                      WhatsApp
                                    </ContactLink>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    }

                    if (publisherPhone) {
                      return (
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="font-semibold text-sm text-gray-900">{publisherPhone}</span>
                            <span className="text-xs text-gray-500">· <Tr>Publisher</Tr></span>
                          </div>
                          {/* No listing_contact_numbers row exists on this
                              path, so the event is recorded without one. */}
                          <ContactLink
                            listingId={listing.id}
                            channel="call"
                            href={`tel:${publisherPhone}`}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <Tr>Call</Tr>
                          </ContactLink>
                        </div>
                      );
                    }

                    return (
                      <p className="text-sm text-gray-500 py-2">
                        <Tr>No contact numbers available for this listing.</Tr>
                      </p>
                    );
                  })()}
                </div>

                {/* Property grouping (broker pivot, gated) — nothing renders
                    unless enablePropertyGrouping is on AND this property has
                    more than one attached agent. */}
                <SiblingAgents listingId={listing.id} />

                {/* We never hold the money, so the one warning that prevents
                    the most common rental scam belongs where the number is. */}
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
                  <Tr classes={{ b: 'font-bold' }}>
                    {'<b>Never pay an advance or deposit before you have viewed the property</b> and checked who owns it. Easy Rent does not inspect properties or take payments.'}
                  </Tr>{' '}
                  <Link href="/safety" className="font-semibold underline">
                    <Tr>Renting safely</Tr>
                  </Link>
                </p>
                </>
              )}
              {listing.status !== 'active' && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <p className="text-sm text-yellow-800">
                    <Tr>
                      {listing.status === 'pending'
                        ? 'This listing is awaiting approval.'
                        : listing.status === 'rented'
                        ? 'This property has been rented.'
                        : listing.status === 'expired'
                        ? 'This listing has expired.'
                        : 'This listing is not live.'}
                    </Tr>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {listing.status === 'active' && (
        <div className="mt-8">
          <SocialShare url={listingUrl} title={listing.title} />
        </div>
      )}

      {listing.status === 'active' && (
        <SimilarListings
          currentListingId={listing.id}
          city={listing.city}
          bedrooms={listing.bedrooms}
          rentPerMonth={rent}
        />
      )}
      </main>
    </>
  );
}

