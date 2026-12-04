# Series guide content (Omron, Dec 2026)

Content for series 11, 15, 18–25 written into the **local** database only.

| File | What it is |
|---|---|
| `series-data.sql` | Current rows (source of truth). Restores **this local DB** by id. |
| `series-backup-2026-12-04.sql` | Same rows before the E3X sources fix. |
| `linked-products-2026-12-04.csv` | Products auto-linked to E3FA / E3S (all had `series_id` NULL before), with review flags. |
| `*-insert.mjs`, `*-update.mjs` | The scripts that first wrote the rows. History only: later edits (images, E3X sources) are not in them, and `e2e-next-update.mjs` / `e3s-update.mjs` are not safe to re-run. |
| `export-sql.mjs` | Regenerates the SQL: `cd server && node seeds/series/export-sql.mjs > seeds/series/series-data.sql` |

Ids, `brand_id`, `category_id` and product ids are local values: do not run the SQL against another database without remapping them. Images live in `server/uploads/` (git-ignored) and must be copied separately.
