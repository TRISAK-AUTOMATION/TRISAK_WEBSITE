-- Migration 062 — History page "Our Business Fields" section, editable from
-- Admin > ประวัติบริษัท (History).
--
--   biz_title_en / _th    section heading
--   biz_lede_en / _th     sentence under the heading
--   biz_fields  TEXT (JSON)  [{ "icon", "title_en", "title_th", "body_en", "body_th", "image" }]
--
-- Empty values fall back to the built-in text and photos, so the page looks
-- the same until an admin edits it. Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/062_history_business_fields.sql

ALTER TABLE about_content
  ADD COLUMN IF NOT EXISTS biz_title_en VARCHAR(255),
  ADD COLUMN IF NOT EXISTS biz_title_th VARCHAR(255),
  ADD COLUMN IF NOT EXISTS biz_lede_en  TEXT,
  ADD COLUMN IF NOT EXISTS biz_lede_th  TEXT,
  ADD COLUMN IF NOT EXISTS biz_fields   TEXT;
