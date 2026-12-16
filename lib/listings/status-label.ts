import { msg } from '@/lib/i18n/msg';

/**
 * Display label for a `listing_status` value. English is the message key, so
 * render the result through `<Tr>` to get the Sinhala form.
 */
const STATUS_LABELS: Record<string, string> = {
  pending: msg('Pending review'),
  active: msg('Active'),
  rented: msg('Rented'),
  archived: msg('Archived'),
  rejected: msg('Rejected'),
  expired: msg('Expired'),
};

export function listingStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}
