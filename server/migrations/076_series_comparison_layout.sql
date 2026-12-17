-- Migration 076 — model comparison layout fields (server/seeds/series/SPECS.md)
--   series_spec_columns.short_label_en/_th  header text when "label (unit)" is over 30 characters; full label as tooltip
--   series_spec_columns.align               left / right ('' = from the data: all numbers → right)
--   series_models.base_model                main model of a variant group (ZP-LS025L, ZP-LS025LC → ZP-LS025)
--
-- Safe to run more than once.
--
-- Usage:
--   psql -U postgres -d trisak_website -f migrations/076_series_comparison_layout.sql

ALTER TABLE series_spec_columns ADD COLUMN IF NOT EXISTS short_label_en TEXT NOT NULL DEFAULT '';
ALTER TABLE series_spec_columns ADD COLUMN IF NOT EXISTS short_label_th TEXT NOT NULL DEFAULT '';
ALTER TABLE series_spec_columns ADD COLUMN IF NOT EXISTS align TEXT NOT NULL DEFAULT ''
  CHECK (align IN ('', 'left', 'right'));
ALTER TABLE series_models ADD COLUMN IF NOT EXISTS base_model TEXT NOT NULL DEFAULT '';
