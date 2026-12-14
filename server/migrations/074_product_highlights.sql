-- Migration 074 — highlights on a product page
-- Same shape as series.highlights (migration 056) plus the icon and note of
-- server/seeds/series/HIGHLIGHTS.md:
--   [{ icon, image, title_en, title_th, body_en, body_th, note_en, note_th }]
-- Empty = the product page falls back to its plain features list.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/074_product_highlights.sql

ALTER TABLE products ADD COLUMN IF NOT EXISTS highlights JSONB NOT NULL DEFAULT '[]'::jsonb;
