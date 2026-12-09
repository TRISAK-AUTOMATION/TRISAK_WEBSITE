// Write checked series JSON files into the DB.
// New series are inserted; an existing series (same slug) only gets its EMPTY fields filled — nothing is overwritten.
// Run from server/: node seeds/series/apply-json.mjs <brand_slug> <category_id> e3zm e3zr ...   (brand_slug: omron | yaskawa)
import fs from "node:fs";
import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";

const [brandSlug, categoryId, ...slugs] = process.argv.slice(2);
const { rows: [brand] } = await pool.query("SELECT id FROM brands WHERE slug = $1", [brandSlug]);
if (!brand || !Number(categoryId)) throw new Error("usage: apply-json.mjs <brand_slug> <category_id> <slug> ...");
const BRAND_ID = brand.id;
const TEXT = ["tagline", "tagline_th", "description", "description_th", "applications_en", "applications_th", "catalog_url", "model_prefixes"];
const JSONB = ["key_specs", "highlights", "spec_groups", "application_items", "sources"];
const isEmpty = (v) => v === null || v === "" || (Array.isArray(v) && v.length === 0);

const client = await pool.connect();
try {
  await client.query("BEGIN");
  for (const slug of slugs) {
    const { _report, ...j } = JSON.parse(fs.readFileSync(new URL(`./${slug}.json`, import.meta.url)));
    const { rows: [cur] } = await client.query("SELECT * FROM series WHERE brand_id = $1 AND slug = $2", [BRAND_ID, j.slug]);
    if (cur) {
      const set = [...TEXT, ...JSONB].filter((k) => isEmpty(cur[k]) && !isEmpty(j[k]));
      if (set.length) await client.query(
        `UPDATE series SET ${set.map((k, i) => `${k} = $${i + 2}`).join(", ")}, updated_at = now() WHERE id = $1`,
        [cur.id, ...set.map((k) => (JSONB.includes(k) ? JSON.stringify(j[k]) : j[k]))]);
      console.log(`${slug}: existing id ${cur.id}, filled: ${set.join(", ") || "nothing"}`);
    } else {
      const cols = ["brand_id", "category_id", "name", "slug", ...TEXT, ...JSONB, "is_new", "is_legacy", "is_active", "sort_order"];
      const vals = [BRAND_ID, Number(categoryId), j.name, j.slug, ...TEXT.map((k) => j[k] || null), ...JSONB.map((k) => JSON.stringify(j[k] || [])),
        !!j.is_new, !!j.is_legacy, true, 0];
      const { rows: [r] } = await client.query(
        `INSERT INTO series (${cols.join(", ")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`, vals);
      console.log(`${slug}: inserted id ${r.id}`);
    }
  }
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  client.release();
}
console.log("auto-linked products:", await autoLinkProducts());
await pool.end();
