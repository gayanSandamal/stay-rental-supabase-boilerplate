import { NextRequest, NextResponse } from 'next/server';
import { countActiveListings, getUser } from '@/lib/db/queries';
import { isUserPremium, newListingHideHours } from '@/lib/subscription';
import { parseListingFilters } from '@/lib/listings/filter-params';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

/**
 * GET /api/listings/count — how many listings a filter selection would show.
 *
 * Feeds the filter panel's button while a renter is still choosing. Separate
 * from /paginated on purpose: that route records impressions and logs the
 * search as demand, and a half-made selection is neither.
 */
export async function GET(request: NextRequest) {
  const rl = checkRateLimit(getClientIp(request), 'GET', '/api/listings/count');
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);
  try {
    const user = await getUser();
    const count = await countActiveListings({
      ...parseListingFilters(request.nextUrl.searchParams),
      // Set after the parser, from the session, exactly as the results page does.
      excludeExclusive: !isUserPremium(user),
      hideNewListingsHours: newListingHideHours(user),
    });
    return NextResponse.json({ count });
  } catch (error) {
    console.error('[listings/count]', error);
    return NextResponse.json({ error: 'Could not count listings' }, { status: 500 });
  }
}
