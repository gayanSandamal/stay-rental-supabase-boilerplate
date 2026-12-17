/**
 * The cover slide's big headline, computed from the four homes actually
 * shown. Pure.
 *
 * Shape: "<Houses|Homes> for rent in <AREA> <hook>" — the area is ALWAYS in
 * the big line (owner, 2026-12-18: "the area should be in the highlight as
 * bold text"), and the renderer colours it as the highlight. Long areas use
 * `area.short` (at most two towns), never nothing.
 *
 * Every hook is a claim about THESE four homes, so a hook is only offered when
 * it is true of them. Among the true ones the slot picks, so consecutive posts
 * of the same area lead differently.
 *
 * The image is English only: satori has no complex-script shaping, so Sinhala
 * vowel signs render in the wrong place (checked 2026-12-18). The Sinhala
 * version leads the caption instead.
 *
 * Copy rules: no "affordable", "budget", "cheap", "100% free", "no commission",
 * "no brokers", "direct from owner". Never "new" either — a listing in the
 * roundup can be weeks old.
 */

import { slotIndex } from './areas';
import type { RoundupArea } from './areas';
import type { RoundupCard } from './pick';

export interface Headline {
  /** The big line in three parts; `area` is drawn in the highlight colour. */
  before: string;
  area: string;
  after: string;
  /** One-sentence English version for the caption (full area name). */
  en: string;
  /** One-sentence Sinhala version for the caption (full area name). */
  si: string;
}

export function bigLine(h: Pick<Headline, 'before' | 'area' | 'after'>): string {
  return `${h.before}${h.area}${h.after}`;
}

const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-US')}`;
const ru = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;

/** Lowest rent, rounded DOWN to the thousand so "from" stays true. */
function floorK(n: number) {
  return Math.floor(n / 1000) * 1000;
}

/**
 * The smallest round figure strictly ABOVE the highest rent, so "under" stays
 * true: 80,000 → 90,000; 299,999 → 300,000; 300,000 → 325,000.
 */
export function roundAbove(n: number): number {
  const step = n < 100_000 ? 10_000 : n < 500_000 ? 25_000 : 50_000;
  return (Math.floor(n / step) + 1) * step;
}

export function headlineHooks(slotKey: string, area: RoundupArea, cards: RoundupCard[]): Headline[] {
  const rents = cards.map((c) => c.rent);
  const lo = floorK(Math.min(...rents));
  const under = roundAbove(Math.max(...rents));
  const minBeds = Math.min(...cards.map((c) => c.bedrooms));
  const allHouses = cards.every((c) => c.propertyType.trim().toLowerCase() === 'house');
  const kind = allHouses ? 'Houses' : 'Homes';
  const lower = kind.toLowerCase();
  const evening = slotKey.endsWith('-pm');
  const place = `${area.si} ප්‍රදේශයේ`;
  const lead = `${kind} for rent in `;

  const hooks: Headline[] = [
    {
      before: lead,
      area: area.short,
      after: ` under ${rs(under)}`,
      en: `${kind} for rent in ${area.name} under ${rs(under)} a month`,
      si: `${place} මසකට ${ru(under)} ට අඩුවෙන් කුලියට ගෙවල්`,
    },
    {
      before: lead,
      area: area.short,
      after: ` from ${rs(lo)}/month`,
      en: `${kind} for rent in ${area.name} from ${rs(lo)} a month`,
      si: `${place} මසකට ${ru(lo)} සිට කුලියට ගෙවල්`,
    },
    {
      before: lead,
      area: area.short,
      after: evening ? ', picked this evening' : ', picked this morning',
      en: `${kind} for rent in ${area.name}, picked for you ${evening ? 'this evening' : 'this morning'}`,
      si: `${place} ${evening ? 'අද සවසට' : 'අද උදෑසනට'} තෝරාගත් කුලී ගෙවල්`,
    },
  ];
  if (minBeds >= 3) {
    hooks.push({
      before: `${minBeds}+ bedroom ${lower} for rent in `,
      area: area.short,
      after: '',
      en: `${minBeds}+ bedroom ${lower} for rent in ${area.name}`,
      si: `${place} කාමර ${minBeds}ක් හෝ වැඩි කුලී ගෙවල්`,
    });
  }
  return hooks;
}

/** The hook this slot leads with. Rotates by slot so an area rarely repeats one. */
export function headlineFor(slotKey: string, area: RoundupArea, cards: RoundupCard[]): Headline {
  const hooks = headlineHooks(slotKey, area, cards);
  // Areas come round every 6 slots; dividing by 6 moves each visit on a hook.
  const i = slotIndex(slotKey);
  return hooks[(i + Math.floor(i / 6)) % hooks.length];
}
