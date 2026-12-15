/**
 * Signs a browser into an existing Supabase Auth user with no password —
 * extracted from app/l/[...slug]/route.ts, which minted this for WhatsApp
 * access links before phone auth existed. Every passwordless entry point
 * (access links, WhatsApp/mobile OTP sign-in) now shares this.
 *
 * WHY generateLink + verifyOtp, not exchangeCodeForSession: that PKCE flow
 * needs the code-verifier cookie from the SAME browser that started the flow.
 * A code typed after arriving by SMS or WhatsApp, or a link opened from a chat
 * thread, may be on a different device entirely — verifying a `token_hash`
 * carries no verifier, which is what makes this portable (proven in
 * scripts/spike-access-link.ts for the access-link case).
 *
 * The minted Supabase magic-link token is single-use and lives for seconds —
 * our own OTP/access-token is the durable credential; this only bridges it
 * into a cookie session.
 */

import { createClient } from '@/lib/supabase/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export type BridgeFailure = 'busy' | 'failed';

/**
 * Already signed in as this exact auth user on this device? Skip the
 * exchange entirely — avoids burning a generateLink call (GoTrue rate-limits
 * those per address) on a no-op.
 */
export async function alreadySignedInAs(authUserId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return Boolean(data?.user?.id && data.user.id === authUserId);
}

/**
 * Clear THIS device's session before bridging into a different account.
 * `local` scope deliberately — never revoke the other account's sessions on
 * their other devices.
 */
export async function signOutLocal(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
}

/**
 * Mint a one-shot Supabase token for `email` and consume it immediately,
 * leaving the browser's cookies holding a live session for that auth user.
 */
export async function bridgeSession(
  email: string
): Promise<{ ok: true } | { ok: false; reason: BridgeFailure }> {
  const supabase = await createClient();

  try {
    const admin = getSupabaseAdmin();
    const link = await admin.auth.admin.generateLink({ type: 'magiclink', email });
    const hashed = link.data?.properties?.hashed_token;
    if (link.error || !hashed) {
      console.error('[session-bridge] generateLink failed', link.error?.message);
      return {
        ok: false,
        // GoTrue rate-limits generateLink per address; tell the caller to
        // retry rather than implying the credential itself is dead.
        reason: /rate|frequency|seconds/i.test(link.error?.message ?? '') ? 'busy' : 'failed',
      };
    }

    const { error: verifyError } = await supabase.auth.verifyOtp({
      token_hash: hashed,
      type: 'magiclink',
    });
    if (verifyError) {
      console.error('[session-bridge] verifyOtp failed', verifyError.message);
      return { ok: false, reason: 'failed' };
    }
  } catch (err) {
    console.error('[session-bridge] crashed', err);
    return { ok: false, reason: 'failed' };
  }

  return { ok: true };
}
