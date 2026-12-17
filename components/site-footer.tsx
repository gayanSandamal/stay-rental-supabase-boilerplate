import Link from 'next/link';
import { ScrollReveal } from './scroll-reveal';
import { ShieldCheck, Mail, Phone, Sparkles } from 'lucide-react';
import { formatWhatsAppDisplay, getWhatsAppSupportNumber } from '@/lib/site-config';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { EasyRentMark } from '@/components/brand/easy-rent-logo';
import { getUser } from '@/lib/db/queries';
import { LEGAL } from '@/lib/legal';
import { cachedEligibleAreas } from '@/lib/seo/area-eligibility';
import { areaPath } from '@/lib/seo/urls';
import { cityAliases } from '@/lib/seo/area-names';
import { Localized, Tr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
import { LanguageSwitcher } from '@/components/i18n/language-switcher';
import { CookieSettingsLink } from '@/components/cookie-settings-link';
import { gtmContainerId } from '@/lib/analytics/gtm';

const SINHALA_SCRIPT = /[\u0D80-\u0DFF]/;

/** `label` is English source text, translated when rendered; `name` is a place name. */
type FooterLink = { href: string; label: string } | { href: string; name: string; nameSi?: string };

// Sign-in / create-account links only make sense to visitors without a
// session; for everyone else they are dead ends dressed up as navigation.
function buildFooterLinks(isSignedIn: boolean): [string, FooterLink[]][] {
  return [
    [msg('Renters'), [
      { href: '/listings', label: msg('Browse Listings') },
      { href: '/listings?type=apartment', label: msg('Apartments') },
      { href: '/listings?type=house', label: msg('Houses') },
      { href: '/listings?type=room', label: msg('Rooms') },
    ]],
    [msg('Landlords'), [
      { href: '/list-your-property', label: msg('List Your Property') },
      ...(isSignedIn ? [] : [{ href: '/sign-in', label: msg('Landlord Login') } as const]),
      { href: '/dashboard', label: msg('Manage Listings') },
    ]],
    [msg('Company'), [
      { href: '/#how-it-works', label: msg('How It Works') },
      { href: '/how-to-use', label: msg('How to Use') },
      ...(isSignedIn
        ? [{ href: '/dashboard', label: msg('My Dashboard') } as const]
        : [
            { href: '/sign-in', label: msg('Sign In') } as const,
            { href: '/sign-up', label: msg('Create Account') } as const,
          ]),
    ]],
  ];
}

/** CTA body under the footer heading — every flag combination, in one place. */
function ctaText(founding: boolean, landlord: boolean, pricingEnabled: boolean): string {
  if (founding) {
    if (landlord) {
      return pricingEnabled
        ? msg('List as a founding landlord — free and unlimited. Tenants call or WhatsApp you directly.')
        : msg('List as a founding landlord — totally, 100% free of charge. Tenants call or WhatsApp you directly.');
    }
    return pricingEnabled
      ? msg('We verify contact numbers and check listings, and every listing shows you what was checked.')
      : msg('We verify contact numbers and check listings, and every listing shows you what was checked. Browsing and contacting owners is 100% free of charge.');
  }
  if (landlord) {
    return pricingEnabled
      ? msg('Manage your listings in one place and let qualified tenants contact you directly.')
      : msg('Manage your listings in one place and let qualified tenants contact you directly — 100% free of charge.');
  }
  return pricingEnabled
    ? msg('Find checked mid- to long-term rentals and contact owners and agents directly.')
    : msg('Find checked mid- to long-term rentals and contact owners and agents directly, 100% free of charge.');
}

type FooterVariant = 'default' | 'landlord';

interface SiteFooterProps {
  variant?: FooterVariant;
}

export async function SiteFooter({ variant = 'default' }: SiteFooterProps) {
  const isLandlord = variant === 'landlord';
  const pricingEnabled = isFeatureEnabled('enablePricingSection');
  // Every page rendering this footer is already `force-dynamic`, so reading the
  // session here costs nothing and saves threading a prop through all of them.
  const user = await getUser();
  const footerLinks = buildFooterLinks(!!user);
  /*
   * Area pages are the pages that rank for "houses for rent in <town>", and
   * nothing outside /rentals linked to them. The footer is on the homepage and
   * the landlord pages, so a column here gives every area internal links from
   * the site's strongest URLs.
   *
   * Read from the in-memory snapshot, never awaited: the footer renders
   * alongside its page's own queries, and a second checkout on the `max: 1`
   * pool is the wedge described in lib/seo/area-eligibility.ts. A cold instance
   * just renders without the column; /rentals, the sitemap and every listing
   * page warm the snapshot.
   */
  const popularAreas = cachedEligibleAreas().slice(0, 8);
  const linkGroups: [string, FooterLink[]][] = [
    ...footerLinks,
    ...(popularAreas.length > 0
      ? [
          [
            msg('Rentals by area'),
            [
              // The gazetteer's Sinhala name, shown when the page is in Sinhala.
              ...popularAreas.map((a) => ({
                href: areaPath(a.name),
                name: a.name,
                nameSi: cityAliases(a.name).find((n) => SINHALA_SCRIPT.test(n)),
              })),
              { href: '/rentals', label: msg('All areas') },
            ],
          ] as [string, FooterLink[]],
        ]
      : []),
  ];

  return (
    <footer
      className="hero-bg text-white"
      style={{
        backgroundColor: '#062C2B',
        backgroundImage: 'linear-gradient(135deg, #062C2B 0%, #0A3F3D 35%, #083432 65%, #051F1E 100%)',
      }}
    >
      {/* CTA strip */}
      <div className="border-b border-white/10">
        <ScrollReveal>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
                <Tr classes={{ gold: 'gradient-text-gold' }}>
                  {isLandlord
                    ? 'Ready to find your <gold>next tenant?</gold>'
                    : 'Ready to find your <gold>perfect home?</gold>'}
                </Tr>
              </h3>
              <p className="text-slate-400 mt-2 text-base max-w-md">
                {/* "Every listing is verified … before it goes live" was not
                    true: autoPublishWhatsAppIntakes is ON while
                    enableListingModeration is OFF, so listings can publish
                    without the checks. Say what we actually do, and let the
                    per-listing badge carry the specifics. */}
                <Tr>{ctaText(isFeatureEnabled('showFoundingStageCopy'), isLandlord, pricingEnabled)}</Tr>
              </p>
              {/* The "Refer a friend — both get LKR 500 off" line lived here.
                  There is no referral system anywhere in the codebase — no
                  table, no column, no route, no code — so it was a promise
                  nothing could honour. It sat behind enablePricingSection
                  (off), meaning nobody had seen it; deleting it now costs zero,
                  whereas leaving it makes the first act of enabling pricing the
                  publication of an unhonourable offer. */}
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/listings"
                className="btn-primary-gradient px-6 py-3 rounded-xl text-white font-semibold text-sm"
              >
                <Tr>{'Browse Listings'}</Tr>
              </Link>
              <Link
                href="/list-your-property"
                className="btn-amber-gradient px-6 py-3 rounded-xl text-white font-semibold text-sm"
              >
                <Tr>{pricingEnabled ? 'List Your Property' : 'List Your Property — Free'}</Tr>
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>

      {/* Links grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div
          className={`grid grid-cols-2 gap-10 ${popularAreas.length > 0 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'}`}
        >
          {/* Brand */}
          <div className="col-span-2 lg:col-span-1">
            <Link href="/" className="flex items-center gap-2.5 mb-4">
              <EasyRentMark size={40} title="Easy Rent" className="shrink-0 text-white" />
              <span className="text-base font-semibold tracking-[0.2em] text-white">EASY RENT</span>
            </Link>
            <p className="text-slate-400 text-sm leading-relaxed mb-5 max-w-xs">
              <Tr>
                {pricingEnabled
                  ? 'Sri Lanka’s platform for mid- to long-term rentals. Free to list. Contact owners and agents directly.'
                  : 'Sri Lanka’s 100% free platform for mid- to long-term rentals. Contact owners and agents directly.'}
              </Tr>
            </p>
            {!pricingEnabled && (
              <div className="flex items-center gap-2 text-xs text-amber-300 mb-2 font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                <span><Tr>{'Totally, 100% free of charge'}</Tr></span>
              </div>
            )}
            {/* "Verified Landlords & Listings" as a blanket claim overstates it
                — verification is per-listing and shown on the listing itself. */}
            <div className="flex items-center gap-2 text-xs text-emerald-400 mb-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span><Tr>{'Contact numbers verified'}</Tr></span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Mail className="h-3.5 w-3.5" />
              <span>hello@easyrent.lk</span>
            </div>
            {formatWhatsAppDisplay() && (
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                <Phone className="h-3.5 w-3.5" />
                <a
                  href={`https://wa.me/${getWhatsAppSupportNumber()}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-400 transition-colors"
                >
                  {formatWhatsAppDisplay()} (WhatsApp)
                </a>
              </div>
            )}
          </div>

          {/* Links */}
          {linkGroups.map(([group, links]) => (
            <div key={group}>
              <h4 className="text-xs font-bold tracking-widest text-slate-300 uppercase mb-4">
                <Tr>{group}</Tr>
              </h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-slate-400 hover:text-white transition-colors duration-200"
                    >
                      {'label' in link ? (
                        <Tr>{link.label}</Tr>
                      ) : (
                        <Localized en={link.name} si={link.nameSi} />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <span>© {new Date().getFullYear()} {LEGAL.entityName}. <Tr>{'All rights reserved.'}</Tr></span>
          <LanguageSwitcher variant="segmented" tone="dark" />
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/privacy-policy" className="hover:text-slate-300 transition-colors">
              <Tr>{'Privacy Policy'}</Tr>
            </Link>
            <Link href="/terms-of-service" className="hover:text-slate-300 transition-colors">
              <Tr>{'Terms of Service'}</Tr>
            </Link>
            <Link href="/safety" className="hover:text-slate-300 transition-colors">
              <Tr>{'Renting Safely'}</Tr>
            </Link>
            {/* Only where the tag (and so the banner) can exist. */}
            {gtmContainerId() && (
              <CookieSettingsLink className="hover:text-slate-300 transition-colors" />
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
