-- Area roundup drafts for TikTok (2026-12-22).
-- The server puts each slot's carousel in the TikTok inbox; the owner finishes
-- and posts it from their phone. Kept apart from the slot's own status, which
-- describes Facebook and Instagram.
-- Plain IF NOT EXISTS DDL, no DO block (see CLAUDE.md, splitStatements).

ALTER TABLE "social_area_posts" ADD COLUMN IF NOT EXISTS "tiktok_publish_id" text;

ALTER TABLE "social_area_posts" ADD COLUMN IF NOT EXISTS "tiktok_draft_sent_at" timestamp;

ALTER TABLE "social_area_posts" ADD COLUMN IF NOT EXISTS "tiktok_error" text;
