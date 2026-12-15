-- Migration 069 — History timeline as a story with products
-- (Admin > History > Timeline). All optional, per entry:
--   product_image_url  a cut-out product photo (transparent PNG) shown on the
--                      right over a navy backdrop instead of the full photo
--   photo_style        'archive' = show the entry's photo in an old-photo
--                      (sepia) tone; empty = as uploaded
--   summary_en/_th     one or two lines shown in the scroll story in place of
--                      the full description (the full text stays on phones)
--   product_tags_en/_th  comma-separated product lines of that time, shown as
--                      chips that open the products table searched for each
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/069_history_timeline_story.sql

ALTER TABLE history_timeline
  ADD COLUMN IF NOT EXISTS product_image_url VARCHAR(255),
  ADD COLUMN IF NOT EXISTS photo_style       VARCHAR(20),
  ADD COLUMN IF NOT EXISTS summary_en        VARCHAR(300),
  ADD COLUMN IF NOT EXISTS summary_th        VARCHAR(300),
  ADD COLUMN IF NOT EXISTS product_tags_en   VARCHAR(255),
  ADD COLUMN IF NOT EXISTS product_tags_th   VARCHAR(255);
