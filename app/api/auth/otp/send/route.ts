import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isFeatureEnabled } from '@/lib/feature-flags';
import { loadFeatureFlags } from '@/lib/feature-flags-store';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { normalizePhone, isSriLankanMobile } from '@/lib/auth/phone-verification';
import { mintOtp, checkSendThrottle } from '@/lib/auth/otp';
import { sendSms } from '@/lib/sms/send';

export const dynamic = 'force-dynamic';

/**
 * Send a sign-up/sign-in code to a mobile number.
 *
 * ENUMERATION SAFETY IS THE WHOLE CONTRACT HERE: this route never looks up
 * whether the number already has an account, and the response is identical
 * either way. Whether this is a sign-up or a sign-in is decided in /verify,
 * after the code has proven possession — see lib/auth/phone-identity.ts.
 *
 * Only 'sms' is wired today. WhatsApp codes (enableWhatsAppOtpAuth) need an
 * approved Meta Authentication template before there is anything to send —
 * see the plan's Phase 6 — so that branch is intentionally absent rather than
 * present and silently no-op-ing.
 */
const bodySchema = z.object({
  channel: z.literal('sms'),
  phone: z.string().min(7).max(20),
});

export async function POST(request: NextRequest) {
  await loadFeatureFlags();
  if (!isFeatureEnabled('enableSmsAuth')) {
    return NextResponse.json({ error: 'Phone sign-in is unavailable right now' }, { status: 409 });
  }
  // enablePhoneSignUp is NOT checked here on purpose: this route can't yet
  // tell a sign-up from a sign-in (that's decided in /verify, after the code
  // proves possession), and pausing sign-up must never also lock out an
  // existing phone account trying to log back in. /verify checks it only on
  // the branch that would actually create a new account.

  const ip = getClientIp(request);
  const rl = checkRateLimit(ip, 'POST', '/api/auth/otp/send');
  if (!rl.allowed) return rateLimitResponse(rl.resetAt);

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }

  const e164 = normalizePhone(parsed.data.phone);
  if (!e164 || !isSriLankanMobile(e164)) {
    return NextResponse.json(
      { error: 'Enter a Sri Lankan mobile number, e.g. 077 123 4567' },
      { status: 400 }
    );
  }

  const throttle = await checkSendThrottle(e164);
  if (!throttle.ok) {
    return NextResponse.json(
      { error: 'Too many codes requested for this number. Please try again later.' },
      { status: 429 }
    );
  }

  const minted = await mintOtp({ purpose: 'auth', channel: 'sms', targetPhone: e164, ipAddress: ip });
  const sent = await sendSms(e164, `${minted.code} is your Easy Rent verification code. It expires in 10 minutes.`);

  if (!sent.ok) {
    return NextResponse.json(
      { error: 'Could not send the code. Please try again in a moment.' },
      { status: 502 }
    );
  }

  // Deliberately no `isNewAccount` / `exists` field — see the enumeration note
  // above. The client always shows the same "enter the code we sent" screen.
  return NextResponse.json({ ok: true, expiresInSeconds: 600 });
}
