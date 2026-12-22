'use client';

import Link from 'next/link';
import { useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';
import type { HomeTypeGroup } from '@/lib/seo/area-stats';

/**
 * The sentences on an area page that name the area.
 *
 * They nest one translation inside another ("Colombo District" inside "Houses
 * & Apartments for Rent in …"), which `<Tr vars>` cannot do because its
 * values are plain strings. A client leaf with `useTr()` can, and the page
 * around it stays a prerendered server component.
 *
 * The English sentences match `describeArea()` in lib/seo/area-stats.ts, which
 * still writes the meta description (Google indexes English only).
 */
type Where = { name: string; kind: 'city' | 'district' };

function useWhere({ name, kind }: Where) {
  const tr = useTr();
  return kind === 'district' ? tr('{name} District', { name }) : name;
}

export function AreaHeading(props: Where) {
  const tr = useTr();
  const where = useWhere(props);
  return <>{tr('Houses & Apartments for Rent in {where}', { where })}</>;
}

export function AreaName(props: Where) {
  return <>{useWhere(props)}</>;
}

export function AreaGlanceHeading(props: Where) {
  const tr = useTr();
  const where = useWhere(props);
  return <>{tr('Renting in {where} at a glance', { where })}</>;
}

const LEADING: Record<string, string> = {
  house: msg('{count} of the {n} rentals in {where} are houses.'),
  apartment: msg('{count} of the {n} rentals in {where} are apartments.'),
  room: msg('{count} of the {n} rentals in {where} are rooms.'),
};

export function AreaIntro({
  where: place,
  listingCount,
  leadingType,
  typical,
}: {
  where: Where;
  /** null when the area has no stats yet: then only the standing sentence. */
  listingCount: number | null;
  leadingType: { type: string; count: number } | null;
  typical: { bedrooms: number; rent: string } | null;
}) {
  const tr = useTr();
  const where = useWhere(place);
  const parts: string[] = [];
  if (listingCount === null) {
    // no facts to state
  } else if (leadingType && LEADING[leadingType.type]) {
    parts.push(tr(LEADING[leadingType.type], { count: leadingType.count, n: listingCount, where }));
  } else {
    parts.push(tr('{n} rentals are listed in {where} right now.', { n: listingCount, where }));
  }
  if (typical) {
    parts.push(
      tr('A {beds}-bedroom place typically rents for about {rent} a month.', {
        beds: typical.bedrooms >= 4 ? '4+' : typical.bedrooms,
        rent: typical.rent,
      })
    );
  }
  parts.push(
    tr(
      'Short or long-term rentals from owners and agents, each one reviewed before it goes live. Contact them directly by phone or WhatsApp, free of charge.'
    )
  );
  return <>{parts.join(' ')}</>;
}

/** "2 bedrooms", "4+ bedrooms" — the label over each typical-rent figure. */
export function BedroomLabel({ bedrooms }: { bedrooms: number }) {
  const tr = useTr();
  if (bedrooms >= 4) return <>{tr('4+ bedrooms')}</>;
  return <>{bedrooms === 1 ? tr('1 bedroom') : tr('{n} bedrooms', { n: bedrooms })}</>;
}

/** "12 rentals available in Colombo District" above an area's results. */
export function AreaCount({ count, more, ...place }: Where & { count: number; more: boolean }) {
  const tr = useTr();
  const where = useWhere(place);
  if (more) return <>{tr('{n}+ rentals available in {where}', { n: count, where })}</>;
  return (
    <>
      {count === 1
        ? tr('{n} rental available in {where}', { n: count, where })
        : tr('{n} rentals available in {where}', { n: count, where })}
    </>
  );
}

const TYPE_HEADING: Record<HomeTypeGroup['type'], string> = {
  house: msg('Houses for rent in {where}'),
  annex: msg('Annexes for rent in {where}'),
  apartment: msg('Apartments for rent in {where}'),
  studio: msg('Studios for rent in {where}'),
  room: msg('Rooms for rent in {where}'),
  boarding: msg('Boarding places in {where}'),
};

const BEDROOM_HEADING: Partial<Record<HomeTypeGroup['type'], string>> = {
  house: msg('{beds}-bedroom houses'),
  annex: msg('{beds}-bedroom annexes'),
  apartment: msg('{beds}-bedroom apartments'),
};

/**
 * "Houses for rent in Nugegoda", "2-bedroom houses"… with how many there are
 * and what they typically cost. Only groups with three or more listings arrive.
 */
export function AreaHomeTypes({ homeTypes, ...place }: Where & { homeTypes: HomeTypeGroup[] }) {
  const tr = useTr();
  const where = useWhere(place);
  // /listings filters by city, not district, so a district page has no link to give.
  const href = (type: string, bedrooms?: number) => {
    if (place.kind !== 'city') return null;
    const qs = new URLSearchParams({ city: place.name, propertyType: type });
    if (bedrooms) qs.set('bedrooms', String(bedrooms));
    return `/listings?${qs}`;
  };
  const facts = (count: number, rent: number | null) =>
    [
      tr('{n} listed now', { n: count }),
      ...(rent ? [tr('about {rent} a month', { rent: `LKR ${rent.toLocaleString('en-US')}` })] : []),
    ].join(' · ');
  const label = (text: string, to: string | null) =>
    to ? (
      <Link href={to} className="hover:text-teal-700 hover:underline">
        {text}
      </Link>
    ) : (
      text
    );

  return (
    <section aria-labelledby="area-home-types" className="mt-12 border-t border-slate-200 pt-8">
      <h2 id="area-home-types" className="text-lg font-semibold text-slate-900 mb-4">
        {tr('Homes for rent in {where}, by type', { where })}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {homeTypes.map((g) => (
          <div key={g.type} className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-semibold text-slate-900">
              {label(tr(TYPE_HEADING[g.type], { where }), href(g.type))}
            </h3>
            <p className="text-sm text-slate-500">{facts(g.count, g.medianRent)}</p>
            {g.byBedrooms.length > 0 && (
              <ul className="mt-3 space-y-2">
                {g.byBedrooms.map((b) => (
                  <li key={b.bedrooms} className="text-sm">
                    <span className="font-medium text-slate-800">
                      {label(
                        tr(BEDROOM_HEADING[g.type] ?? '', { beds: b.bedrooms >= 4 ? '4+' : b.bedrooms }),
                        // The filter matches 4 exactly, so "4+" has no honest link.
                        b.bedrooms >= 4 ? null : href(g.type, b.bedrooms)
                      )}
                    </span>
                    <span className="block text-slate-500">{facts(b.count, b.medianRent)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
