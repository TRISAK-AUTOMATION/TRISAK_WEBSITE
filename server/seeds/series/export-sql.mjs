// Export the guide series rows (and their product links) as re-runnable SQL.
// Run from server/: node seeds/series/export-sql.mjs > seeds/series/series-backup.sql
import pg from "pg";
import pool from "../../src/config/db.js";

const IDS = [7, 8, 9, 11, 13, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126];
const lit = (v) => (v === null || v === undefined ? "NULL"
  : typeof v === "object" && !(v instanceof Date) ? pg.escapeLiteral(JSON.stringify(v)) + "::jsonb"
  : v instanceof Date ? pg.escapeLiteral(v.toISOString())
  : typeof v === "boolean" || typeof v === "number" ? String(v) : pg.escapeLiteral(String(v)));

const { rows } = await pool.query("SELECT * FROM series WHERE id = ANY($1) ORDER BY id", [IDS]);
const out = ["-- series rows " + IDS.join(", ") + " exported " + new Date().toISOString(), "BEGIN;"];
for (const r of rows) {
  const cols = Object.keys(r);
  out.push(`INSERT INTO series (${cols.join(", ")})\nVALUES (${cols.map((c) => lit(r[c])).join(", ")})\n` +
    `ON CONFLICT (id) DO UPDATE SET ${cols.filter((c) => c !== "id").map((c) => `${c} = EXCLUDED.${c}`).join(", ")};`);
}
out.push("SELECT setval(pg_get_serial_sequence('series', 'id'), GREATEST((SELECT max(id) FROM series), 1));");
const { rows: links } = await pool.query(
  "SELECT series_id, array_agg(id ORDER BY id) ids FROM products WHERE series_id = ANY($1) GROUP BY series_id", [IDS]);
for (const l of links) out.push(`UPDATE products SET series_id = ${l.series_id} WHERE id IN (${l.ids.join(", ")}) AND series_id IS NULL;`);
// model comparison (migration 075): replaced as a whole per series
for (const t of ["series_common_specs", "series_spec_columns", "series_models", "series_accessories"]) {
  const { rows: cr } = await pool.query(`SELECT * FROM ${t} WHERE series_id = ANY($1) ORDER BY series_id, sort_order, id`, [IDS]);
  out.push(`DELETE FROM ${t} WHERE series_id IN (${IDS.join(", ")});`);
  for (const r of cr) {
    const cols = Object.keys(r).filter((c) => c !== "id");
    out.push(`INSERT INTO ${t} (${cols.join(", ")}) VALUES (${cols.map((c) => lit(r[c])).join(", ")});`);
  }
}
out.push("COMMIT;");
console.log(out.join("\n\n"));
await pool.end();
