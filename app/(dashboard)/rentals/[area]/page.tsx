import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { eligibleAreas, findEligibleArea } from '@/lib/seo/area-eligibility';
import { areaPath, areaUrl } from '@/lib/seo/urls';
import { jsonLdHtml, breadcrumbList } from '@/lib/seo/jsonld';
import { ListingsResultsSkeleton } from '../../listings/listings-results-skeleton';
import { AreaResults } from './area-results';
import { cityAliases } from '@/lib/seo/area-names';
import { clampDescription, fitTitle } from '@/lib/seo/snippet';
import { neighbouringAreas } from '@/lib/seo/area-neighbours';
import { describeArea, formatLkr, getAreaStats } from '@/lib/seo/area-stats';
import { PageNav } from '@/components/navigation/page-nav';
import { AREAS, HOME } from '@/lib/navigation/sections';

import { Tr } from '@/lib/i18n/client';
import { AreaGlanceHeading, AreaHeading, AreaHomeTypes, AreaIntro, AreaName, BedroomLabel } from '@/components/area-copy';
/*
 * `revalidate = 30`, never `force-dynamic`. The eligibility snapshot is already
 * TTL-cached per instance, so force-dynamic would buy no extra freshness while
 * costing this page its prerendered shell — see the performance notes in
 * CLAUDE.md.
 */
export const revalidate = 30;

/*
 * Only areas that currently clear the inventory threshold get prerendered.
 * `dynamicParams` stays true (the default) so a city that crosses the threshold
 * between builds renders on demand rather than 404ing until the next deploy —
 * the page component re-checks eligibility either way.
 */
