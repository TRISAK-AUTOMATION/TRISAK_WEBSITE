import pool from "../config/db.js";

/**
 * Specifications of a series with several models (migration 075):
 * { common, columns, models, accessories }, or null when the series has none
 * (the page then shows series.spec_groups).
 */
export async function loadSeriesComparison(seriesId) {
  const [common, columns, models, accessories] = await Promise.all([
    pool.query("SELECT label_en, label_th, value FROM series_common_specs WHERE series_id = $1 ORDER BY sort_order, id", [seriesId]),
    pool.query("SELECT key, label_en, label_th, short_label_en, short_label_th, unit, tab, align FROM series_spec_columns WHERE series_id = $1 ORDER BY sort_order, id", [seriesId]),
    pool.query(
      `SELECT m.model_code, m.base_model, m.specs, p.slug, b.slug AS brand_slug, c.slug AS category_slug, ps.slug AS series_slug
       FROM series_models m
       LEFT JOIN LATERAL (
         SELECT * FROM products p
         WHERE p.has_page AND (upper(p.item_no) = upper(m.model_code) OR upper(p.model) = upper(m.model_code))
         ORDER BY (p.series_id = m.series_id) DESC
         LIMIT 1
       ) p ON true
       LEFT JOIN brands b ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN series ps ON ps.id = p.series_id
       WHERE m.series_id = $1
       ORDER BY m.sort_order, m.id`,
      [seriesId]
    ),
    pool.query(
      "SELECT model_code, category_en, category_th, description_en, description_th FROM series_accessories WHERE series_id = $1 ORDER BY sort_order, id",
      [seriesId]
    ),
  ]);
  if (!models.rows.length && !common.rows.length && !accessories.rows.length) return null;
  return {
    common: common.rows,
    columns: columns.rows,
        // product: link to the model's own page (client productHref), null when it has none
    models: models.rows.map(({ slug, brand_slug, category_slug, series_slug, ...m }) => ({
      ...m,
      product: slug ? { slug, brand_slug, category_slug, series_slug } : null,
    })),
    accessories: accessories.rows,
  };
}
