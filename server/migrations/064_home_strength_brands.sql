-- Migration 064 — which brands each of the three TRISAK GROUP slides on the
-- Home page links to, picked in Admin → Home. Comma-separated brand slugs
-- (e.g. "omron,nitto"). NULL/empty keeps the old rule: the brands whose
-- names appear in that slide's title/body text.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/064_home_strength_brands.sql

ALTER TABLE home_content
  ADD COLUMN IF NOT EXISTS strength1_brands VARCHAR(255),
  ADD COLUMN IF NOT EXISTS strength2_brands VARCHAR(255),
  ADD COLUMN IF NOT EXISTS strength3_brands VARCHAR(255);
