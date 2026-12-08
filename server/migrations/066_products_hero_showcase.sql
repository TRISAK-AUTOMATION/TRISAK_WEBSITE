-- Products page hero: a second, highlighted title line and a product
-- cut-out picture shown on the right (both edited in Admin > Products page).
-- Apply before deploying the server that saves these fields.
-- Safe to run more than once.

ALTER TABLE products_page_content
  ADD COLUMN IF NOT EXISTS hero_accent_en     VARCHAR(255),
  ADD COLUMN IF NOT EXISTS hero_accent_th     VARCHAR(255),
  ADD COLUMN IF NOT EXISTS hero_product_image VARCHAR(255);
