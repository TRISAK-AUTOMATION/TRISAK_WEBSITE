// Countable rules from HIGHLIGHTS.md. checkHighlights(list) -> list of problems ("" none).
import fs from "node:fs";

// icon names the site can show = keys of ICONS in the client icon module
const iconFile = fs.readFileSync(new URL("../../../client/src/components/highlightIcons.jsx", import.meta.url), "utf8");
export const ICON_NAMES = new Set([...iconFile.matchAll(/^\s+"([a-z0-9-]+)": Icon/gm)].map((m) => m[1]));

const HYPE = /\b(powerful|seamless(ly)?|best-in-class|innovative|cutting-edge|world-class|revolutionary|state-of-the-art|ultimate|unparalleled)\b/i;
const TEXT = ["title_en", "title_th", "body_en", "body_th", "note_en", "note_th"];
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean).length;
// three all-caps words in a row = a shouted sentence (a lone ISO, PLC or EtherCAT is fine)
const shouted = (s) => /\b[A-Z]{3,}\s+[A-Z]{3,}\s+[A-Z]{3,}\b/.test(s || "");

export function checkHighlights(list) {
  const err = [];
  if (!Array.isArray(list)) return ["highlights: not an array"];
  if (list.length < 4 || list.length > 8) err.push(`highlights: ${list.length} items (rule: 4-8)`);
  const seen = new Set();
  list.forEach((h, i) => {
    const at = `highlight #${i + 1}`;
    if (!ICON_NAMES.has(h.icon)) err.push(`${at}: icon "${h.icon}" not in highlightIcons.jsx`);
    if (seen.has(h.icon)) err.push(`${at}: icon "${h.icon}" used twice`);
    seen.add(h.icon);
    for (const k of ["title_en", "title_th", "body_en", "body_th"]) if (!h[k]?.trim()) err.push(`${at}: ${k} empty`);
    if (words(h.title_en) > 3) err.push(`${at}: title_en over 3 words`);
    if (words(h.body_en) > 10) err.push(`${at}: body_en over 10 words`);
    if (/\b(ISO|IEC|EN|IP)\s?\d/.test(h.title_en || "")) err.push(`${at}: standard number in title_en`);
    if (!!h.note_en?.trim() !== !!h.note_th?.trim()) err.push(`${at}: note_en / note_th must both be set or both empty`);
    for (const k of TEXT) {
      const v = h[k] || "";
      if (/\.\s*$/.test(v)) err.push(`${at}: ${k} ends with a full stop`);
      if (shouted(v)) err.push(`${at}: ${k} written in capitals`);
      if (HYPE.test(v)) err.push(`${at}: ${k} uses a hype word`);
      if (/[()]/.test(v) && !k.startsWith("note")) err.push(`${at}: ${k} has brackets (condition belongs in note)`);
    }
  });
  return err;
}

// Key figure boxes (PROCESS.md, "Key Highlights"): 3-4 boxes, value <= 12 chars, label 1-3 words, note <= 40 chars.
// model/part codes, e.g. FH-UMLIC-08, FH-5552, CJ2M-CPU31; standards (RS-232C, ISO, IEC, IEEE) are fine
export const PART_CODE = /\b(?!(?:RS|ISO|IEC|IEEE|EN|UL)-)[A-Z][A-Z0-9]*-[A-Z0-9-]*\d[A-Z0-9-]*/;

export function checkKeySpecs(list) {
  const err = [];
  if (!Array.isArray(list)) return ["key_specs: not an array"];
  if (list.length < 3 || list.length > 4) err.push(`key_specs: ${list.length} items (rule: 3-4)`);
  list.forEach((k, i) => {
    const at = `key_spec #${i + 1}`;
    const value = (k.value || "").trim();
    if (!value) err.push(`${at}: value empty`);
    if (value.length > 12) err.push(`${at}: value "${value}" over 12 characters`);
    if (/[()]/.test(value)) err.push(`${at}: value has brackets (move to note)`);
    if (PART_CODE.test(value)) err.push(`${at}: value "${value}" is a model/part code (move to note)`);
    if (/…|\.\.\./.test(value)) err.push(`${at}: value cut with "…"`);
    if (!k.label_en?.trim() || !k.label_th?.trim()) err.push(`${at}: label_en / label_th empty`);
    if (words(k.label_en) > 3) err.push(`${at}: label_en over 3 words`);
    for (const n of ["note_en", "note_th"]) if ((k[n] || "").length > 40) err.push(`${at}: ${n} over 40 characters`);
    if (!!k.note_en?.trim() !== !!k.note_th?.trim()) err.push(`${at}: note_en / note_th must both be set or both empty`);
  });
  return err;
}

