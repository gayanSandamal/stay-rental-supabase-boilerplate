-- THE TWICE-DAILY AREA ROUNDUP (lib/social/area-posts).
--
-- One row per posting slot ("2026-12-18-am"). slot_key is UNIQUE, and that is
-- the whole idempotency story: a run claims its slot with INSERT … ON CONFLICT
-- DO NOTHING, so a retried or doubled cron tick can never post twice.
--
-- listing_ids is the JSON array the collage was drawn from. The public image
-- route renders from it, and the next run reads the recent rows to avoid
-- showing the same homes again.
--
-- Safe to replay: IF NOT EXISTS only. No row is read or rewritten.

CREATE TABLE IF NOT EXISTS social_area_posts (
  id serial PRIMARY KEY,
  slot_key text NOT NULL UNIQUE,
  area_slug text NOT NULL,
  listing_ids text NOT NULL,
  layout integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'claimed',
  facebook_post_id text,
  facebook_permalink text,
  instagram_post_id text,
  instagram_permalink text,
  error text,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS social_area_posts_created_at_idx ON social_area_posts (created_at DESC);
