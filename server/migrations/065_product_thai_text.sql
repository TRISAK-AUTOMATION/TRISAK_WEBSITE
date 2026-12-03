-- Migration 065 — Thai text for product pages. The existing columns stay
-- English; *_th is shown when the site is in Thai (falls back to English
-- when empty). Excel import never touches these.
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS short_description_th VARCHAR(255),
  ADD COLUMN IF NOT EXISTS description_th       TEXT,
  ADD COLUMN IF NOT EXISTS features_th          TEXT[];
