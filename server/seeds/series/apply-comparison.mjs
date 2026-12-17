// Write the model comparison of series JSON files into the 4 tables of migration 075.
// Replaces that series' comparison rows as a whole (series.spec_groups is left as it is).
// First moves columns with the same value for every model to the common specs (SPECS.md rule 5)
// and saves that back to the JSON file, so file and DB stay the same.
// Run from server/: node seeds/series/apply-comparison.mjs <slug> [<slug> ...]
import fs from "node:fs";
import pool from "../../src/config/db.js";
import { checkComparison, hoistCommon } from "./highlight-rules.mjs";

let failed = false;
for (const slug of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(new URL(`./${slug}.json`, import.meta.url)));
  if (!j.comparison) { console.log(`${slug}: SKIP (no comparison key)`); failed = true; continue; }
  const { comparison: c, moved, review } = hoistCommon(j.comparison);
  moved.forEach((m) => console.log(`${slug}: moved column ${m.key} to common specs (${m.value})`));
  review.forEach((r) => console.log(`${slug}: REVIEW column ${r.key}: ${r.why}`));
  const err = checkComparison(c);
  if (err.length) { console.log(`${slug}: SKIP`); err.forEach((e) => console.log("   - " + e)); failed = true; continue; }
  const { rows } = await pool.query("SELECT id FROM series WHERE slug = $1", [slug]);
  if (!rows.length) { console.log(`${slug}: SKIP (not in DB)`); failed = true; continue; }
  const id = rows[0].id;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const t of ["series_common_specs", "series_spec_columns", "series_models", "series_accessories"])
      await client.query(`DELETE FROM ${t} WHERE series_id = $1`, [id]);
    for (const [i, r] of (c.common || []).entries())
      await client.query("INSERT INTO series_common_specs (series_id, label_en, label_th, value, sort_order) VALUES ($1,$2,$3,$4,$5)",
        [id, r.label_en, r.label_th || "", r.value, i]);
    for (const [i, r] of (c.columns || []).entries())
      await client.query("INSERT INTO series_spec_columns (series_id, key, label_en, label_th, short_label_en, short_label_th, unit, tab, align, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [id, r.key, r.label_en, r.label_th || "", r.short_label_en || "", r.short_label_th || "", r.unit || "", r.tab || "", r.align || "", i]);
    for (const [i, r] of (c.models || []).entries())
      await client.query("INSERT INTO series_models (series_id, model_code, base_model, specs, sort_order) VALUES ($1,$2,$3,$4,$5)",
        [id, r.model_code, r.base_model || "", JSON.stringify(r.specs || {}), i]);
    for (const [i, r] of (c.accessories || []).entries())
      await client.query("INSERT INTO series_accessories (series_id, model_code, category_en, category_th, description_en, description_th, sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [id, r.model_code, r.category_en, r.category_th || "", r.description_en || "", r.description_th || "", i]);
    await client.query("COMMIT");
    if (moved.length) fs.writeFileSync(new URL(`./${slug}.json`, import.meta.url), JSON.stringify({ ...j, comparison: c }, null, 2) + "\n");
    console.log(`${slug}: OK | common ${c.common?.length || 0}, columns ${c.columns?.length || 0}, models ${c.models?.length || 0}, accessories ${c.accessories?.length || 0}`);
  } catch (e) {
    await client.query("ROLLBACK");
    console.log(`${slug}: FAILED ${e.message}`);
    failed = true;
  } finally {
    client.release();
  }
}
await pool.end();
process.exitCode = failed ? 1 : 0;
