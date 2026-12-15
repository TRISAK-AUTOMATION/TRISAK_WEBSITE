// One-off: bring existing series.key_specs to the box rules (HIGHLIGHTS.md, "ตัวเลขเด่น").
// Only mechanical moves, never new wording:
//   - a trailing "(...)" on value or label moves to note (EN and TH must both have one, or neither)
//   - "X to Y unit" in value becomes "X–Y unit"
// A box still breaking a rule is left as it is and listed for a person to check.
// Run from server/: node seeds/series/split-key-specs.mjs            (dry run, prints the plan)
//                   node seeds/series/split-key-specs.mjs --apply    (writes the clean boxes)
//                   node seeds/series/split-key-specs.mjs --csv      (review rows for review-checklist.csv)
import pool from "../../src/config/db.js";
import { checkKeySpecs } from "./highlight-rules.mjs";

const PAREN = /^(.*\S)\s*\(([^()]+)\)\s*$/;
const sameBox = (a, b) => ["value", "label_en", "label_th", "note_en", "note_th"].every((x) => (a[x] || "") === (b[x] || ""));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const join = (...parts) => cap(parts.filter(Boolean).join("; "));

export function splitBox(k) {
  const out = { value: k.value || "", label_en: k.label_en || "", label_th: k.label_th || "", note_en: k.note_en || "", note_th: k.note_th || "" };
  const v = out.value.match(PAREN);
  if (v) [out.value, out.note_en, out.note_th] = [v[1], join(v[2], out.note_en), join(v[2], out.note_th)];
  const le = out.label_en.match(PAREN), lt = out.label_th.match(PAREN);
  if (le && lt) [out.label_en, out.label_th, out.note_en, out.note_th] = [le[1], lt[1], join(out.note_en, le[2]), join(out.note_th, lt[2])];
  out.value = out.value.replace(/^([\d.,]+)\s+to\s+([\d.,]+)(?=\s|$)/, "$1–$2");
  return out;
}

// problems of one box (checkKeySpecs minus the count rule)
const boxErrors = (k) => checkKeySpecs([k, k, k]).filter((e) => e.startsWith("key_spec #1")).map((e) => e.replace("key_spec #1: ", ""));

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) {
  const mode = process.argv[2] || "";
  const { rows } = await pool.query("SELECT id, slug, name, key_specs FROM series WHERE jsonb_array_length(coalesce(key_specs,'[]'::jsonb)) > 0 ORDER BY id");
  const review = [];
  let changed = 0, clean = 0, flagged = 0;
  for (const s of rows) {
    const next = s.key_specs.map((k, i) => {
      const n = splitBox(k);
      const errs = boxErrors(n);
      if (errs.length) { flagged++; review.push({ s, i, k, why: errs.join("; ") }); return k; } // leave it for a person
      clean++;
      if (!sameBox(n, k)) {
        changed++;
        if (!mode) console.log(`${s.slug}#${i + 1}: "${k.value}" | ${k.label_en}  ->  "${n.value}" | ${n.label_en} | ${n.note_en}`);
      }
      return n;
    });
    if (s.key_specs.length > 4) review.push({ s, i: -1, why: `${s.key_specs.length} boxes, page shows the first 4: choose 4` });
    if (mode === "--apply" && next.some((n, i) => !sameBox(n, s.key_specs[i])))
      await pool.query("UPDATE series SET key_specs = $1 WHERE id = $2", [JSON.stringify(next), s.id]);
  }
  if (mode === "--csv") {
    const q = (v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    for (const r of review)
      console.log([new Date().toISOString().slice(0, 10), r.s.name, r.s.slug, "แยกเองไม่ได้", r.i < 0 ? "key_specs" : `key_specs[${r.i}]`,
        r.i < 0 ? "" : `${r.k.value} | ${r.k.label_en}`, r.why, "", "ยังไม่ตรวจ"].map((v) => q(String(v))).join(","));
  } else console.log(`\nboxes ok: ${clean} (changed ${changed}) | need a person: ${flagged} | series over 4 boxes: ${review.filter((r) => r.i < 0).length}`);
  await pool.end();
}
