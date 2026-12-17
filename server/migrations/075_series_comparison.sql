-- Migration 075 — Specifications for a series with several models
--   series_common_specs  values the same for every model (label – value)
--   series_spec_columns  columns of the model comparison table (unit goes in the header)
--   series_models        one row per model: specs = { column key: value }, "–" when the source has none
--   series_accessories   amplifiers, controllers, communication units, cables
-- A series with rows here shows them in place of series.spec_groups.
-- Rules for the data: server/seeds/series/SPECS.md
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/075_series_comparison.sql

CREATE TABLE IF NOT EXISTS series_common_specs (
  id SERIAL PRIMARY KEY,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  label_en TEXT NOT NULL,
  label_th TEXT NOT NULL DEFAULT '',
  value TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS series_spec_columns (
  id SERIAL PRIMARY KEY,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  label_en TEXT NOT NULL,
  label_th TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  tab TEXT NOT NULL DEFAULT '', -- more than 8 columns: split into tabs such as Optical / Electrical
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (series_id, key)
);

CREATE TABLE IF NOT EXISTS series_models (
  id SERIAL PRIMARY KEY,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  model_code TEXT NOT NULL,
  specs JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  UNIQUE (series_id, model_code)
);

CREATE TABLE IF NOT EXISTS series_accessories (
  id SERIAL PRIMARY KEY,
  series_id INTEGER NOT NULL REFERENCES series(id) ON DELETE CASCADE,
  model_code TEXT NOT NULL,
  category_en TEXT NOT NULL,
  category_th TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  description_th TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS series_common_specs_series ON series_common_specs (series_id, sort_order);
CREATE INDEX IF NOT EXISTS series_models_series ON series_models (series_id, sort_order);
CREATE INDEX IF NOT EXISTS series_accessories_series ON series_accessories (series_id, sort_order);
