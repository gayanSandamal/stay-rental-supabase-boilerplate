/**
 * SMS gateway configuration.
 *
 * Sri Lankan SMS gateways (Notify.lk, Text.lk, SMSGo.lk and similar) all
 * expose a small REST endpoint: an API key, a registered sender mask, a
 * destination, and a message body. Rather than hardwiring one provider's
 * exact request shape before a gateway contract exists, this is a thin
 * generic POST — swap SMS_API_URL / the payload builder in send.ts for the
 * chosen provider's documented shape once the account is live. Mirrors
 * lib/intake/channels/whatsapp/config.ts: dormant unless every required var
 * is present, so the feature can ship dark before the gateway account exists.
 */
export const smsConfig = {
  get apiUrl() {
    return process.env.SMS_API_URL ?? null;
  },
  get apiKey() {
    return process.env.SMS_API_KEY ?? null;
  },
  /** Some gateways (e.g. Notify.lk-style APIs) require this alongside the key. */
  get userId() {
    return process.env.SMS_USER_ID ?? null;
  },
  /** TRCSL caps a sender mask at 11 characters. */
  get senderId() {
    return process.env.SMS_SENDER_ID ?? null;
  },
};

export function isSmsConfigured(): boolean {
  return !!(smsConfig.apiUrl && smsConfig.apiKey && smsConfig.senderId);
}
