/**
 * Feature flags.
 *
 * `featureFlagDefaults` are the compile-time defaults. At runtime they can be
 * overridden per-instance from the `feature_flags` DB table (see
 * `lib/feature-flags-store.ts`), which is what powers the back-office toggle UI.
 *
 * `isFeatureEnabled` / `getFeatureValue` stay synchronous and read from the
 * resolved snapshot, so every existing caller keeps working unchanged. Until
 * `loadFeatureFlags()` has run in a given server instance the snapshot equals
 * the defaults below, so behaviour is identical to the old code-only flags.
 *
 * The snapshot is in-memory and per-instance (like `lib/rate-limit.ts`); DB
 * overrides are picked up on the next cache refresh (TTL in the store).
 */

export const featureFlagDefaults = {
  // Platform features
  enableLandlordSelfService: true,
  enableSocialSharing: true,
  enableDuplicateDetection: true,
  enableAuditLog: true,
  enableRateLimiting: true,
  enableSimilarListings: true,
  enableDataExport: true,
  enableLeadNurturing: true,
  enableAnalyticsDashboard: true,
  enablePasswordReset: true,

  // Marketing / public site
  // Master switch for paid visibility. While OFF the platform presents as fully
  // free: the homepage pricing section, price copy, and every "upgrade to a paid
  // plan" CTA are hidden. Flip ON when paid visibility launches.
  enablePricingSection: false,

  // While ON the public site shows honest founding-stage copy instead of
  // social-proof claims (property counts, ratings, testimonials) that real
  // usage does not yet back. Switch OFF once the platform has genuine numbers —
  // and make sure the claims are updated to the real figures at that point.
  showFoundingStageCopy: true,

  // Website language choice: a one-time "English / සිංහල" picker on the first
  // visit, plus a switcher in the header and footer. ON because it is the
  // feature; the switch is the kill switch for the day a Sinhala string needs
  // pulling before a native-speaker fix ships. Off → no picker, no switcher,
  // and every visitor sees English whatever they chose before. Website only:
  // WhatsApp replies follow enableLocalizedReplies, never this.
  enableSinhalaLanguage: true,

  // "WhatsApp us 6 photos — we list it for you" concierge CTAs. Only effective
  // when NEXT_PUBLIC_WHATSAPP_SUPPORT is configured; CTAs hide themselves
  // otherwise, so default-ON is safe. Kill here if WhatsApp volume overwhelms ops.
  enableWhatsAppConcierge: true,

  // The 60-second quick-list form (/dashboard/listings/new?mode=quick): 6
  // required fields create a normal pending listing; ops enriches details
  // during the verification call. Off → entry points hide, the quick/full
  // toggle is not rendered, and the page always opens in full mode.
  enableQuickList: true,

  // WhatsApp Business intake pipeline (webhook + processing cron). Dormant
  // until the WHATSAPP_* env vars are configured.
  enableWhatsAppIntake: true,

  // OWNER DECISION (2026-07): intake listings that pass automated checks are
  // published immediately — including first-time landlords — without human
  // review. Flip OFF to route them to `pending` for one-tap ops approval
  // instead (recommended fallback if scam/junk listings appear).
  autoPublishWhatsAppIntakes: true,

  // Self-service "prove you hold this number" for contact numbers added on the
  // WEBSITE (60-second form, full form, settings). Numbers arriving through the
  // WhatsApp intake are verified at insert; this is the only route to verified
  // for every other path. Rides on the intake webhook, so it is doubly dormant:
  // also needs enableWhatsAppIntake ON plus NEXT_PUBLIC_WHATSAPP_SUPPORT set —
  // the button hides itself otherwise. OFF only stops NEW codes being minted;
  // codes already in a landlord's chat stay redeemable so nobody is stranded.
  enablePhoneVerification: true,

  // Strip phone numbers from a listing's description during moderation unless
  // the number is one the owner has VERIFIED. An unverified number in prose is
  // the one route by which an unverified — possibly someone else's — number
  // reaches a renter, and it routes around the verified badge the marketplace
  // is built on. Deterministic, no model call. OFF leaves descriptions as sent.
  scrubUnverifiedContacts: true,

  // LLM fallback for the deterministic intake rule parser: when required
  // fields are still missing after rule parsing, ask a model for ONLY those
  // fields and merge the fill-ins (rule values always win). Runs on
  // SILICONFLOW_API_KEY — the same key the moderation engine uses — and is a
  // no-op without it. OFF = rules only, zero cost.
  enableLlmParserFallback: false,

  // WhatsApp landlords get their own account and self-service edit links.
  // OFF keeps today's behaviour: listings owned by Easy Rent Operations.
  enableWhatsAppLandlordAccounts: false,

  // A WhatsApp sender who says they are LOOKING for a place gets a tenant
  // account and a sign-in link instead of being pointed at the website. Its own
  // switch rather than a rider on the landlord flag above: that one is still off
  // in production and gates who OWNS a listing, which this path never touches.
  // OFF keeps searchNotAvailableMessage — the reply that exists today.
  enableWhatsAppRenterAccounts: false,

  // 0067 — Easy Rent as a remote MCP server (/mcp) that a Claude custom
  // connector signs in to with OAuth. OFF means /mcp answers 503 and
  // /oauth/authorize refuses new grants; existing grants are kept, not revoked,
  // so switching it back on needs no one to reconnect. A kill switch for a new
  // write-capable API surface, not a rollout toggle. See docs/mcp-connector.md.
  enableMcpConnector: false,

  // 0057 — ops/admin can import a rental ad from a Facebook post URL. OFF by
  // default because this republishes someone's advert and photos before they
  // have agreed to anything; switching it on is a deliberate decision, not a
  // default. Gates the back-office screens and every import action.
  enableFacebookImport: false,

  // Let ops/admin attest they got the owner's consent themselves (a phone
  // call, a WhatsApp chat) and publish an imported listing directly, instead
  // of waiting on the approved WhatsApp consent template — useful while
  // WHATSAPP_CONSENT_TEMPLATE isn't registered yet, or whenever calling is
  // just faster than a template reply. OFF by default: assertImportConsent
  // stays the one gate either way, this only adds a second, audited way to
  // satisfy it. See lib/imports/consent.ts.
  allowManualImportConsent: false,

  // Let ops/admin publish an import WITHOUT asking its owner. The listing is
  // marked ownerUnconfirmed, carries no verified badge and never goes to our
  // social accounts. A kill switch: ON by the product owner's decision
  // (2026-12-01). An owner who said no, or was asked and has not answered,
  // can still never be published this way.
  allowImportWithoutConsent: true,

  // Message the owner after an imported listing publishes. Separate from the
  // flag above so the marketplace can be seeded WITHOUT cold-messaging a few
  // hundred people — the import is reversible, a WhatsApp to a stranger is not.
  // Needs an approved Meta template; dry-runs and logs without one.
  notifyImportedOwners: false,

  // Richer WhatsApp conversation UX: read receipts + typing indicator, an
  // instant "got it" ack (the parse reply still takes ~5 min on the cron),
  // tappable delete menu/confirm buttons, and a share-location button when the
  // address is missing. OFF keeps replies plain-text and ack-free as before.
  enableWhatsAppRichReplies: false,

  // Automated approval (intake v2). Master switch OFF until the prompts have
  // been calibrated against real listings — with it off, publishing behaves
  // exactly as it does today.
  enableListingModeration: false,
  moderateImages: true,
  moderateTextCoherence: true,
  holdOnUnsafeImages: true,
  moderationFailOpen: false,
  // ONE number, not two. A separate "how many to check" and "how many to
  // publish" can only be wrong: check < publish publishes unchecked photos,
  // check > publish pays the provider for photos that can never appear. The
  // only safe relation is equality, so the cost ceiling is derived from the
  // product cap rather than configured alongside it.
  maxPhotosPerListing: 6,
  enforcePhotoCap: true,
  // Compression + watermark, independent of the AI checks.
  enableImageProcessing: false,
  watermarkListingImages: true,

  // Social auto-publish (migration 0040). Master switch OFF: the adapters are
  // dormant until the Meta/TikTok credentials exist, and posting to the brand's
  // own public accounts should never start by accident on a deploy.
  enableSocialAutoPublish: false,
  enableLocalizedReplies: false,
  socialPublishFacebookPage: true,
  socialPublishInstagram: true,
  // OFF until TikTok audits the app. An unaudited client can only post
  // SELF_ONLY (private), so switching this on before then produces invisible
  // posts and burns the daily creator cap for nothing.
  socialPublishTikTok: false,
  // Facebook Groups have NO API — Meta removed it 2024-04-22. This only
  // controls whether ops get a paste-ready draft to post by hand.
  socialDraftFacebookGroup: true,
  // Twice-daily area roundup (lib/social/area-posts): a 4-listing collage to
  // the Facebook Page and Instagram at 06:30 and 17:30 Colombo time. OFF until
  // migration 0070 is applied and the first slot is checked by hand.
  enableAreaSocialPosts: false,
  // Also send each roundup to the TikTok inbox as a draft, which the owner
  // finishes and posts from their phone. Needs the `video.upload` scope, and
  // switching this on is what makes Connect TikTok ask for it: leave OFF until
  // TikTok has approved that scope, or connecting fails with an invalid scope.
  areaPostTikTokDrafts: false,

  // Print "Website views / Facebook views / …" on the public listing page, to
  // everyone. ON by default — it is the visible half of the reach a landlord
  // gets for free, and hiding it helps nobody. Off is a one-click kill switch
  // in Back Office → Settings for the day a listing's own low number reads as
  // discouraging, with no deploy needed.
  showPublicViewCounts: true,

  // Record a tapped Call / WhatsApp button on a listing (migration 0045). The
  // closest thing this marketplace has to a lead, and the number landlords ask
  // about instead of views. OFF stops new events being recorded; the analytics
  // page still reports whatever was already collected, because hiding history
  // when a switch flips is how a landlord learns not to trust the numbers.
  trackContactClicks: true,

  // Show view counts (a 30-day sparkline and a 7-day total) on every listing
  // card in /dashboard/listings, on every tier including free. The deep
  // comparisons stay paid; the EXISTENCE of numbers should not be paywalled on
  // a platform whose whole model is free unlimited listings and paid
  // visibility. OFF reverts the cards to inventory-only.
  showViewCountsToAllTiers: true,

  // Count how many times a listing is SERVED on a results page (migration
  // 0048). Impressions + opens give a click-through rate, which is what makes
  // every other nudge diagnostic rather than vague, and it is the only way to
  // show a landlord what a Boost bought. Costs one in-memory map write per
  // search and one batched upsert a minute. OFF stops the counting entirely.
  trackSearchImpressions: true,

  // Weekly market rent snapshots (migration 0047). ON by default because the
  // value is entirely in the accumulated history and history cannot be
  // backfilled — a week not captured is a week gone. The reader stays silent
  // until there is enough of it, so switching this on early costs one grouped
  // query a week and nothing else.
  enableMarketRentSnapshots: true,

  // Scheduled listing-performance reports over WhatsApp (migration 0049).
  // OFF by default for two independent reasons, either of which is sufficient:
  // it sends BUSINESS-INITIATED messages, which need an approved Meta template
  // and a WABA in good standing; and every one of those templates is billed.
  // Switch on only once WHATSAPP_REPORT_TEMPLATE names an approved template —
  // with it unset the job runs and logs but delivers nothing.
  enableLandlordReports: false,

  // --- Broker pivot (2026-09-12), see
  // _bmad-output/planning-artifacts/broker-pivot/. Gate 1 (>=2 brokers,
  // >=40 active listings in one city) was NOT met in production when these
  // shipped (1 active listing) - built ahead of that evidence at the user's
  // explicit instruction, so every user-facing surface stays OFF by default.

  // Landlord/broker self-serve business-account creation and team
  // management. Today provisioning is 100% back-office
  // (app/api/business-accounts/**); this flag turns on the self-serve path
  // without removing the admin/ops one.
  enableSelfServeBusinessAccounts: false,

  // "One property, every agent on it" (FORGE.md Concept 2). Shows sibling
  // agent attachments on a listing's public page once the same property has
  // more than one. Mechanically inert with today's supply (nothing to show)
  // - the flag exists so it can be turned on the moment Gate 1 passes
  // without a deploy.
  enablePropertyGrouping: false,

  // Renter-submitted requirement broadcast to brokers (FORGE.md Concept 3 -
  // explicitly the thinnest evidence base of the three: no SL data exists on
  // lead value or broker willingness to pay). Ships as an instrumented
  // experiment, not a claimed-working feature.
  enableLeadRouting: false,

  // Demand instrumentation - the Phase 3 blocker RESEARCH.md and the plan
  // both name: "the product cannot answer what renters typed, or which
  // queries returned zero results." Same cost class as trackSearchImpressions
  // (one row per genuine new search, page 1 only - never per scroll page),
  // so it defaults ON unlike the three flags above it.
  trackSearchQueries: true,

  // Numeric / config flags
  listingExpirationDays: 90,
  // Instagram's carousel ceiling. Also bounds how many images the proxy has to
  // transcode per post.
  socialMaxPhotos: 10,
} as const;

