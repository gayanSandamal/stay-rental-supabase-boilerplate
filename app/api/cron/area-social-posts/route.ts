import { NextRequest, NextResponse } from 'next/server';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { isSlotKey, slotKeyFor } from '@/lib/social/area-posts/areas';

/**
 * Twice-daily area roundup to the Facebook Page and Instagram.
 *
 * pg_cron calls this at 01:00 and 12:00 UTC (06:30 and 17:30 in Colombo) to
 * post, and again at :30 to retry a slot that failed or half-posted. The slot
 * is derived from the clock, so the retry lands on the same slot; a slot that
 * already posted returns `skipped`. `?slot=YYYY-MM-DD-am|pm` overrides it for
 * a manual run (still behind CRON_SECRET). `&prepare=1` only picks that
 * slot's listings (status 'prepared') and publishes nothing; `&force=1` re-picks
 * a slot that is still 'prepared' and has published nothing.
 *
 * With `areaPostTikTokDrafts` on, the same run also puts the carousel in the
 * TikTok inbox as a draft for the owner to post from their phone.
 *
 * Responds 500 when a slot or its TikTok draft fails, so `pnpm cron:setup-supabase --status`
 * shows it.
 */
export const dynamic = 'force-dynamic';
// Instagram polls each container for up to 20s, and the collage render is a
// few seconds on a cold instance.
//
// 300, the most Hobby allows. At 120 a normal run took 100-118s, and the ones
// that ran over were killed after posting but before the post ids were saved,
// so the :30 retry posted the same carousel again (five times, 2026-12-23 to
// 12-29).
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await loadFeatureFlags();
  if (!isFeatureEnabled('enableAreaSocialPosts')) {
    return NextResponse.json({ ok: true, skipped: 'flag off' });
  }

  const requested = request.nextUrl.searchParams.get('slot');
  if (requested !== null && !isSlotKey(requested)) {
    return NextResponse.json({ error: 'slot must look like 2026-12-18-am' }, { status: 400 });
  }
  const slotKey = requested ?? slotKeyFor(new Date());

  try {
    const { runAreaRoundup, prepareSlot } = await import('@/lib/social/area-posts/run');
    if (request.nextUrl.searchParams.get('prepare') === '1') {
      const force = request.nextUrl.searchParams.get('force') === '1';
      return NextResponse.json({ ok: true, slotKey, prepared: await prepareSlot(slotKey, { force, deadline: Date.now() + 240_000 }) });
    }
    const outcome = await runAreaRoundup(slotKey);
    const failed = outcome.status === 'failed' || outcome.tiktokDraft?.status === 'failed';
    return NextResponse.json({ ok: !failed, ...outcome }, { status: failed ? 500 : 200 });
  } catch (err) {
    console.error('[cron/area-social-posts] failed', err);
    return NextResponse.json(
      { ok: false, slotKey, error: err instanceof Error ? err.message : 'area roundup failed' },
      { status: 500 }
    );
  }
}
