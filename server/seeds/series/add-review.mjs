// Append each slug's new comparison review rows (_report.review entries not in git HEAD) to review-checklist.csv.
// Slugs skipped with _report.comparison_skip get one "ไฟล์ขาด" row. Append only: never edits existing rows.
// Run from server/: node seeds/series/add-review.mjs <slug> [<slug> ...]
import fs from "node:fs";
import { execSync } from "node:child_process";
import pool from "../../src/config/db.js";

const dir = new URL("./", import.meta.url), csv = new URL("review-checklist.csv", dir);
const q = (v) => { v = String(v ?? ""); return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v; };
const names = Object.fromEntries((await pool.query("SELECT slug, name FROM series")).rows.map((r) => [r.slug, r.name]));
const today = new Date().toISOString().slice(0, 10), rows = [];
for (const slug of process.argv.slice(2)) {
  const r = JSON.parse(fs.readFileSync(new URL(`${slug}.json`, dir)))._report || {};
  let old = [];
  try { old = (JSON.parse(execSync(`git show HEAD:./${slug}.json`, { cwd: dir, stdio: ["pipe", "pipe", "ignore"] }))._report?.review || []).map((x) => JSON.stringify(x)); } catch {}
  const src = (r.comparison_sources || []).map((s) => s.label || s.url).join("; "), name = names[slug] || slug;
  for (const x of r.review || []) {
    if (old.includes(JSON.stringify(x))) continue;
    rows.push([today, name, slug, /discontinu|เลิกผลิต/i.test(x.why) ? "เลิกผลิต" : "ไม่แน่ใจ", `comparison ${x.field}`, x.text, x.why, x.source || src, "ยังไม่ตรวจ"]);
  }
  if (r.comparison_skip && r.needs_manual_download?.length)
    rows.push([today, name, slug, "ไฟล์ขาด", "comparison", "", `ยังไม่มีตารางเทียบรุ่น: ${r.comparison_skip}`, r.needs_manual_download.map((d) => d.url || d).join(" ; "), "ยังไม่ตรวจ"]);
}
const eol = fs.readFileSync(csv, "utf8").includes("\r\n") ? "\r\n" : "\n";
if (rows.length) fs.appendFileSync(csv, rows.map((r) => r.map(q).join(",")).join(eol) + eol);
console.log("appended", rows.length);
await pool.end();