// Model comparison (SPECS.md): { common, columns, models, accessories }.
export function checkComparison(c) {
  const err = [];
  if (!c) return err;
  const { common = [], columns = [], models = [], accessories = [] } = c;
  const keys = columns.map((col) => col.key);
  if (new Set(keys).size !== keys.length) err.push("comparison: column keys repeat");
  const perTab = {};
  for (const col of columns) {
    if (!col.key || !col.label_en?.trim()) err.push(`column "${col.key}": key / label_en empty`);
    if (/\(.*\)$/.test(col.label_en || "") && !col.unit) err.push(`column "${col.key}": unit belongs in unit, not in the label`);
    perTab[col.tab || ""] = (perTab[col.tab || ""] || 0) + 1;
    for (const lang of ["en", "th"]) if (columnHead(col, lang).length > 30) err.push(`column "${col.key}": header "${columnHead(col, lang)}" over 30 characters (add short_label_${lang})`);
    if (col.align && !["left", "right"].includes(col.align)) err.push(`column "${col.key}": align must be left or right`);
    const vals = models.map((m) => cellOf(m.specs?.[col.key]));
    if (models.length > 1 && new Set(vals).size === 1 && vals[0] !== "–") err.push(`column "${col.key}": same value for every model (moves to common)`);
  }
  for (const [tab, n] of Object.entries(perTab)) if (n > 8) err.push(`comparison: ${n} columns in tab "${tab}" (max 8, split into tabs)`);
  if (models.length && models.length < 2) err.push("comparison: 1 model (use a label – value list)");
  const codes = models.map((m) => m.model_code);
  // variants (base_model): all or none, and each group in consecutive rows
  const bases = models.map((m) => m.base_model || "");
  if (bases.some(Boolean) && !bases.every(Boolean)) err.push("comparison: base_model set on some models only");
  bases.forEach((b, i) => { if (b && bases.indexOf(b) < i && bases[i - 1] !== b) err.push(`model "${models[i].model_code}": rows of group ${b} are not together`); });
  if (new Set(codes).size !== codes.length) err.push("comparison: model codes repeat");
  for (const m of models) {
    if (/\w\/\w*$/.test(m.model_code) && /[A-Z]\/[A-Z]/.test(m.model_code)) err.push(`model "${m.model_code}": variants such as L/S go in separate rows`);
    for (const col of columns) {
      const v = String(m.specs?.[col.key] ?? "").trim();
      if (!v) err.push(`model "${m.model_code}": ${col.key} empty (use "–")`);
      if (/[;,]/.test(v) && (PART_CODE.test(v) || /\b[A-Z]{2,}\d{2,}[A-Z]*\b/.test(v))) err.push(`model "${m.model_code}": ${col.key} holds values of several models`);
      if (col.unit && v.endsWith(col.unit)) err.push(`model "${m.model_code}": ${col.key} repeats the unit ${col.unit} (unit is in the header)`);
    }
    for (const k of Object.keys(m.specs || {})) if (!keys.includes(k)) err.push(`model "${m.model_code}": spec "${k}" has no column`);
  }
  const colLabels = new Set(columns.map((col) => col.label_en?.toLowerCase()));
  for (const r of common) {
    if (!r.label_en?.trim() || !String(r.value ?? "").trim()) err.push(`common "${r.label_en}": label / value empty`);
    if (colLabels.has(r.label_en?.toLowerCase())) err.push(`common "${r.label_en}": also a comparison column (one place only)`);
    if (codes.some((code) => String(r.value).includes(code))) err.push(`common "${r.label_en}": names a model, so it is not common to all`);
  }
  for (const a of accessories) if (!a.model_code?.trim() || !a.category_en?.trim()) err.push(`accessory "${a.model_code}": model / category empty`);
  const accCodes = new Set(accessories.map((a) => a.model_code));
  for (const code of codes) if (accCodes.has(code)) err.push(`"${code}" is both a model and an accessory`);
  return err;
}

const cellOf = (v) => (v == null || String(v).trim() === "" ? "–" : String(v).trim());
/** Header text of a comparison column in one language: short label, else "label (unit)". */
export const columnHead = (col, lang) =>
  col[`short_label_${lang}`]?.trim() || `${col[`label_${lang}`] || col.label_en || ""}${col.unit ? ` (${col.unit})` : ""}`;

/**
 * SPECS.md rule 5: a column with the same value for every model moves to the common specs.
 * A column the same except for "–" stays and is returned in review (a person decides).
 * Returns { comparison, moved: [{ key, value }], review: [{ key, why }] } without changing the input.
 */
export function hoistCommon(c) {
  const out = structuredClone(c);
  const moved = [], review = [];
  if (!out.models?.length || out.models.length < 2) return { comparison: out, moved, review };
  out.common ||= [];
  out.columns = (out.columns || []).filter((col) => {
    const vals = out.models.map((m) => cellOf(m.specs?.[col.key]));
    const known = [...new Set(vals.filter((v) => v !== "–"))];
    if (known.length === 1 && vals.includes("–")) {
      review.push({ key: col.key, why: `same value "${known[0]}" for every model except ${vals.filter((v) => v === "–").length} with "–"` });
      return true;
    }
    if (known.length !== 1) return true;
    const value = col.unit ? `${known[0]} ${col.unit}` : known[0];
    out.common.push({ label_en: col.label_en, label_th: col.label_th || "", value });
    out.models.forEach((m) => delete m.specs[col.key]);
    moved.push({ key: col.key, value });
    return false;
  });
  return { comparison: out, moved, review };
}