export async function generateStaticParams(): Promise<Array<{ area: string }>> {
  try {
    const areas = await eligibleAreas();
    return areas.map((a) => ({ area: a.slug }));
  } catch {
    // A build without database access must not fail; these render on demand.
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ area: string }>;
}): Promise<Metadata> {
  const { area: slug } = await params;
  const area = await findEligibleArea(slug);
  if (!area) return { robots: { index: false, follow: false } };

  const where = area.kind === 'district' ? `${area.name} District` : area.name;
  // Longest form that still fits ~60 characters once " | Easy Rent" is added;
  // "Sri Lanka" goes first because every town name here is already Sri Lankan.
  const title = fitTitle([
    `Houses & Apartments for Rent in ${where}, Sri Lanka`,
    `Houses & Apartments for Rent in ${where}`,
    `Houses for Rent in ${where}`,
  ]);
  const count = `${area.listingCount} ${area.listingCount === 1 ? 'rental' : 'rentals'}`;
  // Leads with this area's own facts, so no two area pages share a snippet.
  const facts = describeArea(where, await getAreaStats(area));
  const description = clampDescription(
    (facts || `${count} in ${where}.`) +
      ` Every listing reviewed. Contact owners and agents directly, free of charge.`
  );

  return {
    title,
    description,
    alternates: { canonical: areaUrl(area.name) },
    openGraph: {
      type: 'website',
      title,
      description,
      url: areaUrl(area.name),
      siteName: 'Easy Rent',
      locale: 'en_LK',
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Easy Rent' }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function AreaPage({
  params,
}: {
  params: Promise<{ area: string }>;
}) {
  const { area: slug } = await params;
  const area = await findEligibleArea(slug);

  /*
   * Below the inventory threshold the page does not exist. This is the whole
   * design: an empty "Houses for rent in X" page is thin content, and at scale
   * a set of them is what Google's scaled-content-abuse policy demotes a domain
   * for. Better a 404 than a page that wastes a renter's click.
   */
  if (!area) notFound();

  const siblings = neighbouringAreas(area, await eligibleAreas());
  const where = area.kind === 'district' ? `${area.name} District` : area.name;
  const aliases = cityAliases(area.name);
  const stats = await getAreaStats(area);
  // The most-listed bedroom count is the one most renters here will compare
  // (the same pick describeArea() makes for the meta description).
  const typical = stats ? [...stats.rentByBedrooms].sort((a, b) => b.sampleSize - a.sampleSize)[0] : undefined;

  return (
    <main className="min-h-screen bg-[#F7F4ED]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdHtml(
            breadcrumbList([
              { name: 'Home', path: '/' },
              { name: AREAS.name, path: AREAS.href },
              { name: where, path: areaPath(area.name) },
            ])
          ),
        }}
      />
      <PageNav trail={[HOME, AREAS]} current={<AreaName name={area.name} kind={area.kind} />} meta={<Tr vars={{ n: area.listingCount }}>{area.listingCount === 1 ? '{n} rental' : '{n} rentals'}</Tr>} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-8 md:pt-3">

        <header className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            <AreaHeading name={area.name} kind={area.kind} />
          </h1>
          {/*
            The Sinhala and Tamil names come from the gazetteer, which already
            carries both for every curated town (asserted per-town in
            tests/unit/gazetteer.test.ts). Rendering them is free coverage of
            the same query typed in either script — the way most renters in Sri
            Lanka actually search.
          */}
          {aliases.length > 0 && (
            <p className="text-sm text-slate-500 mb-3" lang="und">
              {aliases.join(' · ')}
            </p>
          )}
          {/*
            Copy rules (.agents/product-marketing.md): never "no commission",
            "deal directly with the owner" or "1–12+ months" — brokers are a
            planned income source and short stays are in scope.
          */}
          <p className="text-slate-600 max-w-3xl">
            <AreaIntro
              where={{ name: area.name, kind: area.kind }}
              listingCount={stats ? stats.listingCount : null}
              leadingType={stats?.leadingType ?? null}
              typical={
                typical ? { bedrooms: typical.bedrooms, rent: formatLkr(typical.medianRent) } : null
              }
            />
          </p>
        </header>

        {stats && (stats.rentByBedrooms.length > 0 || stats.shortTermCount > 0) && (
          <section
            aria-labelledby="area-facts"
            className="mb-8 rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 id="area-facts" className="text-base font-semibold text-slate-900 mb-3">
              <AreaGlanceHeading name={area.name} kind={area.kind} />
            </h2>
            {stats.rentByBedrooms.length > 0 && (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {stats.rentByBedrooms.map((b) => (
                  <div key={b.bedrooms}>
                    <dt className="text-xs uppercase tracking-wide text-slate-500">
                      <BedroomLabel bedrooms={b.bedrooms} />
                    </dt>
                    <dd className="text-lg font-semibold text-slate-900">
                      {formatLkr(b.medianRent)}
                      <span className="text-sm font-normal text-slate-500"><Tr>/mo</Tr></span>
                    </dd>
                    <dd className="text-xs text-slate-500">
                      <Tr vars={{ n: b.sampleSize }}>{'typical, from {n} listings'}</Tr>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {stats.shortTermCount > 0 && (
              <p className="mt-3 text-sm text-slate-600">
                <Tr vars={{ n: stats.shortTermCount }}>
                  {stats.shortTermCount === 1
                    ? '{n} is offered as a short-term rental.'
                    : '{n} are offered as short-term rentals.'}
                </Tr>
              </p>
            )}
            <p className="mt-3 text-xs text-slate-500">
              <Tr>Typical rent is the median asking rent of the live listings here,
              shown only where at least three listings share the bedroom count.</Tr>
            </p>
          </section>
        )}

        <Suspense fallback={<ListingsResultsSkeleton />}>
          <AreaResults area={area} />
        </Suspense>

        {stats && stats.homeTypes.length > 0 && (
          <AreaHomeTypes name={area.name} kind={area.kind} homeTypes={stats.homeTypes} />
        )}

        {siblings.length > 0 && (
          <nav aria-label="Other areas" className="mt-12 border-t border-slate-200 pt-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">
              <Tr>Rentals in other areas</Tr>
            </h2>
            <ul className="flex flex-wrap gap-2">
              {siblings.map((s) => (
                <li key={s.slug}>
                  <Link
                    href={areaPath(s.name)}
                    className="inline-block rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-teal-600 hover:text-teal-700 transition-colors"
                  >
                    {s.name}
                    <span className="ml-1.5 text-slate-400">{s.listingCount}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </main>
  );
}
