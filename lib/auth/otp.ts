/**
 * One-time codes for phone auth: WhatsApp/SMS sign-up and sign-in, linking a
 * number to an existing account, the bot proving a number that already
 * belongs to an SMS account, and passwordless delete-account confirmation.
 *
 * This is NOT lib/auth/phone-verification.ts. That module proves a contact
 * number added through the website by having the landlord message us on
 * WhatsApp — the inbound SENDER id is the proof, and the code is only a
 * correlation token. Here the CODE ITSELF is the proof (an SMS gateway or a
 * WhatsApp Authentication template delivers it to a number nobody has
 * messaged us from yet), so it has to be hashed like a real credential:
 * HMAC-SHA256 with a server secret, not a bare sha256. A plain sha256 of six
 * digits is a million-entry table anyone can build in seconds; a database
 * leak would otherwise hand over every live code outright.
 *
 * `purpose` deliberately does not distinguish sign-up from sign-in under
 * 'auth' — the code decides which it was at verify time — so the SEND reply
 * can never leak whether a number already has an account (see
 * lib/auth/phone-identity.ts).
 *
 * Throttling lives here, in Postgres, not in lib/rate-limit.ts: that limiter
 * is per-instance and resets on every deploy, which is not a defensible
 * ceiling on how many SMS a number — or an attacker — can trigger us to pay
 * for and send.
 */

import crypto from 'node:crypto';
import { and, desc, eq, gte, isNull, lt, or } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { authChallenges } from '@/lib/db/schema';
import { logAudit } from '@/lib/db/audit-logger';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

/** Per target_phone, independent of purpose — a number can only answer one code at a time. */
const SEND_LIMITS = {
  perMinuteMs: 60 * 1000,
  perMinute: 1,
  perHourMs: 60 * 60 * 1000,
  perHour: 5,
  perDayMs: 24 * 60 * 60 * 1000,
  perDay: 10,
};

export type OtpPurpose = 'auth' | 'link_whatsapp' | 'link_mobile' | 'bot_link' | 'delete_account';
export type OtpChannel = 'whatsapp' | 'sms';

let warnedMissingSecret = false;

/**
 * Degrades like VIEW_HASH_SALT (lib/analytics/visitor-hash.ts) in every
 * environment but production, where it refuses outright: an unsalted view
 * count is merely less private, but an unkeyed OTP hash is a bare sha256 an
 * attacker can brute-force offline from a single leaked row.
 */
function hmacSecret(): string {
  const configured = process.env.OTP_HMAC_SECRET;
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      '[otp] OTP_HMAC_SECRET is not set — refusing to mint or verify codes in production.'
    );
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true;
    console.warn(
      '[otp] OTP_HMAC_SECRET is not set — using an insecure fixed dev key. ' +
        'Codes still expire and are attempt-limited; never deploy this unset.'
    );
  }
  return 'dev-only-insecure-otp-secret';
}

/**
 * Numeric, unlike phone-verification.ts's unambiguous letter/digit alphabet.
 * That code is read off one screen and retyped on another by a human; this
 * one is delivered by an SMS gateway or a WhatsApp Authentication template,
 * both of which assume — and in the WhatsApp case require — a plain numeric
 * OTP for the copy-code/autofill button to work.
 */
export function generateOtp(): string {
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += crypto.randomInt(10).toString();
  }
  return out;
}

/**
 * Bound to targetPhone + purpose, not just the code: without that, a code
 * minted for one number or purpose could redeem an unrelated challenge on the
 * vanishingly unlikely event two hashes ever collided.
 */
export function hashOtp(code: string, targetPhone: string, purpose: OtpPurpose): string {
  return crypto
    .createHmac('sha256', hmacSecret())
    .update(`${code}:${targetPhone}:${purpose}`)
    .digest('hex');
}

export type ThrottleFailure = 'per_minute' | 'per_hour' | 'per_day';

