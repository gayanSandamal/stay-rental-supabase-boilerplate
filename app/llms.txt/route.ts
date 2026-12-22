import { eligibleAreas } from '@/lib/seo/area-eligibility';
import { absoluteUrl, areaPath } from '@/lib/seo/urls';

/**
 * /llms.txt — a plain-markdown map of the site for AI answer engines
 * (https://llmstxt.org). It used to fall through to the not-found page, which
 * Next served as an HTTP 200 HTML document marked noindex: a soft 404 on the
 * one URL these crawlers ask for by name.
 *
 * Claims here follow the same rule as the static metadata: only what is true on
 * every plan tier (free to browse, contact and list), never "the whole platform
 * is free" — see lib/free-copy.ts. No phone numbers, no listing contents: this
 * describes the site, it is not a data dump.
 *
 * Area links come from the same eligibility gate as the sitemap, so nothing
 * listed here can 404. A route handler runs alone, so awaiting the snapshot
 * cannot race a page body on the `max: 1` pool.
 */
export const revalidate = 3600;

export async function GET() {
  const areas = await eligibleAreas();

  const lines = [
    '# Easy Rent',
    '',
    '> Easy Rent (easyrent.lk) is a rental marketplace for Sri Lanka: houses, apartments, annexes and rooms for rent, listed by owners and agents. Renters call or WhatsApp the owner or agent directly, and a badge marks the contact numbers Easy Rent has verified. Browsing, contacting and listing a property are free.',
    '',
    'Prices are in Sri Lankan rupees (LKR) per month. Listings state the deposit (in months of rent), notice period, power backup, water source and internet availability, because those decide a rental in Sri Lanka.',
    '',
    '## Find a rental',
    `- [Browse all rentals](${absoluteUrl('/listings')}): search and filter every live listing`,
    `- [Rentals by area](${absoluteUrl('/rentals')}): every city and district with live listings`,
    ...areas.slice(0, 30).map(
      (a) =>
        `- [Rentals in ${a.name}${a.kind === 'district' ? ' District' : ''}](${absoluteUrl(areaPath(a.name))}): ${a.listingCount} live ${a.listingCount === 1 ? 'listing' : 'listings'}`
    ),
    '',
    '## Guides',
    `- [Renting safely](${absoluteUrl('/safety')}): what to check before paying a deposit, scam warning signs, how to report a listing`,
    `- [How to use Easy Rent](${absoluteUrl('/how-to-use')}): step-by-step for renters and landlords`,
    `- [List your property](${absoluteUrl('/list-your-property')}): how landlords and agents list, including by WhatsApp`,
    '',
    '## Optional',
    `- [Terms of Service](${absoluteUrl('/terms-of-service')})`,
    `- [Privacy Policy](${absoluteUrl('/privacy-policy')})`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
