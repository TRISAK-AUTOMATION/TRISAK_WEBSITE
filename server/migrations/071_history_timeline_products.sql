-- Migration 071 — several product photos per History timeline year
-- (Admin > History > Timeline). product_images is an ordered JSON array of
-- image URLs; on the History page they scroll right-to-left on the year's
-- navy stage. The old single product_image_url is copied in and no longer
-- read (kept for rollback).
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/071_history_timeline_products.sql

ALTER TABLE history_timeline
  ADD COLUMN IF NOT EXISTS product_images JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE history_timeline
   SET product_images = jsonb_build_array(product_image_url)
 WHERE product_image_url IS NOT NULL AND product_image_url <> ''
   AND product_images = '[]'::jsonb;
