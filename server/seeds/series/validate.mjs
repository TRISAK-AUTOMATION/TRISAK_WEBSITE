// Check a series JSON written by a sub-agent before it goes into the DB.
// Run from server/: node seeds/series/validate.mjs e3zr [e3zm ...]
import fs from "node:fs";
import pool from "../../src/config/db.js";
import { checkComparison, checkHighlights, checkKeySpecs } from "./highlight-rules.mjs";

const OFFICIAL = /^https:\/\/([a-z0-9-]+\.)*(omron\.com|omron\.eu|omron\.co\.jp|omron\.com\.au|yaskawa\.com|yaskawa\.co\.jp|yaskawa\.eu\.com|yaskawa-global\.com|e-mechatronics\.com)\//i;
const STR = ["name", "slug", "tagline", "tagline_th", "description", "description_th", "applications_en", "applications_th", "catalog_url", "model_prefixes"];
const ARR = { key_specs: ["value", "label_en", "label_th"], highlights: ["image", "icon", "title_en", "title_th", "body_en", "body_th", "note_en", "note_th"],
  spec_groups: ["title_en", "title_th", "rows"], application_items: ["image", "title_en", "title_th"], sources: ["label", "url"] };
const BAD_UNIT = /\b\d+\s?(us|u s|deg ?C|V DC|Vdc|msec)\b|\d(mm|ms|VDC)\b/; // unit spellings that differ from the house style

let failed = false;
for (const slug of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(new URL(`./${slug}.json`, import.meta.url)));
  const err = [];
  for (const k of STR) if (typeof j[k] !== "string" && j[k] !== null) err.push(`${k}: not a string`);
  for (const [k, keys] of Object.entries(ARR)) {
    if (!Array.isArray(j[k])) { err.push(`${k}: not an array`); continue; }
    j[k].forEach((it, i) => keys.forEach((kk) => { if (!(kk in it)) err.push(`${k}[${i}].${kk} missing`); }));
  }
  for (const g of j.spec_groups || []) for (const r of g.rows || []) for (const kk of ["value", "label_en", "label_th"]) if (!(kk in r)) err.push(`spec row in "${g.title_en}" missing ${kk}`);
  if (j.highlights?.length) err.push(...checkHighlights(j.highlights)); // HIGHLIGHTS.md
  if (j.key_specs?.length) err.push(...checkKeySpecs(j.key_specs)); // PROCESS.md key figures
  err.push(...checkComparison(j.comparison)); // SPECS.md model comparison
  if (j.slug !== slug) err.push(`slug "${j.slug}" != file name`);
  for (const s of j.sources || []) if (!OFFICIAL.test(s.url)) err.push(`non-official source: ${s.url}`);
  const text = JSON.stringify({ ...j, _report: undefined });
  const units = text.match(new RegExp(BAD_UNIT, "g"));
  if (units) err.push(`unit style: ${[...new Set(units)].join(", ")}`);
  const { rows } = await pool.query("SELECT id, name FROM series WHERE lower(slug) = lower($1) OR lower(name) = lower($2)", [j.slug, j.name]);
  if (rows.length) err.push(`already in DB: ${rows.map((r) => `${r.id} ${r.name}`).join(", ")}`);
  const empty = [...STR.filter((k) => !j[k]), ...Object.keys(ARR).filter((k) => !j[k]?.length)];
  console.log(`${slug}: ${err.length ? "FAIL" : "OK"} | status=${j._report?.status} | empty=${empty.join(",") || "-"}`);
  err.forEach((e) => console.log("   - " + e));
  failed ||= err.length > 0;
}
await pool.end();
process.exitCode = failed ? 1 : 0;
