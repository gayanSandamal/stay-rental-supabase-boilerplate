-- PHONE AUTH: registering and signing in with a number instead of an email.
--
-- Three ways in: WhatsApp (a code, because Meta's Authentication templates
-- forbid URLs), Mobile (an SMS code), and the existing email + password. Only
-- WhatsApp VERIFIES an account — Meta proves possession of the number, while an
-- SMS code proves possession of a SIM, and Sri Lankan numbers get reissued.
--
-- WHY A NEW COLUMN RATHER THAN users.phone: that column is user-typed and
-- unverified, it already holds unchecked values in production, and every rule
-- in this codebase says never to match on it. mobile_phone is only ever written
-- after a code came back from that number.
--
-- Safe to replay: additive DDL only, every statement IF NOT EXISTS, no DO block
-- (splitStatements mis-parses `END $$;` and swallows the rest of the file).

-- 1. The SMS login identity.
ALTER TABLE users ADD COLUMN IF NOT EXISTS mobile_phone varchar(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS mobile_phone_verified_at timestamp;

-- How this account was first created: whatsapp | mobile | email | wa_intake |
-- post_import. Analytics and support only — never an authorization input.
ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_method varchar(20);

-- One LIVE account per number, mirroring users_wa_phone_live_key (0030).
-- Partial, so a soft-deleted account (deleted_at set, email mangled) releases
-- the number instead of blocking it forever.
CREATE UNIQUE INDEX IF NOT EXISTS users_mobile_phone_live_key
  ON users (mobile_phone) WHERE mobile_phone IS NOT NULL AND deleted_at IS NULL;

-- 2. Pending one-time codes, whatever they are for.
--
-- Separate from phone_verifications (0006/0058), which is keyed one-row-per
-- contact_number_id and cannot describe a challenge that exists BEFORE any
-- account does — the sign-up case.
--
-- THE CODE IS THE PROOF HERE, unlike phone_verifications where the inbound
-- sender id is. So it is stored as an HMAC (OTP_HMAC_SECRET), not a bare
-- sha256: six digits is a million-entry rainbow table anyone can build in
-- seconds, and a database leak would otherwise hand over every live code.
CREATE TABLE IF NOT EXISTS auth_challenges (
  id serial PRIMARY KEY,
  -- auth (sign-up or sign-in) | link_whatsapp | link_mobile | bot_link |
  -- delete_account. 'auth' deliberately does not distinguish sign-up from
  -- sign-in: the code decides which it was, so the send reply cannot leak
  -- whether a number already has an account.
  purpose text NOT NULL,
  channel text NOT NULL,
  -- E.164. The number the code was SENT to, which is the number being proven.
  target_phone varchar(20) NOT NULL,
  -- Set for link_*/bot_link/delete_account (an account already exists), NULL
  -- for 'auth' (it may not yet).
  user_id integer REFERENCES users(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  -- Wrong-code attempts. Burns the challenge at the application's cap.
  attempts integer NOT NULL DEFAULT 0,
  -- WhatsApp message id. A Cloud API send returns 200 long before delivery is
  -- known; failures arrive later on the webhook, and this is what ties one to
  -- its challenge so the UI can offer SMS instead.
  wamid text,
  delivery_status text,
  delivery_error text,
  expires_at timestamp NOT NULL,
  consumed_at timestamp,
  ip_address text,
  created_at timestamp NOT NULL DEFAULT now()
);

-- Throttling reads "how many codes has this number been sent lately", so the
-- index has to serve a range scan per number, newest first.
CREATE INDEX IF NOT EXISTS auth_challenges_target_created_idx
  ON auth_challenges (target_phone, created_at DESC);

-- The live-challenge lookup for a signed-in user (the linking screens).
CREATE INDEX IF NOT EXISTS auth_challenges_user_idx
  ON auth_challenges (user_id) WHERE consumed_at IS NULL;

-- 3. Audit trail. Every consequential auth event lands in audit_logs.
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'otp_sent';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'otp_verified';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'otp_failed';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'phone_linked';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'whatsapp_linked';
ALTER TYPE audit_action ADD VALUE IF NOT EXISTS 'account_merge_requested';
