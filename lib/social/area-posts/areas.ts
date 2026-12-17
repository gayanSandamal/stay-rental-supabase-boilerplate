/**
 * The areas the twice-daily roundup rotates through, and which slot gets which.
 *
 * Rotation is a pure function of the slot, not stored state: the n-th slot
 * since ROTATION_EPOCH_SLOT gets AREAS[n % length]. A missed run therefore
 * skips an area instead of shifting every later post, and a re-run of the same
 * slot always lands on the same area. The epoch is the first slot the laptop
 * task posted (2026-12-17 evening, Nugegoda), so the server carries on exactly
 * where that left off.
 */

export interface RoundupArea {
  slug: string;
  /** The `/rentals/<page>` area page this roundup links to, when that page exists. */
  page: string;
  /** Headline name. Covers neighbouring towns that share a commute. */
  name: string;
  /** At most two towns — what the cover's big headline uses. Never empty. */
  short: string;
  /** Sinhala headline, for the caption's second line. */
  si: string;
  /** `listings.city` values that count as this area (case-insensitive). */
  cities: string[];
  /** One hashtag, no `#`. */
  tag: string;
}

export const AREAS: RoundupArea[] = [
  {
    slug: 'nugegoda',
    page: 'nugegoda',
    name: 'Nugegoda & Kohuwala',
    short: 'Nugegoda & Kohuwala',
    si: 'නුගේගොඩ සහ කොහුවල',
    cities: ['Nugegoda', 'Kohuwala', 'Mirihana', 'Kirulapone'],
    tag: 'Nugegoda',
  },
  {
    slug: 'maharagama',
    page: 'maharagama',
    name: 'Maharagama, Kottawa & Pannipitiya',
    short: 'Maharagama & Kottawa',
    si: 'මහරගම, කොට්ටාව සහ පන්නිපිටිය',
    cities: ['Maharagama', 'Kottawa', 'Pannipitiya'],
    tag: 'Maharagama',
  },
  {
    slug: 'malabe',
    page: 'malabe',
    name: 'Malabe, Kaduwela & Athurugiriya',
    short: 'Malabe & Kaduwela',
    si: 'මාලඹේ, කඩුවෙල සහ අතුරුගිරිය',
    cities: ['Malabe', 'Kaduwela', 'Athurugiriya', 'මාලඹේ'],
    tag: 'Malabe',
  },
  {
    slug: 'colombo',
    page: 'dehiwala',
    name: 'Colombo to Moratuwa',
    short: 'Colombo to Moratuwa',
    si: 'කොළඹ සිට මොරටුව දක්වා',
    cities: [
      'Colombo',
      'Colombo 2',
      'Colombo 3',
      'Colombo 4',
      'Colombo 5',
      'Colombo 6',
      'Colombo 7',
      'Dehiwala',
      'Mount Lavinia',
      'Moratuwa',
      'Ratmalana',
      'Thimbirigasyaya',
      'Wellawatte',
    ],
    tag: 'Colombo',
  },
  {
    slug: 'boralesgamuwa',
    page: 'boralesgamuwa',
    name: 'Boralesgamuwa & Piliyandala',
    short: 'Boralesgamuwa & Piliyandala',
    si: 'බොරලැස්ගමුව සහ පිළියන්දල',
    cities: ['Boralesgamuwa', 'Piliyandala', 'Kesbewa'],
    tag: 'Boralesgamuwa',
  },
  {
    slug: 'battaramulla',
    page: 'battaramulla',
    name: 'Battaramulla, Rajagiriya & Thalawathugoda',
    short: 'Battaramulla & Rajagiriya',
    si: 'බත්තරමුල්ල, රාජගිරිය සහ තලවතුගොඩ',
    cities: ['Battaramulla', 'Rajagiriya', 'Thalawathugoda', 'Sri Jayawardenepura Kotte', 'Pita Kotte'],
    tag: 'Battaramulla',
  },
];

/** Sri Lanka has no DST, so a fixed offset is exact. */
const COLOMBO_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;

export type SlotPart = 'am' | 'pm';

/** `2026-12-18-am`. Mornings post at 06:30, evenings at 17:30, Colombo time. */
export function slotKeyFor(now: Date): string {
  const local = new Date(now.getTime() + COLOMBO_OFFSET_MS);
  const day = local.toISOString().slice(0, 10);
  return `${day}-${local.getUTCHours() < 12 ? 'am' : 'pm'}`;
}

const SLOT_RE = /^(\d{4}-\d{2}-\d{2})-(am|pm)$/;

export function isSlotKey(value: string): boolean {
  const m = SLOT_RE.exec(value);
  return Boolean(m && !Number.isNaN(Date.parse(`${m[1]}T00:00:00Z`)));
}

/** Slots since 1970-01-01 am. Strictly increasing, two per day. */
export function slotIndex(slotKey: string): number {
  const m = SLOT_RE.exec(slotKey);
  if (!m) throw new Error(`Not a slot key: ${slotKey}`);
  const days = Math.floor(Date.parse(`${m[1]}T00:00:00Z`) / 86_400_000);
  return days * 2 + (m[2] === 'pm' ? 1 : 0);
}

const ROTATION_EPOCH_SLOT = '2026-12-17-pm';

/** Every area, starting with the one this slot is due, in rotation order. */
export function areasInOrderFor(slotKey: string): RoundupArea[] {
  const n = slotIndex(slotKey) - slotIndex(ROTATION_EPOCH_SLOT);
  const start = ((n % AREAS.length) + AREAS.length) % AREAS.length;
  return [...AREAS.slice(start), ...AREAS.slice(0, start)];
}

/** Which of the collage layouts a slot uses — the cycle is offset from the area cycle. */
export const LAYOUT_COUNT = 3;
export function layoutFor(slotKey: string): number {
  const i = slotIndex(slotKey);
  // Plain `i % 3` would pin each area to one layout forever (6 is a multiple
  // of 3); the extra step per full rotation moves every area on to the next.
  return (i + Math.floor(i / AREAS.length)) % LAYOUT_COUNT;
}

/** The slot key for a slotIndex — its inverse. */
export function slotKeyAt(index: number): string {
  const day = new Date(Math.floor(index / 2) * 86_400_000).toISOString().slice(0, 10);
  return `${day}-${index % 2 === 0 ? 'am' : 'pm'}`;
}

/** The `count` slots after this one, in order. */
export function nextSlotKeys(slotKey: string, count: number): string[] {
  const i = slotIndex(slotKey);
  return Array.from({ length: count }, (_, k) => slotKeyAt(i + k + 1));
}
