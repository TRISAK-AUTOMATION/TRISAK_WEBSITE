-- Migration 073 — hero photo of the all-work page (/projects)
-- Admin > Our Work. Kept on the Automation Solution page-content row;
-- empty = the hero has no photo.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/073_work_page_hero.sql

ALTER TABLE automation_solution_page_content ADD COLUMN IF NOT EXISTS work_hero_image VARCHAR(255);
-- which part of it stays in view, "X% Y%" (as migration 070); empty = centred
ALTER TABLE automation_solution_page_content ADD COLUMN IF NOT EXISTS work_hero_position VARCHAR(20);
