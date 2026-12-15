/**
 * Accounts reached by proving a MOBILE number via SMS code, and the collision
 * rules between that identity and the existing WhatsApp one.
 *
 * WHY THIS IS NOT landlord-identity.ts: that module's identity is
 * `users.wa_phone`, proven by Meta because the sender messaged us — the
 * platform's source of truth for "this account is verified" (see CLAUDE.md).
 * `users.mobile_phone` here is proven only that a SIM answered a gateway SMS,
 * which in Sri Lanka gets reissued to a new owner. The two must never be
 * treated as equally strong, so this module never sets `wa_phone_verified_at`
 * and the "verified" badge (components/verification-badges.tsx) never reads
 * `mobile_phone_verified_at`.
 *
 * COLLISION RULE (decision, 2026-09-17): a mobile number that is already
 * someone's verified WhatsApp identity is not silently absorbed and not
 * silently allowed to sign in over the weaker channel — the person is sent to
 * "Continue with WhatsApp" instead. Genuine cross-account collisions
 * discovered while LINKING a number to an already-signed-in account are
 * refused outright, with the merge left to ops (see the linking routes).
 */

import crypto from 'node:crypto';
import { and, eq, isNull, sql } from 'drizzle-orm';
import { db } from '@/lib/db/drizzle';
import { users } from '@/lib/db/schema';
import { getSupabaseAdmin } from '@/lib/supabase';
import { logAudit } from '@/lib/db/audit-logger';
import { WA_EMAIL_DOMAIN } from '@/lib/intake/landlord-identity';

/**
 * Deterministic so a retry after a partial failure recovers the same account.
 * A different prefix from landlord-identity.ts's `wa-<hash>` so the two can
 * never collide with each other even if (in the astronomically unlikely case)
 * the hash slice matched — and so `signup_method` is legible from the address
 * alone in a support ticket. Still ends in @wa.easyrent.lk, so every existing
 * `isReservedWaEmail` / notReservedEmail guard already covers it.
 */
export function syntheticMobileEmailFor(e164: string): string {
  const digest = crypto.createHash('sha256').update(e164).digest('hex').slice(0, 16);
  return `sms-${digest}@${WA_EMAIL_DOMAIN}`;
}

export type MobileAuthResolution =
  | { kind: 'login'; userId: number; authUserId: string | null; email: string }
  | { kind: 'use_whatsapp' }
  | { kind: 'banned' }
  | { kind: 'new' };

/**
 * Decide what a just-proven mobile number means BEFORE creating or signing
 * into anything. Order matters: an account's own mobile_phone always wins
 * (this is simply that person logging back in), and only then do we check
 * whether the number belongs to someone else's WhatsApp identity.
 */
export async function resolveMobileAuth(e164: string): Promise<MobileAuthResolution> {
  const existing = await db.query.users.findFirst({
    where: and(eq(users.mobilePhone, e164), isNull(users.deletedAt)),
  });
  if (existing) {
    if (existing.bannedAt) return { kind: 'banned' };
    return {
      kind: 'login',
      userId: existing.id,
      authUserId: existing.authUserId,
      email: existing.email,
    };
  }

  const waAccount = await db.query.users.findFirst({
    where: and(eq(users.waPhone, e164), isNull(users.deletedAt)),
  });
  if (waAccount) return { kind: 'use_whatsapp' };

  return { kind: 'new' };
}

export interface NewMobileAccount {
  userId: number;
  authUserId: string;
  email: string;
}

/**
 * Create the tenant account for a number that has just proven itself by SMS
 * code. Mirrors the auth-user creation and trigger reconciliation in
 * lib/intake/landlord-identity.ts's getOrCreateWhatsAppAccount — same
 * recovery from a half-created auth user, same refusal to attach an email
 * belonging to someone else's auth user — under its OWN advisory-lock
 * namespace, so a double-submit (a retried verify call, two tabs) resolves to
 * one row instead of two.
 *
 * Caller's responsibility: only call this after resolveMobileAuth returned
 * 'new' AND the OTP for this number has been verified. This function does not
 * re-check either.
 */
