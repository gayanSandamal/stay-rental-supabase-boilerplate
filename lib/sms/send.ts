import { smsConfig, isSmsConfigured } from './config';

export interface SmsSendResult {
  ok: boolean;
  providerId?: string;
  error?: string;
}

/**
 * Send one SMS. Dry-runs (logs and returns ok) when the gateway isn't
 * configured — but ONLY outside production, matching
 * lib/intake/channels/whatsapp/send.ts's dry-run convention. In production,
 * an unconfigured gateway must fail loudly rather than pretend to send: a
 * silently-dropped OTP is indistinguishable from "it's on its way", and the
 * caller has to be able to tell the difference to offer a fallback channel.
 *
 * NEVER logs `body` when a real send happens — only the gateway's own error
 * text on failure, truncated. `body` carries the one-time code, and this
 * function's success path is the one place in the whole request that touches
 * it after minting; nothing here may put it in a log line a production
 * incident could later expose.
 */
export async function sendSms(to: string, body: string): Promise<SmsSendResult> {
  if (!isSmsConfigured()) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[sms] not configured — refusing to send in production', { to });
      return { ok: false, error: 'not_configured' };
    }
    // Dev/test only: printing the code here is what lets a human (or
    // Playwright) complete the flow without a live gateway account.
    console.log(`[sms:dryrun] to=${to}: ${body}`);
    return { ok: true, providerId: `dryrun-sms-${Date.now()}` };
  }

  try {
    const res = await fetch(smsConfig.apiUrl!, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        user_id: smsConfig.userId ?? undefined,
        api_key: smsConfig.apiKey,
        sender_id: smsConfig.senderId,
        to,
        message: body,
      }),
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      console.error('[sms] send failed', res.status, text.slice(0, 200));
      return { ok: false, error: `http_${res.status}` };
    }

    const data = await res.json().catch(() => null as { id?: string; message_id?: string } | null);
    return { ok: true, providerId: data?.id ?? data?.message_id ?? undefined };
  } catch (err) {
    // A network throw must never take down the caller — the OTP route
    // surfaces this as "try again" or falls back to another channel.
    console.error('[sms] send error', err instanceof Error ? err.message : err);
    return { ok: false, error: 'network_error' };
  }
}
