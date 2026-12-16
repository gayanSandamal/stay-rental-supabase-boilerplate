/**
 * English website copy — the source catalogue. Every key in `si.ts` must exist
 * here, and the type system makes `si.ts` define every key here too.
 *
 * Copy rules that still apply in every language (see CLAUDE.md):
 * - Public positioning is "free of charge", never "affordable".
 * - The `*.paid` variants are what renders when `enablePricingSection` is ON;
 *   they lead with free listings but never claim the whole platform is free.
 *
 * Rich text: `<name>…</name>` marks a span the component styles (see `rich()`
 * in lib/i18n/translate.ts). Keep the tags in every translation; move them
 * wherever the language's word order needs them.
 */

export const en = {
  // ── Language picker / switcher ──────────────────────────────────────────
  'language.label': 'Language',
  'language.pickerTitle': 'Choose your language',
  'language.pickerHint': 'You can change this any time from the menu or the footer.',
  'language.changed': 'Language changed to English',
  'language.switchTo': 'Switch to English',

  // ── Header ──────────────────────────────────────────────────────────────
  'nav.home': 'Home',
  'nav.browse': 'Browse Listings',
  'nav.areas': 'Areas',
  'nav.list': 'List Property',
  'nav.howToUse': 'How to Use',
  'header.tagline': 'HOMES FOR RENT · SRI LANKA',
  'header.searchLabel': 'Search rentals',
  'header.searchPlaceholder': 'Nugegoda, Kandy, Colombo 5…',
  'header.closeSearch': 'Close search',
  'header.openMenu': 'Open menu',
  'header.closeMenu': 'Close menu',
  'user.dashboard': 'Dashboard',
  'user.signOut': 'Sign out',

  // ── Free-of-charge copy (mirrors lib/free-copy.ts) ──────────────────────
  'free.badge': '100% Free of Charge',
  'free.badgePaid': 'Free to List',
  'free.promise': 'No listing fees, no commission, no subscription.',
  'free.promisePaid': 'Listing is free and unlimited. Pay only if you want extra visibility.',
  'free.totally': 'Totally, 100% free of charge',

  // ── Homepage hero ───────────────────────────────────────────────────────
  'hero.card.everyListing': 'Every listing',
  'hero.card.contactsVerified': 'Contacts verified',
  'hero.card.rentersLandlords': 'Renters & landlords',
  'hero.card.free': '100% free',
  'hero.card.foundingLandlords': 'Founding Landlords',
  'hero.card.freeToList': 'Free to list',
  'hero.card.acrossSriLanka': 'Across Sri Lanka',
  'hero.card.directContact': 'Direct contact',
  'hero.card.phoneWhatsApp': 'Phone & WhatsApp',
  'hero.card.avgResponse': 'Avg. response',
  'hero.card.under24h': 'Under 24h',
  'hero.badge.launching': 'Sri Lanka’s Verified Rental Platform — Now Launching',
  'hero.badge.number1': 'Sri Lanka’s #1 Verified Rental Platform',
  'hero.title.line1': 'Find Your Perfect',
  'hero.title.line2': 'Rental in Sri Lanka',
  'hero.subtitle':
    'Search, browse and contact owners <free>free of charge</free>. Mid- to long-term — <verified>verified</verified> contact numbers, straight from the owner.',
  'hero.searchPlaceholder': 'City, area, district…',
  'hero.search': 'Search',
  'hero.browseAll': 'Browse All Listings',
  'hero.listFree': 'List Your Property — Free',
  'hero.list': 'List Your Property',
  'hero.howItWorks': 'How It Works',

  // ── Footer ──────────────────────────────────────────────────────────────
  'footer.cta.titleRenter': 'Ready to find your <gold>perfect home?</gold>',
  'footer.cta.titleLandlord': 'Ready to find your <gold>next tenant?</gold>',
  'footer.cta.foundingLandlord.free':
    'List as a founding landlord — totally, 100% free of charge. Tenants call or WhatsApp you directly.',
  'footer.cta.foundingLandlord.paid':
    'List as a founding landlord — free and unlimited. Tenants call or WhatsApp you directly.',
  'footer.cta.foundingRenter.free':
    'We verify contact numbers and check listings, and every listing shows you what was checked. Browsing and contacting owners is 100% free of charge.',
  'footer.cta.foundingRenter.paid':
    'We verify contact numbers and check listings, and every listing shows you what was checked.',
  'footer.cta.landlord.free':
    'Manage your listings in one place and let qualified tenants contact you directly — 100% free of charge.',
  'footer.cta.landlord.paid':
    'Manage your listings in one place and let qualified tenants contact you directly.',
  'footer.cta.renter.free':
    'Find checked mid- to long-term rentals and deal with the owner directly, 100% free of charge.',
  'footer.cta.renter.paid':
    'Find checked mid- to long-term rentals and deal with the owner directly.',
  'footer.brand.free':
    'Sri Lanka’s 100% free platform for mid- to long-term rentals. Deal with the owner directly.',
  'footer.brand.paid':
    'Sri Lanka’s platform for mid- to long-term rentals. Free to list. Deal with the owner directly.',
  'footer.contactsVerified': 'Contact numbers verified',
  'footer.group.renters': 'Renters',
  'footer.group.landlords': 'Landlords',
  'footer.group.company': 'Company',
  'footer.group.areas': 'Rentals by area',
  'footer.link.apartments': 'Apartments',
  'footer.link.houses': 'Houses',
  'footer.link.rooms': 'Rooms',
  'footer.link.landlordLogin': 'Landlord Login',
  'footer.link.manageListings': 'Manage Listings',
  'footer.link.myDashboard': 'My Dashboard',
  'footer.link.signIn': 'Sign In',
  'footer.link.createAccount': 'Create Account',
  'footer.link.allAreas': 'All areas',
  'footer.rights': 'All rights reserved.',
  'footer.privacy': 'Privacy Policy',
  'footer.terms': 'Terms of Service',
  'footer.safety': 'Renting Safely',
} as const;

export type MessageKey = keyof typeof en;
export type Catalogue = Record<MessageKey, string>;
