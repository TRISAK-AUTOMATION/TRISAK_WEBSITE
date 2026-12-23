-- Migration 077 — renames the Header's "History" menu item to
-- "About Us" / "เกี่ยวกับเรา" (the /history URL is unchanged).
-- Each label is only changed if an admin has not already renamed it;
-- an all-caps "HISTORY" becomes "ABOUT US" to keep the menu's style.
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/077_header_about_us.sql

UPDATE menu_items
SET label_en = CASE WHEN label_en = 'HISTORY' THEN 'ABOUT US' ELSE 'About Us' END,
    updated_at = now()
WHERE location = 'header' AND url = '/history' AND upper(label_en) = 'HISTORY';

UPDATE menu_items
SET label_th = 'เกี่ยวกับเรา', updated_at = now()
WHERE location = 'header' AND url = '/history' AND label_th = 'ประวัติบริษัท';