/** Call before minting. Counts every purpose together — one number, one budget. */
export async function checkSendThrottle(
  targetPhone: string
): Promise<{ ok: true } | { ok: false; reason: ThrottleFailure; retryAt: Date }> {
  const now = Date.now();
  const rows = await db.query.authChallenges.findMany({
    where: and(
      eq(authChallenges.targetPhone, targetPhone),
      gte(authChallenges.createdAt, new Date(now - SEND_LIMITS.perDayMs))
    ),
    orderBy: [desc(authChallenges.createdAt)],
  });

  const perMinute = rows.filter((r) => r.createdAt.getTime() > now - SEND_LIMITS.perMinuteMs);
  if (perMinute.length >= SEND_LIMITS.perMinute) {
    return {
      ok: false,
      reason: 'per_minute',
      retryAt: new Date(perMinute[0].createdAt.getTime() + SEND_LIMITS.perMinuteMs),
    };
  }

  const perHour = rows.filter((r) => r.createdAt.getTime() > now - SEND_LIMITS.perHourMs);
  if (perHour.length >= SEND_LIMITS.perHour) {
    return {
      ok: false,
      reason: 'per_hour',
      retryAt: new Date(perHour[perHour.length - 1].createdAt.getTime() + SEND_LIMITS.perHourMs),
    };
  }

  if (rows.length >= SEND_LIMITS.perDay) {
    return {
      ok: false,
      reason: 'per_day',
      retryAt: new Date(rows[rows.length - 1].createdAt.getTime() + SEND_LIMITS.perDayMs),
    };
  }

  return { ok: true };
}

export interface MintedOtp {
  id: number;
  code: string;
  expiresAt: Date;
}

/**
 * Create a fresh challenge. Any live (unconsumed) challenge for the same
 * number+purpose is superseded first — the resend button a person mashes must
 * not leave several valid codes standing at once.
 *
 * Caller's responsibility: run checkSendThrottle first. Minting itself is
 * unconditional so the bot-link and delete-account paths, which mint on a
 * server-decided trigger rather than a person's own click, are not blocked by
 * a limit meant for repeated manual sends.
 */
export async function mintOtp(args: {
  purpose: OtpPurpose;
  channel: OtpChannel;
  targetPhone: string;
  userId?: number | null;
  ipAddress?: string | null;
}): Promise<MintedOtp> {
  const code = generateOtp();
  const codeHash = hashOtp(code, args.targetPhone, args.purpose);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await db
    .update(authChallenges)
    .set({ consumedAt: new Date() })
    .where(
      and(
        eq(authChallenges.targetPhone, args.targetPhone),
        eq(authChallenges.purpose, args.purpose),
        isNull(authChallenges.consumedAt)
      )
    );

  const [row] = await db
    .insert(authChallenges)
    .values({
      purpose: args.purpose,
      channel: args.channel,
      targetPhone: args.targetPhone,
      userId: args.userId ?? null,
      codeHash,
      expiresAt,
      ipAddress: args.ipAddress ?? null,
    })
    .returning();

  await logAudit({
    action: 'otp_sent',
    entityType: 'user',
    entityId: args.userId ?? undefined,
    userId: args.userId ?? undefined,
    metadata: { purpose: args.purpose, channel: args.channel, targetPhone: args.targetPhone },
    ipAddress: args.ipAddress ?? undefined,
  });

  return { id: row.id, code, expiresAt };
}

/** Stamp delivery outcome once the channel adapter (or a later webhook) knows it. */
export async function recordDelivery(
  challengeId: number,
  args: { wamid?: string | null; status?: string | null; error?: string | null }
): Promise<void> {
  await db
    .update(authChallenges)
    .set({
      wamid: args.wamid ?? undefined,
      deliveryStatus: args.status ?? undefined,
      deliveryError: args.error ?? undefined,
    })
    .where(eq(authChallenges.id, challengeId));
}

