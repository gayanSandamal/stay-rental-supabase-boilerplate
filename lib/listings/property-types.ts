/**
 * Property types the way Sri Lankan renters name them.
 *
 * STORED vs FILTERED. A listing stores one of STORED_PROPERTY_TYPES. The filter
 * offers those plus "upstairs / ground floor", which is a house you rent one
 * floor of, not a type an owner picks.
 *
 * WHY THE FILTER READS THE ADVERT TOO. Until 2026-12-22 only house, apartment
 * and room could be stored, and the intake parser still writes an annex as
 * 'house' and a boarding place as 'room', 'house' or nothing. Matching the
 * column alone, "Annex" would have found none of the 20-odd live annexes. The
 * title and the first lines say what is being let, so they count as well.
 * Nothing is rewritten in the database.
 *
 * Only the OPENING of a description is read: further down, "annex" is as often
 * something the house comes with. The patterns run in Postgres (`~*`) and in
 * JavaScript, so they stay within what both understand.
 */
import { msg } from '@/lib/i18n/msg';

export const STORED_PROPERTY_TYPES = [
  'house',
  'annex',
  'apartment',
  'studio',
  'room',
  'boarding',
] as const;
export type StoredPropertyType = (typeof STORED_PROPERTY_TYPES)[number];

export const FILTER_PROPERTY_TYPES = [...STORED_PROPERTY_TYPES, 'floor'] as const;
export type FilterPropertyType = (typeof FILTER_PROPERTY_TYPES)[number];

const LABELS: Record<FilterPropertyType, string> = {
  house: msg('House'),
  annex: msg('Annex'),
  floor: msg('Upstairs / ground floor'),
  apartment: msg('Apartment'),
  studio: msg('Studio'),
  room: msg('Room'),
  boarding: msg('Boarding'),
};

/** For pickers, in the order renters should meet them. */
export const FILTER_TYPE_OPTIONS = (
  ['house', 'annex', 'floor', 'apartment', 'studio', 'room', 'boarding'] as const
).map((value) => ({ value, label: LABELS[value] }));

export const STORED_TYPE_OPTIONS = STORED_PROPERTY_TYPES.map((value) => ({
  value,
  label: LABELS[value],
}));

export function isStoredPropertyType(value: unknown): value is StoredPropertyType {
  return (STORED_PROPERTY_TYPES as readonly unknown[]).includes(value);
}

/** Label to pass through tr(). An unknown stored value is shown, capitalised. */
export function propertyTypeLabel(value: string): string {
  return LABELS[value as FilterPropertyType] ?? value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * The three broad kinds that area statistics and roundups are written about. An
 * annex is a small house and a boarding place is a room, which is how both were
 * stored before they had names of their own.
 */
export function broadPropertyType(value: string | null | undefined): 'house' | 'apartment' | 'room' | null {
  switch (value?.trim().toLowerCase()) {
    case 'house':
    case 'annex':
      return 'house';
    case 'apartment':
    case 'studio':
      return 'apartment';
    case 'room':
    case 'boarding':
      return 'room';
    default:
      return null;
  }
}

/** How much of the description counts as its opening. */
export const OPENING_CHARS = 250;

const FLOOR = '(upstairs?|up stairs?|(ground|first|second|third|1st|2nd|3rd)[ -]floor)';

/** Case-insensitive. `floor` needs a home beside it: "upstairs bedrooms" is just a big house. */
export const TYPE_TEXT_PATTERNS: Partial<Record<FilterPropertyType, string>> = {
  annex: '(^|[^a-z])ann?ex|ඇනෙක්ස්|ඇනෙක්ස',
  boarding: '(^|[^a-z])(boarding( room| place| space| house| for|$|[^a-z ])|boarding in |bording|hostel)|බෝඩි|නවාතැන්',
  studio: '(^|[^a-z])studio',
  floor: `${FLOOR}[ -]([a-z0-9-]+ ){0,2}(house|unit|home|portion|annex)|උඩුමහල|උඩ තට්ටුව|බිම් මහල`,
};

export function textMatchesType(type: FilterPropertyType, title: string, description?: string | null): boolean {
  const pattern = TYPE_TEXT_PATTERNS[type];
  if (!pattern) return false;
  const re = new RegExp(pattern, 'i');
  return re.test(title) || re.test((description ?? '').slice(0, OPENING_CHARS));
}
