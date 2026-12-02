-- Migration 063 — History page "Our Experience" slides, editable from
-- Admin > ประวัติบริษัท (History).
--
--   exp_slides TEXT (JSON) [{
--     "title1_en", "title1_th", "title2_en", "title2_th",   two title lines (2nd in blue)
--     "tagline_en", "tagline_th", "body_en", "body_th",
--     "features": [{ "icon", "label_en", "label_th" }],    up to 4 icon labels
--     "cta_label_en", "cta_label_th", "cta_to",             optional button
--     "brands",                                             true = show the brand logos
--     "image"                                               slide photo
--   }]
--
-- Empty falls back to the built-in slides (photos from exp_images), so the
-- page looks the same until an admin edits it. Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/063_history_experience_slides.sql

ALTER TABLE about_content
  ADD COLUMN IF NOT EXISTS exp_slides TEXT;
