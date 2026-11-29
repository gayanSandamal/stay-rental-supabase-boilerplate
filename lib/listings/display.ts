/**
 * Pure, client-safe display helpers for listing cards and the detail page.
 */

const LABELS: Record<string, string> = {
  mains: 'Mains water',
  tank: 'Tank water',
  borehole: 'Borehole',
  mains_tank: 'Mains + tank',
  mains_borehole: 'Mains + borehole',
  generator: 'Generator',
  solar: 'Solar',
  ups: 'UPS',
  generator_solar: 'Generator + solar',
};

/**
 * Human wording for a stored powerBackup / waterSource value. Cards used to
 * print the raw enum, so renters read "mains_tank". Returns null for empty and
 * for 'none', which is a landlord saying there is nothing to advertise.
 */
export function utilityLabel(value: string | null | undefined): string | null {
  const key = value?.trim().toLowerCase();
  if (!key || key === 'none') return null;
  if (LABELS[key]) return LABELS[key];
  const words = key.replace(/_/g, ' + ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Splits a location so the street can be truncated while the town, which is
 * what a renter scans for, always stays visible. A city already written at the
 * end of the address is not repeated.
 */
export function splitLocation(
  address: string | null | undefined,
  city: string | null | undefined
): { street: string; town: string } {
  const town = city?.trim() ?? '';
  let street = address?.trim() ?? '';
  if (town) {
    const parts = street.split(',').map((p) => p.trim()).filter(Boolean);
    while (parts.length && parts[parts.length - 1].toLowerCase() === town.toLowerCase()) {
      parts.pop();
    }
    street = parts.join(', ');
  }
  return { street, town };
}
