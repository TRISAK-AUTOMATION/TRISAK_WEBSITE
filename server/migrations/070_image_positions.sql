-- Migration 070 — which part of each cropped photo shows
-- In Admin, under each photo the site crops (heroes, section backgrounds,
-- card photos), drag the photo in the position frame. Saved as a CSS
-- position "X% Y%" (0–100 each); empty = centred.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/070_image_positions.sql

-- one hero photo per page
ALTER TABLE home_content                     ADD COLUMN IF NOT EXISTS hero_bg_position VARCHAR(20);
ALTER TABLE contacts_page_content            ADD COLUMN IF NOT EXISTS hero_bg_position VARCHAR(20);
ALTER TABLE automation_solution_page_content ADD COLUMN IF NOT EXISTS hero_bg_position VARCHAR(20);
ALTER TABLE career_page_content              ADD COLUMN IF NOT EXISTS hero_bg_position VARCHAR(20);

-- Products hero slideshow: { "<image url>": "X% Y%" }
ALTER TABLE products_page_content
  ADD COLUMN IF NOT EXISTS hero_bg_positions JSONB NOT NULL DEFAULT '{}'::jsonb;

-- Career "Why join" card photos: one position per card, in card order
ALTER TABLE career_page_content
  ADD COLUMN IF NOT EXISTS why_image_positions JSONB NOT NULL DEFAULT '[]'::jsonb;

-- History: the "Why TRISAK" band photo, and each timeline year's photo
-- (the "Our Experience" slides keep theirs inside exp_slides)
ALTER TABLE about_content    ADD COLUMN IF NOT EXISTS why_bg_position VARCHAR(20);
ALTER TABLE history_timeline ADD COLUMN IF NOT EXISTS image_position  VARCHAR(20);
