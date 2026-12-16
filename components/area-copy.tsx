'use client';

import { useTr } from '@/lib/i18n/client';
import { msg } from '@/lib/i18n/msg';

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
      'Short or long-term rentals from owners and agents, each one reviewed before it goes live, with every contact number verified on WhatsApp. Free to search and free to contact.'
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
