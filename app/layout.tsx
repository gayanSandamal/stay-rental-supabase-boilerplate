import './globals.css';
import { getSocialProfileUrls } from '@/lib/site-config';
import type { Metadata, Viewport } from 'next';
import { Manrope, Noto_Sans_Sinhala } from 'next/font/google';
import { getUser } from '@/lib/db/queries';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { SWRConfig } from 'swr';
import { Suspense } from 'react';
import { ImpersonationBanner } from '@/components/impersonation-banner';
import { publisherDisplayName } from '@/lib/publisher-name';
import { jsonLdHtml } from '@/lib/seo/jsonld';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { GoogleTagManager } from '@/components/google-tag-manager';
import { isStaffSession } from '@/lib/analytics/gtm';
import { LEGAL } from '@/lib/legal';
import { LOCALE_HEAD_SCRIPT } from '@/lib/i18n/config';
import { LanguagePicker } from '@/components/i18n/language-picker';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://easyrent.lk';

/*
 * The longest any PAGE may run — and every server action, which runs inside
 * its page's function. Without this the platform default applies: 300s, and a
 * hung render is billed for all of it (2 GB of provisioned memory on Hobby,
 * see lib/db/drizzle.ts). Nothing that renders a page needs a minute; the
 * slowest ones (Back Office imports, moderation, social, listings) already
 * declared 60.
 *
 * A page's own `maxDuration` still wins: Next merges segment config from the
 * root layout down to the page, the last value set winning (reduceAppConfig
 * in next/dist/build/utils.js). Route handlers do NOT inherit from layouts —
 * the slow ones (WhatsApp webhook, /mcp, crons, social images) each declare
 * their own. tests/unit/db-idle-hold.test.ts pins this value.
 */
export const maxDuration = 60;

export const metadata: Metadata = {
  title: {
    default: 'Easy Rent - Free House & Apartment Rentals in Sri Lanka',
    template: '%s | Easy Rent',
  },
  // "Verified landlords, property visits" was false in both halves — no
  // landlord KYC exists and no property has ever been visited. This string is
  // the site-wide SEO description, so it is what Google and every social share
  // shows — which is also why the price leads it: "free" in a search snippet is
  // the reason someone clicks us instead of the paid listing site above us.
  //
  // Static export, so it cannot read the `enablePricingSection` flag (metadata
  // is evaluated at build time and the flag snapshot is per-instance). It is
  // safe anyway: it claims free listings and free browsing, both of which stay
  // true on every tier — never "the whole platform is free".
  description: 'Find houses, apartments and rooms for rent in Sri Lanka — short or long term. Free to browse, contact owners and agents, and list. Verified contact numbers.',
  keywords: ['rental', 'Sri Lanka', 'house rent', 'apartment', 'Colombo', 'mid-term rental', 'long-term rental', 'verified rentals', 'free property listing Sri Lanka', 'list property free', 'free rental listings'],
  openGraph: {
    type: 'website',
    locale: 'en_LK',
    url: baseUrl,
    siteName: 'Easy Rent',
    title: 'Easy Rent - Free House & Apartment Rentals in Sri Lanka',
    description: 'Rentals in Sri Lanka. Free to browse, free to contact owners and agents, free to list your property.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Easy Rent - Free House & Apartment Rentals in Sri Lanka',
    description: 'Rentals in Sri Lanka. Free to browse, free to contact, free to list.',
  },
  metadataBase: new URL(baseUrl),
  /*
   * Search Console / Bing Webmaster ownership.
   *
   * Server-rendered metadata, so these are plain env vars — deliberately NOT
   * NEXT_PUBLIC_*. They are not secrets (the tag is public in the HTML either
   * way), but nothing here needs to reach the client bundle.
   *
   * Both fall back to undefined, which Next omits entirely — an unset var
   * renders no tag rather than an empty one that fails verification.
   */
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
  alternates: {
    languages: {
      'en-LK': baseUrl,
      'x-default': baseUrl,
    },
  },
};

export const viewport: Viewport = {
  maximumScale: 1,
  themeColor: '#062C2B',
};

const manrope = Manrope({ subsets: ['latin'] });

/*
 * Sinhala glyphs. Manrope has none, so without this Sinhala text falls back to
 * whatever the device has (often a dated or missing font on Android Go phones).
 * `preload: false` + the font's own unicode-range mean the file is only
 * downloaded when Sinhala characters actually render: English visitors pay
 * nothing. It sits in the body stack via --font-sinhala (app/globals.css).
 */
