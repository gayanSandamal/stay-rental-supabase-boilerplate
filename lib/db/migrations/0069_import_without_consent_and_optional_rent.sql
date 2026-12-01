-- IMPORTS PUBLISHED WITHOUT ASKING THE OWNER, and listings with no stated rent.
--
-- post_imports.consent_waived_at / consent_waived_by record that STAFF chose to
-- publish without the owner's consent. Deliberately not consent_granted_at:
-- that column says the owner agreed, and here nobody asked them.
--
-- listings.owner_unconfirmed marks the resulting listing. It suppresses every
-- verified badge on it and clears when the owner edits the listing themselves.
--
-- listings.rent_per_month becomes nullable. NULL is "the advert states no
-- price", never zero. price_negotiable is independent of it.
--
-- Safe to replay: IF NOT EXISTS, and DROP NOT NULL is a no-op the second time.
-- No row is read or rewritten.

ALTER TABLE listings ALTER COLUMN rent_per_month DROP NOT NULL;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS price_negotiable boolean NOT NULL DEFAULT false;
ALTER TABLE listings ADD COLUMN IF NOT EXISTS owner_unconfirmed boolean NOT NULL DEFAULT false;
ALTER TABLE post_imports ADD COLUMN IF NOT EXISTS consent_waived_at timestamp;
ALTER TABLE post_imports ADD COLUMN IF NOT EXISTS consent_waived_by integer REFERENCES users(id) ON DELETE SET NULL;
