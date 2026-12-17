// Check the `comparison` of series JSON files without touching the DB (for sub-agents).
// Run from server/: node seeds/series/check-comparison.mjs <slug> [<slug> ...]
import fs from "node:fs";
import { checkComparison, hoistCommon } from "./highlight-rules.mjs";

let failed = false;
for (const slug of process.argv.slice(2)) {
  const j = JSON.parse(fs.readFileSync(new URL(`./${slug}.json`, import.meta.url)));
  if (!j.comparison) { console.log(`${slug}: no comparison`); continue; }
  const { comparison: c, moved, review } = hoistCommon(j.comparison);
  moved.forEach((m) => console.log(`${slug}: would move column ${m.key} to common (${m.value})`));
  review.forEach((r) => console.log(`${slug}: REVIEW ${r.key}: ${r.why}`));
  const err = checkComparison(c);
  console.log(`${slug}: ${err.length ? "FAIL" : "OK"} | common ${c.common?.length || 0}, columns ${c.columns?.length || 0}, models ${c.models?.length || 0}, accessories ${c.accessories?.length || 0}`);
  err.forEach((e) => console.log("   - " + e));
  failed ||= err.length > 0;
}
process.exitCode = failed ? 1 : 0;
