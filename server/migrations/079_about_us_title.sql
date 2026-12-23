-- Migration 079 — finishes the History -> About Us rename in saved content:
-- the page's own heading (about_content.intro_title) and any Footer menu
-- item still called "History". Text an admin has worded differently is
-- left alone; an all-caps "HISTORY" becomes "ABOUT US".
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/079_about_us_title.sql

UPDATE about_content
SET intro_title_en = CASE WHEN intro_title_en = 'HISTORY' THEN 'ABOUT US' ELSE 'About Us' END
WHERE upper(intro_title_en) = 'HISTORY';

UPDATE about_content
SET intro_title_th = 'เกี่ยวกับเรา'
WHERE intro_title_th = 'ประวัติบริษัท';

UPDATE menu_items
SET label_en = CASE WHEN label_en = 'HISTORY' THEN 'ABOUT US' ELSE 'About Us' END,
    updated_at = now()
WHERE location = 'footer' AND url = '/aboutus' AND upper(label_en) = 'HISTORY';

UPDATE menu_items
SET label_th = 'เกี่ยวกับเรา', updated_at = now()
WHERE location = 'footer' AND url = '/aboutus' AND label_th = 'ประวัติบริษัท';
