-- Migration 067 — photos on the Career page "Why join" cards
-- (Admin > ตำแหน่งงาน > tab "Hero"). One image URL per card, in card order;
-- an empty string leaves that card without a photo (icon only, as before).
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/067_career_why_images.sql

ALTER TABLE career_page_content
  ADD COLUMN IF NOT EXISTS why_images JSONB NOT NULL DEFAULT '[]'::jsonb;
