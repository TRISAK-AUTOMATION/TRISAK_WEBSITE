-- "Discontinued / Replacement Available" without a replacement product linked yet.
--
--   products.replacement_pending  set by admins only (an Excel import never touches it):
--                                 true = a replacement exists but is not picked yet.
--   products.availability_status  still DERIVED (see 035), now also counting it:
--                                 Active                                         -> 'available'
--                                 Discontinued, replacement linked OR pending    -> 'replacement_available'
--                                 Discontinued, neither                          -> 'discontinued'
--
-- PostgreSQL < 17 cannot change a generated expression in place, so the column
-- is dropped and re-added (values are recomputed; nothing stored is lost).
-- Apply before deploying the server that saves replacementPending. Safe to run more than once.
--
-- Run:  psql -U postgres -d trisak_website -f migrations/067_product_replacement_pending.sql
--
-- Rollback: re-run the generated-column block of 035 (drop + add availability_status
-- with its original CASE), then ALTER TABLE products DROP COLUMN replacement_pending.

BEGIN;

ALTER TABLE products ADD COLUMN IF NOT EXISTS replacement_pending BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE products DROP COLUMN IF EXISTS availability_status; -- also drops its index
ALTER TABLE products
  ADD COLUMN availability_status VARCHAR(30)
  GENERATED ALWAYS AS (
    CASE
      WHEN item_status <> 'Discontinued' THEN 'available'
      WHEN replacement_product_id IS NOT NULL OR replacement_pending THEN 'replacement_available'
      ELSE 'discontinued'
    END
  ) STORED;

CREATE INDEX IF NOT EXISTS idx_products_availability_status ON products (availability_status);

COMMIT;
