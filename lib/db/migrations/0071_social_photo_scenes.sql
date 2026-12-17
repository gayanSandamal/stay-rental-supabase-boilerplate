-- Area roundup photo picks (2026-12-18).
-- A cover went out with toilets and bare floors on it: the roundup used each
-- listing's first photo blindly. Each candidate photo is now classified once
-- (what room/scene it shows) and the verdict cached here by URL; a slot stores
-- the photos it picked so every slide and every platform shows the same ones.
-- Plain IF NOT EXISTS DDL, no DO block (see CLAUDE.md, splitStatements).

CREATE TABLE IF NOT EXISTS "social_photo_scenes" (
  "url" text PRIMARY KEY,
  "scene" text NOT NULL,
  "score" integer NOT NULL,
  "model" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);

ALTER TABLE "social_area_posts" ADD COLUMN IF NOT EXISTS "photo_picks" text;
