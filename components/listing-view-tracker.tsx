'use client';

import { useEffect } from 'react';
import { pushEvent } from '@/lib/analytics/gtm';

/**
 * Fires a POST to record a view when the listing is displayed.
 * Only for active listings (caller should check).
 */
export function ListingViewTracker({ listingId }: { listingId: number }) {
  useEffect(() => {
    // GA4 funnel step 2 (listings -> listing_view -> contact_click).
    pushEvent({ event: 'listing_view', listing_id: listingId });
    fetch(`/api/listings/${listingId}/view`, { method: 'POST' }).catch(() => {
      // Ignore errors - view tracking is non-critical
    });
  }, [listingId]);

  return null;
}
