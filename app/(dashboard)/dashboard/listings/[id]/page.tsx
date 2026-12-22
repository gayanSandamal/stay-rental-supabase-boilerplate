import { propertyTypeLabel } from '@/lib/listings/property-types';
import { rentLabel } from '@/lib/listings/rent';
import { publisherDisplayName } from '@/lib/publisher-name';
import { importOriginFor } from '@/lib/imports/origin';
import { ImportOriginBadge } from '@/components/back-office/import-origin-badge';
import { notFound } from 'next/navigation';
import { getListingById, getUser, getUserWithLandlord } from '@/lib/db/queries';
import { getIncludedBoostsRemaining } from '@/lib/landlord-plans';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { ListingApprovalForm } from './listing-approval-form';
import { RequestReReviewButton } from './request-rereview-button';
import { ArchiveListingButton } from './archive-listing-button';
import { DeleteListingButton } from './delete-listing-button';
import { BoostListingButton } from '@/components/boost-listing-button';
import { FeatureListingButton } from '@/components/feature-listing-button';
import { UrgentListingButton } from '@/components/urgent-listing-button';
import { BundleActivationButtons } from '@/components/bundle-activation-buttons';
import { LandlordPlanForm } from '@/components/landlord-plan-form';
import { PropertyImagesGallery } from '@/components/property-images-gallery';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, MapPin, Bed, Bath, Home, Building2, User, Calendar, Phone, MessageCircle, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { db } from '@/lib/db/drizzle';
import { businessAccountMembers, businessAccounts, users, landlords } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';

