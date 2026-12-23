-- Migration 078 — the History page moved from /history to /aboutus
-- (the old address redirects in the client). Points menu items at the
-- new URL.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/078_aboutus_url.sql

UPDATE menu_items
SET url = '/aboutus', updated_at = now()
WHERE url = '/history';
