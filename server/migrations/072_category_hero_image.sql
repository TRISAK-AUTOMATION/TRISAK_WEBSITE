-- Migration 072 — own hero photo per product type
-- Admin > Categories > (top-level) > Hero tab. Shown as the hero background
-- on /products/series/:typeSlug; empty = the shared Products page hero photos.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/072_category_hero_image.sql

ALTER TABLE categories ADD COLUMN IF NOT EXISTS hero_bg_image VARCHAR(255);
-- which part of it stays in view, "X% Y%" (as migration 070); empty = centred
ALTER TABLE categories ADD COLUMN IF NOT EXISTS hero_bg_position VARCHAR(20);
