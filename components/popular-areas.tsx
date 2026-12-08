import Link from 'next/link';
import { MapPin } from 'lucide-react';
import { eligibleAreas } from '@/lib/seo/area-eligibility';
import { areaPath } from '@/lib/seo/urls';
import { cityAliases } from '@/lib/seo/area-names';

/**
 * "Rentals by area" on the homepage.
 *
 * The homepage linked to /listings and three noindexed ?type= filters, and to
 * no area page at all — so /rentals/<town>, the pages built to rank for
 * "houses for rent in <town>", received no link from the strongest URL on the
 * site. This block is that link.
 *
 * Only areas that currently have a page are listed (the same gate as the
 * sitemap), so nothing here can 404. With no eligible area it renders nothing.
 *
 * ── It must render AFTER TrustSignals' queries ─────────────────────────────
 * `eligibleAreas()` can hit the database on a cold snapshot, and the homepage
 * already queries inside TrustSignals. Two sibling Suspense children would run
 * those concurrently on the `max: 1` pool — the wedge from commit a3ac4f9. So
 * the homepage passes this in as TrustSignals' child: React renders a server
 * component's children only once the parent has returned, i.e. after its awaits.
 */
export async function PopularAreas() {
  const areas = (await eligibleAreas()).slice(0, 12);
  if (areas.length === 0) return null;

  return (
    <section className="bg-[#F7F4ED] py-14 border-b border-gray-100" aria-labelledby="popular-areas-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 id="popular-areas-heading" className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
          Houses &amp; apartments for rent by area
        </h2>
        <p className="text-slate-600 mb-8">Browse live rentals in the towns renters search most.</p>
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {areas.map((area) => {
            const aliases = cityAliases(area.name);
            return (
              <li key={area.slug}>
                <Link
                  href={areaPath(area.name)}
                  className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-600 transition-colors"
                >
                  <MapPin className="h-4 w-4 mt-1 shrink-0 text-teal-700" />
                  <span>
                    <span className="block font-medium text-slate-900">Rentals in {area.name}</span>
                    {aliases.length > 0 && (
                      <span className="block text-xs text-slate-400" lang="und">
                        {aliases.join(' · ')}
                      </span>
                    )}
                    <span className="block text-sm text-slate-500">
                      {area.listingCount} {area.listingCount === 1 ? 'rental' : 'rentals'}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <Link href="/rentals" className="inline-block mt-6 text-sm font-semibold text-teal-700 hover:text-teal-800">
          See all areas →
        </Link>
      </div>
    </section>
  );
}