import { LocalDate, Tr } from '@/lib/i18n/client';
import { listingStatusLabel } from '@/lib/listings/status-label';
export default async function ListingEditPage({
  params,
}: {
  params: Promise<{ id: string }> | { id: string };
}) {
  const user = await getUser();
  if (!user) {
    notFound();
  }

  const resolvedParams = params instanceof Promise ? await params : params;
  const listingId = Number(resolvedParams.id);

  if (isNaN(listingId) || listingId <= 0) {
    notFound();
  }

  const listing = await getListingById(listingId);

  if (!listing) {
    notFound();
  }

  // Sequential, like every other query on this page: the pool is max: 1 behind
  // the transaction pooler and concurrent queries wedge the request.
  const importOrigin = await importOriginFor(listingId);

  // Check if user can edit this listing
  const isAdminOrOps = user.role === 'admin' || user.role === 'ops';
  let canEdit = isAdminOrOps;

  if (!canEdit) {
    // Check if user is the owner (landlord or business account member)
    const userWithLandlord = await getUserWithLandlord(user.id);
    
    if (userWithLandlord?.landlord && userWithLandlord.landlord.id === listing.landlordId) {
      canEdit = true;
    } else {
      // Check if user is a business account member who created this listing
      try {
        const member = await db.query.businessAccountMembers.findFirst({
          where: and(
            eq(businessAccountMembers.userId, user.id),
            eq(businessAccountMembers.isActive, true)
          ),
        });
        
        if (member && listing.businessAccountId === member.businessAccountId) {
          canEdit = true;
        } else if (listing.createdBy === user.id) {
          canEdit = true;
        }
      } catch (error: any) {
        // If columns don't exist, just check createdBy
        if (listing.createdBy === user.id) {
          canEdit = true;
        }
      }
    }
  }

  if (!canEdit) {
    notFound();
  }

  // Every rupee figure in the sidebar below hangs off this one flag; see the
  // comment on the Visibility card.
  const pricingEnabled = isFeatureEnabled('enablePricingSection');
  const isLive = (until: Date | string | null | undefined) =>
    !!until && new Date(until).getTime() > Date.now();
  const hasLiveVisibility =
    isLive(listing.boostedUntil) ||
    isLive(listing.featuredUntil) ||
    isLive(listing.urgentUntil);
  const hasPaidPlan =
    !!listing.landlord?.landlordPlanTier &&
    listing.landlord.landlordPlanTier !== 'free';

  // Fetch publisher information
  let publisherName = 'Unknown';
  let publisherType: 'individual' | 'business' = 'individual';
  let teamMemberName: string | null = null;

  if (listing.businessAccountId) {
    try {
      const businessAccount = await db.query.businessAccounts.findFirst({
        where: eq(businessAccounts.id, listing.businessAccountId),
      });
      
      if (businessAccount) {
        publisherType = 'business';
        publisherName = businessAccount.name;

        // Get team member who created it
        if (listing.createdBy) {
          const creator = await db.query.users.findFirst({
            where: eq(users.id, listing.createdBy),
          });
          teamMemberName = creator ? publisherDisplayName(creator) : null;
        }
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
      }
    } catch (error) {
      console.error('Error fetching landlord info:', error);
    }
  }

  return (
    <section className="flex-1 p-4 lg:p-8">
      <div className="mb-6">
        <Button asChild variant="outline" className="mb-4">
          <Link href="/dashboard/listings">
            <ArrowLeft className="mr-2 h-4 w-4" />
            <Tr>Back to Listings</Tr>
          </Link>
        </Button>
        <div className="flex justify-between items-center">
          <h1 className="text-lg lg:text-2xl font-medium">
            <Tr>{isAdminOrOps ? 'Review Listing' : 'Edit Listing'}</Tr>
          </h1>
          {isAdminOrOps && (
            <Button asChild variant="outline">
              <Link href={`/dashboard/listings/${listing.id}/edit`}>
                <Tr>Edit Details</Tr>
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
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
              <CardTitle>{listing.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center text-gray-600">
                  <MapPin className="h-5 w-5 mr-2 shrink-0" />
                  <span className="min-w-0">
                    {[listing.address, listing.city].filter(Boolean).join(", ")}
                    {/* district repeats the city for district capitals */}
                    {listing.district && listing.district !== listing.city && `, ${listing.district}`}
                  </span>
                </div>
                <div className="border-t pt-3">
                  <p className="text-xs text-gray-500 mb-1"><Tr>Publisher</Tr></p>
                  <div className="flex items-center gap-2">
                    {publisherType === 'business' ? (
                      <Building2 className="h-4 w-4 text-teal-800" />
                    ) : (
                      <User className="h-4 w-4 text-gray-600" />
                    )}
                    <span className="text-sm font-medium text-gray-900">{publisherName}</span>
                  </div>
                  {teamMemberName && (
                    <p className="text-xs text-gray-500 ml-6 mt-1">
                      <Tr vars={{ name: teamMemberName }}>{'by {name}'}</Tr>
                    </p>
                  )}
                  {/*
                    Without this the block reads as though Easy Rent wrote the
                    listing — an imported one is attributed to Ops. The operator
                    about to approve third-party photos and third-party text
                    should be told that is what this is.
                  */}
                  {importOrigin && (
                    <div className="ml-6 mt-2">
                      <ImportOriginBadge origin={importOrigin} />
                    </div>
                  )}
                  <div className="flex items-center gap-1 mt-2">
                    <Calendar className="h-3 w-3 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      <LocalDate value={listing.createdAt} />
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-gray-600">
                  <div className="flex items-center">
                    <Home className="h-5 w-5 mr-2" />
                    {listing.propertyType ? <Tr>{propertyTypeLabel(listing.propertyType)}</Tr> : 'N/A'}
                  </div>
                  <div className="flex items-center">
                    <Bed className="h-5 w-5 mr-2" />
                    <Tr vars={{ n: listing.bedrooms }}>{listing.bedrooms === 1 ? '{n} Bedroom' : '{n} Bedrooms'}</Tr>
                  </div>
                  {!!listing.bathrooms && (
                    <div className="flex items-center">
                      <Bath className="h-5 w-5 mr-2" />
                      <Tr vars={{ n: listing.bathrooms }}>{listing.bathrooms === 1 ? '{n} Bathroom' : '{n} Bathrooms'}</Tr>
                    </div>
                  )}
                </div>
                {listing.description && (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-1"><Tr>Description</Tr></p>
                    <p className="text-gray-600 whitespace-pre-line">{listing.description}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1"><Tr>Rent</Tr></p>
                  <p className="text-lg font-semibold text-gray-900">
                    {rentLabel(listing, '/month')}
                  </p>
                </div>

                {/* Contact Numbers */}
                {listing.contactNumbers && listing.contactNumbers.length > 0 && (
                  <div className="border-t pt-4 mt-4">
                    <p className="text-sm font-medium text-gray-700 mb-3"><Tr>Contact Numbers</Tr></p>
                    <div className="space-y-2">
                      {listing.contactNumbers.map((lc) => {
                        const contact = lc.contactNumber;
                        if (!contact || !contact.isActive) return null;
                        
                        const isNew = lc.isNew;
                        const wasChanged = lc.wasChanged;
                        const isVerified = contact.verified;
                        
                        return (
                          <div
                            key={contact.id}
                            className={`p-3 border rounded-lg ${
                              isNew || wasChanged
                                ? 'border-yellow-400 bg-yellow-50'
                                : isVerified
                                ? 'border-green-200 bg-green-50'
                                : 'border-gray-200'
                            }`}
                          >
                            {/* flex-wrap + min-w-0 throughout: phone + badges +
                                WhatsApp chip on one forced line is wider than any
                                phone viewport and stretched the whole page. */}
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <Phone className="h-5 w-5 text-gray-500 shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">{contact.phoneNumber}</span>
                                    {isVerified && (
                                      <span className="px-2 py-0.5 text-xs bg-green-100 text-green-800 rounded">
                                        <Tr>Verified</Tr>
                                      </span>
                                    )}
                                    {isNew && (
                                      <span className="px-2 py-0.5 text-xs bg-yellow-200 text-yellow-800 rounded flex items-center gap-1">
                                        <AlertCircle className="h-3 w-3" />
                                        <Tr>New</Tr>
                                      </span>
                                    )}
                                    {wasChanged && !isNew && (
                                      <span className="px-2 py-0.5 text-xs bg-orange-200 text-orange-800 rounded flex items-center gap-1">
                                        <AlertCircle className="h-3 w-3" />
                                        <Tr>Changed</Tr>
                                      </span>
                                    )}
                                  </div>
                                  {contact.label && (
                                    <div className="text-sm text-gray-500">{contact.label}</div>
                                  )}
                                  {isNew && (
                                    <div className="text-xs text-yellow-700 mt-1">
                                      <Tr>⚠️ Owner must SMS/WhatsApp Platform Support to verify this number</Tr>
                                    </div>
                                  )}
                                  {wasChanged && !isNew && (
                                    <div className="text-xs text-orange-700 mt-1">
                                      <Tr>⚠️ This contact number was modified and needs re-verification</Tr>
                                    </div>
                                  )}
                                </div>
                              </div>
                              {contact.isWhatsApp && (
                                <div className="flex items-center gap-1 text-green-600">
                                  <MessageCircle className="h-4 w-4" />
                                  <span className="text-sm">WhatsApp</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1 space-y-4">
          {/*
            Visibility: Boost, Featured, Urgent.

            EVERY PRICE ON THIS PAGE IS BEHIND `enablePricingSection`, the same
            master switch the public site reads through `isPlatformFullyFree()`.
            While it is off nothing on the platform is for sale, so an "LKR 250 ·
            7d" button — or the mailto that tells a landlord to pay and then
            contact support — offers something no one can buy, on the one screen
            a landlord opens after publishing. See lib/free-copy.ts.

            What survives the gate is STATE, never price: a listing that is
            already Boosted/Featured/Urgent keeps saying so, because that is why
            it outranks its neighbours (getActiveListings orders Featured →
            Boost → Urgent → plan tier) and ops would otherwise have no way to
            see it. Those branches of the buttons carry no rupee figure.
          */}
          {(listing.status === 'active' || isAdminOrOps) &&
            (pricingEnabled || hasLiveVisibility) && (
            <Card>
              <CardHeader>
                <CardTitle><Tr>{pricingEnabled ? 'Paid Visibility' : 'Visibility'}</Tr></CardTitle>
                {pricingEnabled && (
                  <p className="text-sm text-gray-500"><Tr>Activate after payment confirmation</Tr></p>
                )}
              </CardHeader>
              <CardContent className="space-y-2">
                {/* No per-product labels: each button names its own product. */}
                {(pricingEnabled || isLive(listing.boostedUntil)) && (
                  <BoostListingButton
                    listingId={listing.id}
                    boostedUntil={listing.boostedUntil}
                    isAdminOrOps={isAdminOrOps}
                    includedBoostsRemaining={listing.landlord ? getIncludedBoostsRemaining(listing.landlord) : 0}
                  />
                )}
                {(pricingEnabled || isLive(listing.featuredUntil)) && (
                  <FeatureListingButton
                    listingId={listing.id}
                    featuredUntil={listing.featuredUntil}
                    isAdminOrOps={isAdminOrOps}
                  />
                )}
                {(pricingEnabled || isLive(listing.urgentUntil)) && (
                  <UrgentListingButton
                    listingId={listing.id}
                    urgentUntil={listing.urgentUntil}
                    isAdminOrOps={isAdminOrOps}
                  />
                )}
                {pricingEnabled && (
                  <div className="border-t pt-4 !mt-4">
                    <BundleActivationButtons listingId={listing.id} isAdminOrOps={isAdminOrOps} />
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          {/*
            Same rule for the plan form: a tier is a paid product. It stays
            reachable for a landlord who already HOLDS a paid tier, so ops can
            still see and wind down a grant made while the switch was on —
            hiding it would strand the tier with no UI to clear it.
          */}
          {isAdminOrOps && listing.landlord && (pricingEnabled || hasPaidPlan) && (
            <LandlordPlanForm
              landlordId={listing.landlord.id}
              landlordName={listing.landlord.user ? publisherDisplayName(listing.landlord.user) : 'Landlord'}
              currentTier={listing.landlord.landlordPlanTier}
              currentExpiresAt={listing.landlord.landlordPlanExpiresAt}
            />
          )}
          {isAdminOrOps && (
            <ListingApprovalForm listing={listing} />
          )}
          {!isAdminOrOps && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle><Tr>Listing Status</Tr></CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-gray-600"><Tr>Status</Tr></p>
                      <span className={`inline-block px-2 py-1 text-xs rounded font-medium mt-1 ${
                        listing.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : listing.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-800'
                          : listing.status === 'rented'
                          ? 'bg-teal-100 text-teal-900'
                          : listing.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        <Tr>{listingStatusLabel(listing.status)}</Tr>
                      </span>
                    </div>
                    {listing.status === 'pending' && (
                      <p className="text-sm text-gray-600 mt-4">
                        <Tr>Your listing is pending approval. The operations team will review and activate it soon.</Tr>
                      </p>
                    )}
                    {listing.status === 'rejected' && listing.rejectionReason && (
                      <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4">
                        <p className="text-sm font-medium text-red-800 mb-2"><Tr>Rejection Reason:</Tr></p>
                        <p className="text-sm text-red-700">{listing.rejectionReason}</p>
                        {listing.rejectedAt && (
                          <p className="text-xs text-red-600 mt-2">
                            <Tr>Rejected on</Tr> <LocalDate value={listing.rejectedAt} />
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
              {listing.status === 'rejected' && (
                <Card>
                  <CardHeader>
                    <CardTitle><Tr>Request Re-Review</Tr></CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 mb-4">
                      <Tr>Once you've updated your listing according to the feedback above, click the button below to request a re-review.</Tr>
                    </p>
                    <RequestReReviewButton listingId={listing.id} />
                  </CardContent>
                </Card>
              )}
            </>
          )}
          
          {/* Archive and Delete Actions */}
          <Card>
            <CardHeader>
              <CardTitle><Tr>Danger Zone</Tr></CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <ArchiveListingButton listingId={listing.id} currentStatus={listing.status} />
              <DeleteListingButton listingId={listing.id} />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