export type FeatureFlags = {
  -readonly [K in keyof typeof featureFlagDefaults]: (typeof featureFlagDefaults)[K];
};
export type FeatureFlag = keyof typeof featureFlagDefaults;
export type FeatureFlagValue = boolean | number;

export interface FeatureFlagMeta {
  label: string;
  description: string;
  group: 'Platform' | 'Marketing' | 'Configuration';
  /** Affects the whole app — surfaced as a toggle switch in the back office. */
  appWide: boolean;
  /** Safe to expose to the browser via the public /api/feature-flags endpoint. */
  public: boolean;
}

export const featureFlagMeta: Record<FeatureFlag, FeatureFlagMeta> = {
  enableLandlordSelfService: {
    label: 'Landlord self-service',
    description: 'Let landlords manage their own listings via the dashboard.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableSocialSharing: {
    label: 'Social sharing',
    description: 'Show social share buttons on listing pages.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableDuplicateDetection: {
    label: 'Duplicate detection',
    description: 'Flag likely-duplicate listings on creation.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableAuditLog: {
    label: 'Audit logging',
    description: 'Record admin/ops actions to the audit log. Turning this off stops new audit entries platform-wide.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableRateLimiting: {
    label: 'Rate limiting',
    description: 'Throttle listing creation, uploads, contact reveals and view tracking. Disable only for debugging.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableSimilarListings: {
    label: 'Similar listings',
    description: 'Show the "similar listings" module on listing detail pages.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableDataExport: {
    label: 'Data export',
    description: 'Allow admins to export listing data.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableLeadNurturing: {
    label: 'Lead nurturing emails',
    description: 'Send saved-search alerts and nurturing emails.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableAnalyticsDashboard: {
    label: 'Analytics dashboard',
    description: 'Enable the landlord analytics dashboard.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableLandlordReports: {
    label: 'Landlord performance reports',
    description:
      'Scheduled WhatsApp reports on how a landlord\'s listings performed — weekly for everyone, daily as a paid-plan option. Sends business-initiated messages, so it needs an approved Meta template named in WHATSAPP_REPORT_TEMPLATE and it bills per message; with no template set the job runs and logs but delivers nothing.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enablePasswordReset: {
    label: 'Password reset',
    description: 'Allow self-service password reset.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enablePricingSection: {
    label: 'Paid visibility / pricing',
    description: 'Master switch for paid visibility. While off, the pricing section, price copy and all upgrade CTAs are hidden and the platform presents as fully free.',
    group: 'Marketing',
    appWide: true,
    public: true,
  },
  enableSinhalaLanguage: {
    label: 'Sinhala website language',
    description:
      'Offer the website in Sinhala: a one-time English / සිංහල picker on a first visit and a language switcher in the header and footer. Off puts every visitor back on English immediately. The Sinhala copy is in lib/i18n/messages/si.ts. Does not affect WhatsApp replies (see “Reply in the landlord’s language”).',
    group: 'Marketing',
    appWide: true,
    public: true,
  },
  showFoundingStageCopy: {
    label: 'Founding-stage copy',
    description: 'Show honest founding-stage marketing copy instead of social-proof stats (property counts, ratings, testimonials). Switch off only when real usage backs those claims.',
    group: 'Marketing',
    appWide: true,
    public: false,
  },
  enableWhatsAppConcierge: {
    label: 'WhatsApp concierge listing',
    description: '"WhatsApp us 6 photos — we list it for you" CTAs across landlord surfaces. Requires NEXT_PUBLIC_WHATSAPP_SUPPORT to be set; CTAs hide themselves otherwise. Turn off if WhatsApp volume overwhelms ops.',
    group: 'Marketing',
    appWide: true,
    public: true,
  },
  enableQuickList: {
    label: '60-second quick-list form',
    description: 'The 6-field quick mode of the create-listing page (/dashboard/listings/new?mode=quick). Listings created are normal pending listings; ops enriches details during verification. Off hides the entry points and the quick/full toggle, and the page always opens in full mode.',
    group: 'Marketing',
    appWide: true,
    public: true,
  },
  enableWhatsAppIntake: {
    label: 'WhatsApp intake pipeline',
    description: 'Automated WhatsApp concierge: webhook receives listing submissions, the processing job parses and creates listings under Easy Rent Operations. Dormant until WHATSAPP_* env vars are set.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  autoPublishWhatsAppIntakes: {
    label: 'Auto-publish WhatsApp intakes',
    description:
      'Publish intake listings automatically once the automated approval checks pass (see "Automated listing approval"), with no human review — including for first-time landlords. OFF routes every intake to pending for one-tap approval instead.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  scrubUnverifiedContacts: {
    label: 'Remove unverified numbers from descriptions',
    description:
      "During automated moderation, strip phone numbers from a listing's description unless the owner has verified that number. The landlord is told in the same message that reports dropped photos. Deterministic — no model call. Off leaves descriptions exactly as the sender wrote them.",
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enablePhoneVerification: {
    label: 'Self-service phone verification',
    description:
      'Lets landlords verify a contact number added on the website by sending a prefilled code from that number over WhatsApp — the same possession proof the intake pipeline already relies on. Requires the WhatsApp intake pipeline ON and NEXT_PUBLIC_WHATSAPP_SUPPORT set; the button hides itself otherwise. Turning this off stops new codes being issued but still honours codes already sitting in landlords’ chats.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableLlmParserFallback: {
    label: 'LLM parser fallback (intake)',
    description:
      'When the rule-based intake parser leaves required listing fields missing, ask a model for just those fields before replying to the sender — the rules always win where they found a value. Runs on the same SiliconFlow key as the moderation engine, and is a no-op without it. Off = deterministic rules only.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableFacebookImport: {
    label: 'Facebook post import',
    description:
      'Let ops and admin create a listing by pasting a Facebook group or page post URL. The system pulls what Facebook will give it (usually just the public preview — group posts cannot be read automatically at all), an operator reviews and completes it, and publishing creates a landlord account for the post\u2019s owner. OFF hides the Imports screen entirely.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  allowManualImportConsent: {
    label: 'Manual consent for Facebook imports',
    description:
      'Let ops/admin publish an imported listing after attesting they got the owner’s consent themselves — by phone or WhatsApp chat — instead of waiting on the approved WhatsApp consent template. Useful while WHATSAPP_CONSENT_TEMPLATE is not yet registered. assertImportConsent is still the one gate either way; this only adds a second, audited way to satisfy it — it never bypasses the check.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  allowImportWithoutConsent: {
    label: 'Publish Facebook imports without consent',
    description:
      'Show a "publish without checking the owner’s consent" option on the import review screen. Those listings never carry a verified badge and are never posted to social. Owners who declined, or who were asked and have not answered, cannot be published this way.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  notifyImportedOwners: {
    label: 'Message owners of imported listings',
    description:
      'After an imported listing publishes, send its owner an approved WhatsApp template telling them it is live, with a one-tap link to edit or remove it. Needs WHATSAPP_IMPORT_TEMPLATE; without it the message is composed and logged but never sent. OFF imports silently \u2014 useful for bulk seeding, since the listing is reversible and a cold WhatsApp is not.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableWhatsAppLandlordAccounts: {
    label: 'WhatsApp landlord accounts',
    description:
      'Create a real landlord account for each WhatsApp sender and give them view/edit/delete links so they can manage their own listing. OFF keeps intake listings under the Easy Rent Operations identity with no self-service.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableMcpConnector: {
    label: 'MCP connector (Claude)',
    description:
      'Serve the Easy Rent MCP server at /mcp so people can connect Claude (or any MCP client) to their account with OAuth. Tools act as the signed-in user with that user\'s role — renters search, landlords manage their own listings, ops/admin get back-office tools only if they also grant the admin scope. OFF answers 503 and blocks new authorisations; existing connections are kept.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableWhatsAppRenterAccounts: {
    label: 'WhatsApp renter accounts',
    description:
      'When a WhatsApp sender says they are looking for a place, create a tenant account from their verified number and reply with a passwordless sign-in link. OFF replies with the browse-the-website message instead, which is what happens today.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableWhatsAppRichReplies: {
    label: 'WhatsApp rich replies',
    description:
      'Blue-tick incoming messages, send an instant "got it" acknowledgment, use tappable buttons and list menus for the delete flow, and offer a share-location button when the address is missing. OFF keeps the plain-text conversation exactly as before.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableListingModeration: {
    label: 'Automated listing approval',
    description:
      'Run automated checks (language, title/description and location coherence, and image safety/text-overlay/person checks) before a listing goes live. Requires SILICONFLOW_API_KEY — a no-op without it. Off = listings publish exactly as they do today.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  moderateImages: {
    label: '— check images',
    description:
      'Sub-switch: run the per-image checks (unsafe content, text added over the photo, people visible). Off keeps the text checks only and spends nothing on vision.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  moderateTextCoherence: {
    label: '— check text coherence',
    description:
      'Sub-switch: verify the description matches the title and the location is consistent. Off keeps language and image checks only.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  holdOnUnsafeImages: {
    label: '— hold on unsafe images',
    description:
      'A photo flagged for nudity, violence or harassment holds the whole listing for a human instead of just dropping that photo. Cosmetic problems (added text, a person in frame) always just drop the photo.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  moderationFailOpen: {
    label: '— publish if checks unavailable',
    description:
      'EMERGENCY VALVE. When the moderation provider is unreachable, publish anyway instead of holding for review. Off (recommended) means nothing unchecked reaches the public site.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  maxPhotosPerListing: {
    label: 'Photos per listing',
    description:
      'The product cap AND the moderation cost ceiling — the same number by design. Enforced on every upload path; extra photos are refused or dropped with an explicit reason, never silently ignored. Needs "Photo limit" (Platform) switched on. Set below 1 for no limit.',
    group: 'Configuration',
    // public: the uploader reads it to show the right limit before submitting.
    appWide: false,
    public: true,
  },
  enforcePhotoCap: {
    // NOT "— …": the leading dash marks a sub-switch of the toggle above it, and
    // this one is independent of moderation — the cap is enforced on the web
    // uploader and the listing API with the automated checks switched off.
    label: 'Photo limit',
    description:
      'Enforce the per-listing photo cap set under Configuration → Photos per listing. Off means the limit is advisory: uploads are accepted and nothing is dropped for being over it.',
    group: 'Platform',
    appWide: true,
    public: true,
  },
  enableImageProcessing: {
    label: 'Compress + watermark images',
    description:
      'Re-encode listing photos (WebP, max 1920px, EXIF/GPS stripped) and apply the Easy Rent watermark. Photos from WhatsApp skip re-compression but are still watermarked.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  watermarkListingImages: {
    label: '— apply watermark',
    description: 'Sub-switch: compress without branding when off.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  trackSearchImpressions: {
    label: 'Search impression counting',
    description:
      'Count how many times each listing appears on a results page, so landlords see impressions → opens → contacts instead of views alone. Counts are buffered in memory and written in batches; counts held when an instance is recycled are lost, so the figure is a floor rather than an exact total. Off stops the counting; what was already written stays.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableMarketRentSnapshots: {
    label: 'Weekly market rent snapshots',
    description:
      'Record the average and median rent per city + bedroom count once a week, for markets with enough active listings to average. Feeds the "the market moved and you did not" line on the analytics page, which needs about eight weeks of history before it says anything. Off stops the recording; the history already captured is kept.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  trackContactClicks: {
    label: 'Contact click tracking',
    description:
      'Record when a renter taps Call or WhatsApp on a listing, so landlords can see leads rather than only views. The buttons themselves never depend on this — the dialer opens whether or not the event is recorded. Off stops new events; already-recorded ones stay visible.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  showViewCountsToAllTiers: {
    label: 'View counts for every tier',
    description:
      'Show a 30-day view sparkline and 7-day total on each card in the landlord listings page, for free landlords as well as paid ones. Rent comparison and percentiles stay on the paid analytics page. Off hides the sparkline everywhere.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableLocalizedReplies: {
    label: 'Reply in the landlord’s language',
    description:
      'Answer WhatsApp landlords in Sinhala or Tamil when they wrote in that script, instead of always in English — including the name of any missing field. OFF by default because the Sinhala and Tamil copy in lib/intake/i18n/ is a draft that has not been reviewed by a native speaker. With this off, every reply is byte-for-byte the English it has always been.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableSocialAutoPublish: {
    label: 'Social auto-publish',
    description:
      "Ask the landlord when their listing goes live whether Easy Rent may also post it to our own social accounts, and publish it if they agree. Dormant unless the platform credentials are configured — without them every adapter runs in dry-run and only logs what it would have sent.",
    group: 'Platform',
    appWide: true,
    public: false,
  },
  socialPublishFacebookPage: {
    label: '— post to Facebook Page',
    description:
      'Sub-switch: publish a multi-photo post to the Easy Rent Facebook Page. The only network whose posts can also be deleted through the API.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  socialPublishInstagram: {
    label: '— post to Instagram',
    description:
      'Sub-switch: publish the listing photos as an Instagram carousel. Instagram has no delete endpoint, so taking a post down again is a manual job for ops.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  socialPublishTikTok: {
    label: '— post to TikTok',
    description:
      'Sub-switch: publish the photos as a TikTok photo post. Leave OFF until TikTok has audited the app — an unaudited client can only post privately (SELF_ONLY), so posts are invisible and the daily creator cap is spent for nothing. No delete endpoint either.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableAreaSocialPosts: {
    label: 'Area roundup posts',
    description:
      'Twice a day (06:30 and 17:30 Colombo time) post a collage of four homes in one area to the Easy Rent Facebook Page and Instagram, rotating through six Colombo-suburb areas. Respects the Facebook Page and Instagram sub-switches above. Includes listings whose owner has not confirmed them — the roundup is Easy Rent advertising its own marketplace, not posting a landlord\'s advert on their behalf.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  areaPostTikTokDrafts: {
    label: '— TikTok drafts for area roundups',
    description:
      'Send each area roundup to the TikTok inbox as a draft at the same times; someone opens the notification in the TikTok app, picks a sound and posts it. In order: get the video.upload permission approved in the TikTok developer portal, switch this on, then press Connect TikTok again in Back Office → Social. Not affected by the TikTok sub-switch above, which is for direct posts.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  socialDraftFacebookGroup: {
    label: '— draft for Facebook Group',
    description:
      'Sub-switch: Facebook Groups cannot be posted to programmatically (Meta removed the Groups API in April 2024). This queues a paste-ready caption in Back Office → Social for a human to post instead.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  showPublicViewCounts: {
    label: 'Public view counts on listings',
    description:
      "Show everyone how many views a listing has had — its page views, plus the views Facebook, Instagram and TikTok report for its posts. A platform we never posted to is omitted rather than shown as zero, and a post whose number we cannot read shows a dash: unknown is never displayed as 0.",
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableSelfServeBusinessAccounts: {
    label: 'Self-serve business accounts (broker pivot)',
    description:
      'Lets a landlord create and manage their own business account (for a brokerage) without going through Back Office. Provisioning was 100% back-office-only before this.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enablePropertyGrouping: {
    label: 'Property grouping — one property, every agent (broker pivot)',
    description:
      'Shows sibling agent attachments on a listing page when the same property has more than one. Gated behind Gate 1 (>=2 brokers, >=40 active listings in one city) per _bmad-output/planning-artifacts/broker-pivot/FORGE.md — do not enable in production before that.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  enableLeadRouting: {
    label: 'Broker lead routing (broker pivot)',
    description:
      'Lets a renter submit a requirement that brokers can browse and claim. The least-validated of the three broker-pivot concepts — no SL data exists on lead value or broker willingness to pay. Ships as an instrumented experiment.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  trackSearchQueries: {
    label: 'Log search queries (demand instrumentation)',
    description:
      'Records one row per genuine new search (never per scroll page) with its result count, so zero-result searches - the single highest-signal input for which supply to onboard - become visible. Same cost class as trackSearchImpressions.',
    group: 'Platform',
    appWide: true,
    public: false,
  },
  listingExpirationDays: {
    label: 'Listing expiration (days)',
    description: 'Days after publishing before a listing expires.',
    group: 'Configuration',
    appWide: false,
    public: true,
  },
  socialMaxPhotos: {
    label: 'Photos per social post',
    description:
      "How many listing photos to include in a social post. Instagram's carousel ceiling is 10 and posts are rejected above it, so treat that as the maximum.",
    group: 'Configuration',
    appWide: false,
    public: false,
  },
};

// Resolved snapshot: defaults merged with any DB overrides. Mutated only by
// `applyFeatureFlagOverrides` (called from the store). Starts as the defaults.
let resolved: Record<string, FeatureFlagValue> = { ...featureFlagDefaults };

/** Replace the active overrides. Called by the store after loading from the DB. */
export function applyFeatureFlagOverrides(
  overrides: Partial<Record<FeatureFlag, FeatureFlagValue>>
): void {
  resolved = { ...featureFlagDefaults, ...overrides };
}

/** The currently-resolved flag values (defaults + DB overrides). */
export function getResolvedFeatureFlags(): FeatureFlags {
  return { ...(resolved as FeatureFlags) };
}

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  const value = resolved[flag];
  return typeof value === 'boolean' ? value : Boolean(value);
}

export function getFeatureValue<K extends FeatureFlag>(flag: K): FeatureFlags[K] {
  return resolved[flag] as FeatureFlags[K];
}

/** Only the flags marked safe to expose to the browser. */
export function getPublicFeatureFlags(): Partial<FeatureFlags> {
  const out: Record<string, FeatureFlagValue> = {};
  for (const key of Object.keys(featureFlagMeta) as FeatureFlag[]) {
    if (featureFlagMeta[key].public) out[key] = resolved[key];
  }
  return out as Partial<FeatureFlags>;
}
