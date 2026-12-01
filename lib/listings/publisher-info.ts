import 'server-only';
import { eq, inArray } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { businessAccounts, landlords, users } from '@/lib/db/schema';
import { publisherDisplayName } from '@/lib/publisher-name';

/**
 * Who published each listing, for a whole page of them, in THREE queries.
 *
 * This existed three times as a `Promise.all` over the result set, each
 * iteration running one or two of its own queries — on the public search page,
 * on its infinite-scroll API, and on the landlord listings page. Fifty results
 * meant up to a hundred concurrent queries onto the `max: 1` pool
 * (lib/db/drizzle.ts) behind Supabase's transaction pooler, which is the wedge
 * commit a3ac4f9 removed from the back office. One copy, set-based, so the
 * pattern cannot quietly come back in one place and not the others.
 *
 * Never renders a synthetic @wa.easyrent.lk address: names go through
 * publisherDisplayName().
 */

export type PublisherInfo = {
  publisherName: string;
  publisherType: 'individual' | 'business';
  teamMemberName: string | null;
  businessAccountName: string | null;
  /**
   * Landlord trust signals, and they mean different things — see
   * components/verification-badges.tsx. On the BUSINESS path, kycVerified now
   * reads the business account's OWN kycVerified column (0064) rather than
   * always false — a landlord's badge would still be the wrong subject there,
   * but the business's own verification is the right one. whatsappVerified
   * stays false on the business path: there is no business-level WhatsApp
   * number verification concept, unlike an individual landlord's wa_phone.
   */
  kycVerified: boolean;
  whatsappVerified: boolean;
};

type PublishableListing = {
  id: number;
  landlordId: number;
  businessAccountId?: number | null;
  createdBy?: number | null;
  /** Published without the owner's consent (0069): no badge may render. */
  ownerUnconfirmed?: boolean | null;
};

export async function resolvePublishers<T extends PublishableListing>(
  listings: T[],
  fallbackName: (listing: T) => string = () => 'Unknown'
): Promise<Map<number, PublisherInfo>> {
  const resolved = new Map<number, PublisherInfo>();
  if (listings.length === 0) return resolved;

  const businessAccountIds = [
    ...new Set(listings.map((l) => l.businessAccountId).filter((id): id is number => !!id)),
  ];
  const creatorIds = [
    ...new Set(
      listings
        .filter((l) => l.businessAccountId)
        .map((l) => l.createdBy)
        .filter((id): id is number => !!id)
    ),
  ];
  const landlordIds = [
    ...new Set(listings.filter((l) => !l.businessAccountId).map((l) => l.landlordId)),
  ];

  let accountsById = new Map<number, string>();
  let accountsKycById = new Map<number, boolean>();
  let creatorsById = new Map<number, { name: string | null; email: string }>();
  let landlordsById = new Map<
    number,
    { name: string; kycVerified: boolean; whatsappVerified: boolean }
  >();

  try {
    if (businessAccountIds.length > 0) {
      const rows = await db
        .select({
          id: businessAccounts.id,
          name: businessAccounts.name,
          kycVerified: businessAccounts.kycVerified,
        })
        .from(businessAccounts)
        .where(inArray(businessAccounts.id, businessAccountIds));
      accountsById = new Map(rows.map((r) => [r.id, r.name]));
      accountsKycById = new Map(rows.map((r) => [r.id, r.kycVerified]));
    }

    if (creatorIds.length > 0) {
      const rows = await db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(inArray(users.id, creatorIds));
      creatorsById = new Map(rows.map((r) => [r.id, { name: r.name, email: r.email }]));
    }

    if (landlordIds.length > 0) {
      const rows = await db
        .select({
          landlordId: landlords.id,
          name: users.name,
          email: users.email,
          kycVerified: landlords.kycVerified,
          waPhoneVerifiedAt: users.waPhoneVerifiedAt,
        })
        .from(landlords)
        .innerJoin(users, eq(landlords.userId, users.id))
        .where(inArray(landlords.id, landlordIds));
      landlordsById = new Map(
        rows.map((r) => [
          r.landlordId,
          {
            name: publisherDisplayName({ name: r.name, email: r.email }),
            kycVerified: r.kycVerified,
            // The TIMESTAMP is the proof, not wa_phone itself: the Facebook
            // importer stores numbers an owner typed into their own ad, which
            // nobody has proven (migration 0057, CLAUDE.md).
            whatsappVerified: r.waPhoneVerifiedAt !== null,
          },
        ])
      );
    }
  } catch (error) {
    // A publisher name is a nicety; the results are not. Same degradation the
    // per-row try/catch blocks had, minus the fan-out.
    console.error('Error resolving publisher details:', error);
  }

  for (const listing of listings) {
    const accountName = listing.businessAccountId
      ? accountsById.get(listing.businessAccountId)
      : undefined;

    if (accountName) {
      const creator = listing.createdBy ? creatorsById.get(listing.createdBy) : undefined;
      resolved.set(listing.id, {
        publisherName: accountName,
        publisherType: 'business',
        teamMemberName: creator ? publisherDisplayName(creator) : null,
        businessAccountName: accountName,
        kycVerified:
          !listing.ownerUnconfirmed &&
          (accountsKycById.get(listing.businessAccountId!) ?? false),
        whatsappVerified: false,
      });
      continue;
    }

    const landlord = landlordsById.get(listing.landlordId);
    resolved.set(listing.id, {
      publisherName: landlord?.name ?? fallbackName(listing),
      publisherType: 'individual',
      teamMemberName: null,
      businessAccountName: null,
      kycVerified: !listing.ownerUnconfirmed && (landlord?.kycVerified ?? false),
      whatsappVerified: !listing.ownerUnconfirmed && (landlord?.whatsappVerified ?? false),
    });
  }

  return resolved;
}