export async function createMobileAccount(e164: string): Promise<NewMobileAccount | null> {
  const email = syntheticMobileEmailFor(e164);

  try {
    const admin = getSupabaseAdmin();
    let authUserId: string | null = null;
    const created = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { source: 'mobile_auth', mobile_phone: e164 },
    });

    if (created.error) {
      if (/already|registered|exists/i.test(created.error.message)) {
        const byEmail = await db.query.users.findFirst({ where: eq(users.email, email) });
        if (byEmail?.authUserId) {
          authUserId = byEmail.authUserId;
        } else {
          const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
          authUserId = link.data?.user?.id ?? null;
        }
      }
      if (!authUserId) {
        console.error('[phone-identity] createUser failed', created.error.message);
        return null;
      }
    } else {
      authUserId = created.data.user?.id ?? null;
    }
    if (!authUserId) return null;

    const result = await db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext('mobile_identity'), hashtext(${e164}))`
      );

      // Re-check under lock: a concurrent call for the same number may have
      // already finished while this one waited.
      const already = await tx.query.users.findFirst({
        where: and(eq(users.mobilePhone, e164), isNull(users.deletedAt)),
      });
      if (already) return { userId: already.id, isNew: false };

      // The 0020 trigger inserts the row as role=tenant with no phone
      // columns. Attach them from there when it won the race.
      const updated = await tx
        .update(users)
        .set({
          mobilePhone: e164,
          mobilePhoneVerifiedAt: new Date(),
          signupMethod: 'mobile',
          phone: sql`coalesce(${users.phone}, ${e164})`,
          updatedAt: new Date(),
        })
        .where(eq(users.authUserId, authUserId!))
        .returning({ id: users.id });
      if (updated.length) return { userId: updated[0].id, isNew: true };

      // No trigger (plain Postgres, or auth schema absent): insert ourselves.
      const inserted = await tx
        .insert(users)
        .values({
          authUserId: authUserId!,
          email,
          role: 'tenant',
          mobilePhone: e164,
          mobilePhoneVerifiedAt: new Date(),
          signupMethod: 'mobile',
          phone: e164,
        })
        .onConflictDoNothing({ target: users.authUserId })
        .returning({ id: users.id });
      if (inserted.length) return { userId: inserted[0].id, isNew: true };

      const winner = await tx.query.users.findFirst({ where: eq(users.authUserId, authUserId!) });
      return winner ? { userId: winner.id, isNew: false } : null;
    });

    if (!result) return null;

    if (result.isNew) {
      await logAudit({
        action: 'user_created',
        entityType: 'user',
        entityId: result.userId,
        userId: result.userId,
        metadata: { mobilePhone: e164, signupMethod: 'mobile' },
      }).catch(() => {});
    }

    return { userId: result.userId, authUserId, email };
  } catch (err) {
    console.error('[phone-identity] createMobileAccount failed', err);
    return null;
  }
}

/** The mandatory name step after a brand-new mobile signup. */
export async function setAccountName(userId: number, name: string): Promise<void> {
  await db
    .update(users)
    .set({ name: name.trim(), updatedAt: new Date() })
    .where(eq(users.id, userId));
}

export type LinkCollision = 'taken_mobile' | 'taken_whatsapp';

/**
 * Does `e164` already belong to a LIVE account other than `forUserId`? Used by
 * both linking routes (Security → link WhatsApp / link mobile) before they
 * write anything. A genuine cross-account collision here is refused outright
 * — decision 2026-09-17: the merge is a manual ops task, never automatic.
 */
export async function findPhoneCollision(
  e164: string,
  forUserId: number
): Promise<LinkCollision | null> {
  const [byMobile, byWhatsApp] = await Promise.all([
    db.query.users.findFirst({ where: and(eq(users.mobilePhone, e164), isNull(users.deletedAt)) }),
    db.query.users.findFirst({ where: and(eq(users.waPhone, e164), isNull(users.deletedAt)) }),
  ]);
  if (byMobile && byMobile.id !== forUserId) return 'taken_mobile';
  if (byWhatsApp && byWhatsApp.id !== forUserId) return 'taken_whatsapp';
  return null;
}