export type VerifyFailure =
  | 'not_found'
  | 'expired'
  | 'already_used'
  | 'too_many_attempts'
  | 'wrong_code';

export interface VerifiedOtp {
  challengeId: number;
  purpose: OtpPurpose;
  channel: OtpChannel;
  targetPhone: string;
  userId: number | null;
}

/**
 * Redeem a code.
 *
 * Looked up by (targetPhone, purpose, unconsumed) FIRST, then the submitted
 * code is compared against the stored hash — NOT the other way round. A
 * lookup keyed on hash-of-submitted-code can only ever find a row when the
 * guess is already correct, so a wrong guess would match nothing, `attempts`
 * would never increment, and the 1,000,000-value numeric space (weaker than
 * phone-verification.ts's 30^6 letter code, because it has to fit an SMS/
 * WhatsApp OTP convention) would be free to brute-force. Keying on the
 * account instead is what lets a wrong guess still burn an attempt.
 */
export async function verifyOtp(args: {
  code: string;
  targetPhone: string;
  purpose: OtpPurpose;
}): Promise<{ ok: true; value: VerifiedOtp } | { ok: false; reason: VerifyFailure }> {
  const row = await db.query.authChallenges.findFirst({
    where: and(
      eq(authChallenges.targetPhone, args.targetPhone),
      eq(authChallenges.purpose, args.purpose)
    ),
    orderBy: [desc(authChallenges.createdAt)],
  });

  if (!row) return { ok: false, reason: 'not_found' };
  if (row.consumedAt) return { ok: false, reason: 'already_used' };
  if (row.expiresAt.getTime() < Date.now()) return { ok: false, reason: 'expired' };
  if (row.attempts >= MAX_OTP_ATTEMPTS) return { ok: false, reason: 'too_many_attempts' };

  const submittedHash = hashOtp(args.code, args.targetPhone, args.purpose);
  if (submittedHash !== row.codeHash) {
    await db
      .update(authChallenges)
      .set({ attempts: row.attempts + 1 })
      .where(eq(authChallenges.id, row.id));
    await logAudit({
      action: 'otp_failed',
      entityType: 'user',
      entityId: row.userId ?? undefined,
      userId: row.userId ?? undefined,
      metadata: { purpose: row.purpose, channel: row.channel, attempts: row.attempts + 1 },
    });
    return { ok: false, reason: 'wrong_code' };
  }

  await db
    .update(authChallenges)
    .set({ consumedAt: new Date() })
    .where(eq(authChallenges.id, row.id));

  await logAudit({
    action: 'otp_verified',
    entityType: 'user',
    entityId: row.userId ?? undefined,
    userId: row.userId ?? undefined,
    metadata: { purpose: row.purpose, channel: row.channel, targetPhone: row.targetPhone },
  });

  return {
    ok: true,
    value: {
      challengeId: row.id,
      purpose: row.purpose as OtpPurpose,
      channel: row.channel as OtpChannel,
      targetPhone: row.targetPhone,
      userId: row.userId,
    },
  };
}

/** Is there a live, unconsumed challenge for this number+purpose? Drives UI state (resend timers). */
export async function hasPendingOtp(targetPhone: string, purpose: OtpPurpose): Promise<boolean> {
  const row = await db.query.authChallenges.findFirst({
    where: and(
      eq(authChallenges.targetPhone, targetPhone),
      eq(authChallenges.purpose, purpose),
      isNull(authChallenges.consumedAt)
    ),
  });
  return Boolean(row && row.expiresAt.getTime() > Date.now());
}

/** Housekeeping for the cron: drop challenges long past useful life. */
export async function purgeDeadChallenges(): Promise<number> {
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const deleted = await db
    .delete(authChallenges)
    .where(or(lt(authChallenges.expiresAt, cutoff), lt(authChallenges.consumedAt, cutoff)))
    .returning({ id: authChallenges.id });
  return deleted.length;
}
