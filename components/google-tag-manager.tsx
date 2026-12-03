'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { gtmContainerId, isUntrackedPath } from '@/lib/analytics/gtm';

/**
 * Loads the GTM container. Renders nothing when `NEXT_PUBLIC_GTM_ID` is unset
 * or malformed (previews, local dev) and on a fresh load of the back office.
 *
 * Consent Mode v2 defaults are set BEFORE the container loads: analytics
 * storage is granted, every advertising signal is denied. We run no ads, so
 * there is no reason to let a future tag in the container start building ad
 * profiles of renters by default — enabling that should be a deliberate change
 * here, alongside a consent banner.
 *
 * Page views need no code: the GA4 tag's enhanced measurement counts App Router
 * navigations from browser history events.
 */
export function GoogleTagManager() {
  const pathname = usePathname();
  const id = gtmContainerId();
  if (!id || isUntrackedPath(pathname)) return null;

  // ONE script, so the consent default is guaranteed to be on the dataLayer
  // before gtm.js is even requested — two afterInteractive scripts are not
  // promised to run in order.
  return (
    <Script id="gtm-loader" strategy="afterInteractive">
      {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`}
    </Script>
  );
}
