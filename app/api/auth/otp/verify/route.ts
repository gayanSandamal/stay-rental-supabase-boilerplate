import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { normalizePhone, isSriLankanMobile } from '@/lib/auth/phone-verification';
import { verifyOtp } from '@/lib/auth/otp';
import { resolveMobileAuth, createMobileAccount } from '@/lib/auth/phone-identity';
import { alreadySignedInAs, signOutLocal, bridgeSession } from '@/lib/auth/session-bridge';
import { db } from '@/lib/db/drizzle';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

/** Same role→destination rule as signIn in app/(login)/actions.ts. */
function redirectForRole(role: string | undefined): string {
  return role === 'ops' || role === 'admin' || role === 'landlord' ? '/dashboard' : '/listings';
}

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  phone: z.string().min(7).max(20),
  code: z.string().min(4).max(10),
});

const VERIFY_ERRORS: Record<string, string> = {
  not_found: 'Enter the code we sent, or request a new one.',
  already_used: 'That code has already been used. Please request a new one.',
  expired: 'That code has expired. Please request a new one.',
  too_many_attempts: 'Too many incorrect attempts. Please request a new code.',
  wrong_code: 'That code is incorrect. Please try again.',
};

/**
 * Verify a code sent by /api/auth/otp/send and either sign the person into
 * their existing account or create a new one.
 *
 * WHICH OF THOSE HAPPENS IS DECIDED HERE, not at send time — see
 * lib/auth/phone-identity.ts's resolveMobileAuth for the three outcomes
 * (login / use_whatsapp / new) and why a number that already verifies someone
 * else's WhatsApp identity is redirected rather than absorbed or logged in
 * over the weaker channel.
 */
export async function POST(request: NextRequest) {
  await loadFeatureFlags();
  if (!isFeatureEnabled('enableSmsAuth')) {
    return NextResponse.json({ error: 'Phone sign-in is unavailable right now' }, { status: 409 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(ip, 'POST', '/api/auth/otp/verify');
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const e164 = normalizePhone(parsed.data.phone);
  if (!e164 || !isSriLankanMobile(e164)) {
    return NextResponse.json({ error: 'Invalid phone number' }, { status: 400 });
  }

  const verified = await verifyOtp({ code: parsed.data.code, targetPhone: e164, purpose: 'auth' });
  if (!verified.ok) {
    return NextResponse.json(
      { error: VERIFY_ERRORS[verified.reason] ?? 'Could not verify that code.' },
      { status: 400 }
    );
  }

  const resolution = await resolveMobileAuth(e164);

  if (resolution.kind === 'banned') {
    return NextResponse.json({ error: 'This account has been suspended.' }, { status: 403 });
  }

  if (resolution.kind === 'use_whatsapp') {
    // The code proved they hold the number, so telling them it belongs to a
    // WhatsApp account leaks nothing they didn't just demonstrate themselves.
    return NextResponse.json(
      {
        error:
          'This number already has an Easy Rent account verified over WhatsApp. Please continue with WhatsApp instead.',
        useWhatsApp: true,
      },
      { status: 409 }
    );
  }

  if (resolution.kind === 'new') {
    if (!isFeatureEnabled('enablePhoneSignUp')) {
      return NextResponse.json(
        { error: 'New sign-ups by phone are paused right now. Please try again later.' },
        { status: 409 }
      );
    }
    const created = await createMobileAccount(e164);
    if (!created) {
      return NextResponse.json(
        { error: 'Could not create your account. Please try again.' },
        { status: 500 }
      );
    }
    const bridged = await bridgeSession(created.email);
    if (!bridged.ok) {
      return NextResponse.json({ error: 'Signed up, but could not start your session. Please sign in.' }, { status: 500 });
    }
    // A tenant with no name yet — the sign-up screen collects it next, while
    // already inside a live session (app/api/auth/name/route.ts uses getUser()).
    return NextResponse.json({ status: 'needs_name', redirect: '/listings' });
  }

  // resolution.kind === 'login'
  if (!(resolution.authUserId && (await alreadySignedInAs(resolution.authUserId)))) {
    await signOutLocal();
    const bridged = await bridgeSession(resolution.email);
    if (!bridged.ok) {
      return NextResponse.json({ error: 'Could not start your session. Please try again.' }, { status: 500 });
    }
  }
  // Re-read the role: a mobile account created as 'tenant' may since have been
  // auto-upgraded to 'landlord' on their first listing (app/api/listings
  // route.ts), and a returning landlord belongs on /dashboard, not /listings.
  const account = await db.query.users.findFirst({
    where: eq(users.id, resolution.userId),
    columns: { role: true },
  });
  return NextResponse.json({ status: 'signed_in', redirect: redirectForRole(account?.role) });
}
