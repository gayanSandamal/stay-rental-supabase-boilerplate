/**
 * The cover slide's attention line, computed from the four homes actually
 * shown. Pure.
 *
 * Every hook is a claim about THESE four homes, so a hook is only offered when
 * it is true of them ("3+ bedrooms" needs all four to have 3+). Among the true
 * ones the slot picks, so consecutive posts of the same area lead differently.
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
  /** Small line above the big one. */
  kicker: string;
  /** The big line on the cover. Short: it must fit one line at ~70px. */
  big: string;
  /** One-sentence English version for the caption. */
  en: string;
  /** One-sentence Sinhala version for the caption. */
  si: string;
}

const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString('en-US')}`;
const ru = (n: number) => `රු. ${Math.round(n).toLocaleString('en-US')}`;

/** Lowest rent, rounded DOWN to the thousand so "from" stays true. */
function floorK(n: number) {
  return Math.floor(n / 1000) * 1000;
}
/** Highest rent, rounded UP to the thousand so "up to" stays true. */
function ceilK(n: number) {
  return Math.ceil(n / 1000) * 1000;
}

export function headlineHooks(slotKey: string, area: RoundupArea, cards: RoundupCard[]): Headline[] {
  const rents = cards.map((c) => c.rent);
  const lo = floorK(Math.min(...rents));
  const hi = ceilK(Math.max(...rents));
  const minBeds = Math.min(...cards.map((c) => c.bedrooms));
  const allHouses = cards.every((c) => c.propertyType.trim().toLowerCase() === 'house');
  const kind = allHouses ? 'Houses' : 'Homes';
  const kicker = `${kind} for rent in ${area.name}`.toUpperCase();
  const evening = slotKey.endsWith('-pm');
  const place = `${area.si} ප්‍රදේශයේ`;

  const hooks: Headline[] = [
    {
      kicker,
      big: `From ${rs(lo)}/month`,
      en: `${kind} for rent in ${area.name} from ${rs(lo)} a month`,
      si: `${place} මසකට ${ru(lo)} සිට කුලියට ගෙවල්`,
    },
    {
      kicker,
      big: `Up to ${rs(hi)}/month`,
      en: `${kind} for rent in ${area.name} up to ${rs(hi)} a month`,
      si: `${place} මසකට ${ru(hi)} දක්වා කුලියට ගෙවල්`,
    },
    {
      kicker: `EASY RENT · ${area.name.toUpperCase()}`,
      big: `${cards.length} homes to rent ${evening ? 'tonight' : 'today'}`,
      en: `${cards.length} homes to rent in ${area.name}, picked for you ${evening ? 'this evening' : 'this morning'}`,
      si: `${place} ${evening ? 'අද සවසට' : 'අද උදෑසනට'} තෝරාගත් කුලී ගෙවල් ${cards.length}ක්`,
    },
  ];
  if (minBeds >= 3) {
    hooks.push({
      kicker,
      big: `${minBeds}+ bedrooms, all ${cards.length}`,
      en: `${minBeds}+ bedroom ${kind.toLowerCase()} for rent in ${area.name}`,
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
