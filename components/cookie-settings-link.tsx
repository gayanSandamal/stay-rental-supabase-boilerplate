'use client';

import { openConsentSettings } from '@/lib/analytics/consent';
import { Tr } from '@/lib/i18n/client';

/** Footer link that reopens the cookie banner, so consent can be withdrawn. */
export function CookieSettingsLink({ className }: { className?: string }) {
  return (
    <button type="button" onClick={openConsentSettings} className={className}>
      <Tr>{'Cookie settings'}</Tr>
    </button>
  );
}
