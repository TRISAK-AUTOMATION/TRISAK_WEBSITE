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