const notoSinhala = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  weight: ['400', '600', '700'],
  display: 'swap',
  preload: false,
  // No metric-adjusted Arial fallback face: it would have no unicode-range and
  // so would start catching LATIN glyphs in the body stack, changing how every
  // English page renders.
  adjustFontFallback: false,
  variable: '--font-sinhala',
});

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Easy Rent',
  legalName: LEGAL.entityName,
  url: baseUrl,
  description: 'Sri Lanka\'s rental platform for short and long-term rentals, with verified contact numbers — free to browse, to contact owners and agents, and to list a property.',
  contactPoint: {
    '@type': 'ContactPoint',
    email: LEGAL.contactEmail,
    contactType: 'customer service',
    areaServed: 'LK',
  },
  // app/icon.png is the 512×512 mark; Google wants a square logo ≥112px.
  logo: `${baseUrl}/icon.png`,
  sameAs: getSocialProfileUrls(),
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Easy Rent',
  url: baseUrl,
  description: 'Find rentals in Sri Lanka with verified contact numbers. Free to browse and free to list.',
  publisher: {
    '@type': 'Organization',
    name: 'Easy Rent',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${baseUrl}/listings?search={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  // Refresh the per-instance feature-flag snapshot from the DB (TTL-cached) so
  // server-rendered pages and downstream isFeatureEnabled() calls see overrides.
  await loadFeatureFlags();

  /*
   * Deliberately not awaited — only components that read `/api/user` suspend.
   * But a promise nobody awaits must still never reject UNHANDLED. When Vercel
   * regenerates a page's PPR shell at runtime (ISR, `revalidate = 30`),
   * getUser() reads cookies inside a prerender and rejects with React's
   * postpone signal; if the shell render has already finished with this
   * promise unconsumed, Node reports an unhandled rejection and the Vercel
   * runtime exits the whole process (`exit status: 128`) — killing every
   * other request in flight on that Fluid instance. Production logged exactly
   * that on 2026-11-05 for /about and /listings/48, and a /listings request
   * on the same instance died with no response. The no-op handler marks the
   * rejection handled; SWR still receives the original promise unchanged.
   */
  const userPromise = getUser();
  userPromise.catch(() => {});

  return (
    <html
      lang="en"
      className={`bg-[#F7F4ED] dark:bg-[#0d1917] text-[#1F2933] dark:text-[#f0ede5] ${manrope.className} ${notoSinhala.variable}`}
      // LOCALE_HEAD_SCRIPT may set lang="si" before hydration; that difference
      // is intended, and the shell itself is always the English one.
      suppressHydrationWarning
    >
      <head>
        {/* Sets <html lang> from the language cookie before first paint, so a
            screen reader and text shaping see Sinhala from the start. */}
        <script dangerouslySetInnerHTML={{ __html: LOCALE_HEAD_SCRIPT }} />
      </head>
      <body className="min-h-[100dvh] bg-[#F7F4ED]">
        {/*
          jsonLdHtml, not JSON.stringify: a bare stringify leaves `<` intact
          inside a <script> body, so any text that reaches these blocks could
          close the tag early. See lib/seo/jsonld.ts.
        */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdHtml(websiteJsonLd) }}
        />
        <SWRConfig
          value={{
            fallback: {
              '/api/user': userPromise,
            }
          }}
        >
          {/*
            Rendered above everything, on every page. While impersonating, the
            admin is (to every role check in the app) the subject — so they have
            no back-office access, and the way out cannot live behind an
            admin-only route. This banner is both the reminder and the exit.
          */}
          <Suspense fallback={null}>
            <ImpersonationBannerSlot />
          </Suspense>
          {children}
          {/* First-visit language question. Client-only: the server never
              knows the answer, so the prerendered shell is unchanged. */}
          <Suspense fallback={null}>
            <LanguagePicker />
          </Suspense>
        </SWRConfig>
        {/*
          Speed Insights reports FIELD Core Web Vitals — the only CWV signal
          that feeds ranking. Lab scores from a local Lighthouse run do not.
          Both components render nothing and ship no blocking script.
        */}
        <Analytics />
        <SpeedInsights />
        {/* Renders nothing unless NEXT_PUBLIC_GTM_ID is set (Production only). */}
        <Suspense fallback={null}>
          <GoogleTagManagerSlot />
        </Suspense>
      </body>
    </html>
  );
}

/**
 * Loads GTM for everyone except our own staff. Ops and admins spend their day
 * on the site — browsing public pages to check listings, then clicking into the
 * back office — and every one of those views would land in the marketplace
 * numbers. Excluding /back-office by path alone misses both. Impersonation is
 * staff too, whatever role it is wearing. Below Suspense for the same PPR
 * reason as the banner slot; getUser() is request-memoized, so this costs no
 * extra query.
 */
async function GoogleTagManagerSlot() {
  const user = await getUser();
  if (isStaffSession(user)) return null;
  return <GoogleTagManager />;
}

/**
 * Reads the impersonation state below a Suspense boundary so the root layout
 * itself never awaits — an await here would postpone PPR at the root for every
 * page in the app. See the performance notes in CLAUDE.md.
 */
async function ImpersonationBannerSlot() {
  const user = await getUser();
  if (!user?.impersonatedBy) return null;
  return (
    <ImpersonationBanner
      subjectLabel={publisherDisplayName({ name: user.name, email: user.email })}
      actorLabel={publisherDisplayName({
        name: user.impersonatedBy.name,
        email: user.impersonatedBy.email,
      })}
      expiresAt={user.impersonationExpiresAt?.toISOString() ?? null}
    />
  );
}
