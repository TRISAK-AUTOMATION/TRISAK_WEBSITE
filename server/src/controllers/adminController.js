import pool from "../config/db.js";
import { cleanPosition } from "../utils/imagePosition.js";
import { deleteAllProductDocumentFiles } from "./productDocumentsController.js";
import { logActivity } from "../utils/activityLog.js";
import { generateSlugFromItemNo, normalizeItemNo, validateItemNo } from "../utils/productSlug.js";

// ---------------- auth ----------------

// Sign-in / sign-out and admin accounts: see adminUsersController.js.

// ---------------- taxonomy (brand / category / series) ----------------
// Full CRUD + status toggle + reorder, to back the dedicated admin list
// and edit pages for each entity.

export async function reorderRow(table, id, direction, scopeColumns = []) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const currentRes = await client.query(`SELECT * FROM ${table} WHERE id = $1`, [id]);
    if (!currentRes.rows.length) {
      await client.query("ROLLBACK");
      return "not-found";
    }
    const current = currentRes.rows[0];
    const cmp = direction === "up" ? "<" : ">";
    const order = direction === "up" ? "DESC" : "ASC";
    // IS NOT DISTINCT FROM (rather than =) so a NULL scope value (e.g. a
    // top-level category with parent_id = NULL) still matches correctly —
    // plain "=" never matches NULL in SQL.
    const scopeConds = scopeColumns
      .map((col, i) => `${col} IS NOT DISTINCT FROM $${i + 2}`)
      .join(" AND ");
    const scopeVals = scopeColumns.map((col) => current[col]);
    const scopeSql = scopeConds ? ` AND ${scopeConds}` : "";
    const neighborRes = await client.query(
      `SELECT id, sort_order FROM ${table} WHERE sort_order ${cmp} $1${scopeSql} ORDER BY sort_order ${order} LIMIT 1`,
      [current.sort_order, ...scopeVals]
    );
    if (!neighborRes.rows.length) {
      await client.query("ROLLBACK");
      return "edge"; // already first/last within its scope — nothing to swap with
    }
    const neighbor = neighborRes.rows[0];
    await client.query(`UPDATE ${table} SET sort_order = $1, updated_at = now() WHERE id = $2`, [
      neighbor.sort_order,
      current.id,
    ]);
    await client.query(`UPDATE ${table} SET sort_order = $1, updated_at = now() WHERE id = $2`, [
      current.sort_order,
      neighbor.id,
    ]);
    await client.query("COMMIT");
    return "ok";
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export function parseDirection(req, res) {
  const { direction } = req.body || {};
  if (direction !== "up" && direction !== "down") {
    res.status(400).json({ error: "direction must be 'up' or 'down'" });
    return null;
  }
  return direction;
}

// ---- brands ----

export async function listBrandsAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM brands ORDER BY sort_order");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load brands" });
  }
}

export async function getBrandAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM brands WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Brand not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load brand" });
  }
}

export async function createBrand(req, res) {
  const { name, slug, logoUrl, isActive = true, sortOrder = 0 } = req.body || {};
  if (!name || !slug) return res.status(400).json({ error: "name and slug are required" });
  try {
    const { rows } = await pool.query(
      "INSERT INTO brands (name, slug, logo_url, is_active, sort_order) VALUES ($1, $2, $3, $4, $5) RETURNING *",
      [name, slug, logoUrl || null, isActive, sortOrder]
    );
    logActivity("brand_added", `เพิ่มแบรนด์ "${name}"`);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function updateBrand(req, res) {
  const { id } = req.params;
  const { name, slug, logoUrl, isActive = true, sortOrder = 0 } = req.body || {};
  if (!name || !slug) return res.status(400).json({ error: "name and slug are required" });
  try {
    const { rows } = await pool.query(
      "UPDATE brands SET name = $1, slug = $2, logo_url = $3, is_active = $4, sort_order = $5, updated_at = now() WHERE id = $6 RETURNING *",
      [name, slug, logoUrl || null, isActive, sortOrder, id]
    );
    if (!rows.length) return res.status(404).json({ error: "Brand not found" });
    logActivity("brand_edited", `แก้ไขแบรนด์ "${name}"`);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function toggleBrandStatus(req, res) {
  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ error: "isActive (boolean) is required" });
  }
  try {
    const { rows } = await pool.query(
      "UPDATE brands SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id, is_active",
      [isActive, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Brand not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update brand status" });
  }
}

export async function reorderBrand(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  try {
    const result = await reorderRow("brands", req.params.id, direction, []);
    if (result === "not-found") return res.status(404).json({ error: "Brand not found" });
    res.json({ success: true, moved: result === "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function deleteBrand(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS count FROM products WHERE brand_id = $1",
      [id]
    );
    if (rows[0].count > 0) {
      return res.status(409).json({
        error: `Can't delete — ${rows[0].count} product(s) still use this brand. Reassign or delete them first.`,
      });
    }
    const result = await pool.query("DELETE FROM brands WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Brand not found" });
    logActivity("brand_deleted", `ลบแบรนด์ (ID ${id})`);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

// ---- categories ----

export async function listCategoriesAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM categories ORDER BY sort_order");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load categories" });
  }
}

export async function getCategoryAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM categories WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Category not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load category" });
  }
}

// Recursively collect every descendant id of a category (used to stop a
// category being set as its own descendant's parent, which would create
// a cycle in the tree).
async function getDescendantIds(categoryId) {
  const { rows } = await pool.query(
    `WITH RECURSIVE descendants AS (
       SELECT id FROM categories WHERE parent_id = $1
       UNION ALL
       SELECT c.id FROM categories c JOIN descendants d ON c.parent_id = d.id
     )
     SELECT id FROM descendants`,
    [categoryId]
  );
  return rows.map((r) => r.id);
}

// icon_key is a short identifier from the frontend icon library
// (e.g. "plc-hmi"). Empty / missing means "no icon chosen".
const ICON_KEY_PATTERN = /^[a-z0-9-]{1,50}$/;

export async function createCategory(req, res) {
  const { name, slug, imageUrl, iconKey, parentId, isActive = true, sortOrder = 0 } = req.body || {};
  if (!name || !slug) return res.status(400).json({ error: "name and slug are required" });
  if (iconKey && !ICON_KEY_PATTERN.test(iconKey)) {
    return res.status(400).json({ error: "Invalid icon selected" });
  }
  try {
    const { rows } = await pool.query(
      "INSERT INTO categories (name, slug, image_url, icon_key, parent_id, is_active, sort_order) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *",
      [name, slug, imageUrl || null, iconKey || null, parentId || null, isActive, sortOrder]
    );
    logActivity("category_added", `เพิ่มหมวดหมู่ "${name}"`);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function updateCategory(req, res) {
  const { id } = req.params;
  const { name, slug, imageUrl, iconKey, parentId, isActive = true, sortOrder = 0 } = req.body || {};
  if (!name || !slug) return res.status(400).json({ error: "name and slug are required" });
  if (iconKey && !ICON_KEY_PATTERN.test(iconKey)) {
    return res.status(400).json({ error: "Invalid icon selected" });
  }

  try {
    if (parentId) {
      if (Number(parentId) === Number(id)) {
        return res.status(400).json({ error: "A category can't be its own parent" });
      }
      const descendantIds = await getDescendantIds(id);
      if (descendantIds.includes(Number(parentId))) {
        return res
          .status(400)
          .json({ error: "Can't set a subcategory of this category as its parent (would create a loop)" });
      }
    }

    const { rows } = await pool.query(
      // iconKey omitted (undefined) keeps the stored icon; null / "" clears it.
      `UPDATE categories SET name = $1, slug = $2, image_url = $3, parent_id = $4,
         is_active = $5, sort_order = $6,
         icon_key = CASE WHEN $8::boolean THEN $9 ELSE icon_key END,
         updated_at = now()
       WHERE id = $7 RETURNING *`,
      [name, slug, imageUrl || null, parentId || null, isActive, sortOrder, id,
       iconKey !== undefined, iconKey || null]
    );
    if (!rows.length) return res.status(404).json({ error: "Category not found" });
    // products-guide texts for a product type (migration 056); only when sent
    const guide = [
      ["name_th", req.body.nameTh, 100],
      ["summary_en", req.body.summaryEn, 255],
      ["summary_th", req.body.summaryTh, 255],
      ["hero_bg_image", req.body.heroBgImage, 255], // migration 072
      ["hero_bg_position", req.body.heroBgPosition === undefined ? undefined : cleanPosition(req.body.heroBgPosition) || "", 20],
    ].filter(([, v]) => v !== undefined);
    if (guide.length) {
      const r = await pool.query(
        `UPDATE categories SET ${guide.map(([c], i) => `${c} = $${i + 2}`).join(", ")} WHERE id = $1 RETURNING *`,
        [id, ...guide.map(([, v, max]) => (typeof v === "string" ? v.trim().slice(0, max) : "") || null)]
      );
      rows[0] = r.rows[0];
    }
    logActivity("category_edited", `แก้ไขหมวดหมู่ "${name}"`);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function toggleCategoryStatus(req, res) {
  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ error: "isActive (boolean) is required" });
  }
  try {
    const { rows } = await pool.query(
      "UPDATE categories SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id, is_active",
      [isActive, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Category not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update category status" });
  }
}

export async function reorderCategory(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  try {
    // scoped to siblings under the same parent (including other
    // top-level categories, where parent_id is NULL for all of them)
    const result = await reorderRow("categories", req.params.id, direction, ["parent_id"]);
    if (result === "not-found") return res.status(404).json({ error: "Category not found" });
    res.json({ success: true, moved: result === "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function deleteCategory(req, res) {
  const { id } = req.params;
  try {
    const [productCount, childCount] = await Promise.all([
      pool.query("SELECT COUNT(*)::int AS count FROM products WHERE category_id = $1", [id]),
      pool.query("SELECT COUNT(*)::int AS count FROM categories WHERE parent_id = $1", [id]),
    ]);
    if (productCount.rows[0].count > 0) {
      return res.status(409).json({
        error: `Can't delete — ${productCount.rows[0].count} product(s) still use this category. Reassign or delete them first.`,
      });
    }
    if (childCount.rows[0].count > 0) {
      return res.status(409).json({
        error: `Can't delete — ${childCount.rows[0].count} subcategory(ies) are still under this category. Delete or move them first.`,
      });
    }
    const result = await pool.query("DELETE FROM categories WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Category not found" });
    logActivity("category_deleted", `ลบหมวดหมู่ (ID ${id})`);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

// ---- series ----

// Products-guide content of a series (migration 056). Only the fields present
// in the request are written, so an older admin form that doesn't send them
// never wipes them.
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v, max = 40) => (Array.isArray(v) ? v.slice(0, max) : []);
// series.highlights and products.highlights (server/seeds/series/HIGHLIGHTS.md), as a JSON string
const cleanHighlights = (v) =>
  JSON.stringify(
    list(v, 12)
      .map((h) => ({
        image: str(h?.image, 255),
        icon: str(h?.icon, 60), // Tabler icon name, see client/src/components/highlightIcons.jsx
        title_en: str(h?.title_en, 160),
        title_th: str(h?.title_th, 160),
        body_en: str(h?.body_en, 2000),
        body_th: str(h?.body_th, 2000),
        note_en: str(h?.note_en, 200),
        note_th: str(h?.note_th, 200),
      }))
      .filter((h) => h.title_en || h.title_th)
  );
const GUIDE_FIELDS = {
  taglineTh: ["tagline_th", (v) => str(v, 255) || null],
  descriptionTh: ["description_th", (v) => str(v, 20000) || null],
  keySpecs: [
    "key_specs",
    (v) =>
      JSON.stringify(
        list(v, 8)
          .map((k) => ({
            value: str(k?.value, 60),
            label_en: str(k?.label_en, 120),
            label_th: str(k?.label_th, 120),
            note_en: str(k?.note_en, 120),
            note_th: str(k?.note_th, 120),
          }))
          .filter((k) => k.value)
      ),
  ],
  highlights: ["highlights", cleanHighlights],
  specGroups: [
    "spec_groups",
    (v) =>
      JSON.stringify(
        list(v, 12)
          .map((g) => ({
            title_en: str(g?.title_en, 120),
            title_th: str(g?.title_th, 120),
            rows: list(g?.rows, 60)
              .map((r) => ({ label_en: str(r?.label_en, 160), label_th: str(r?.label_th, 160), value: str(r?.value, 400) }))
              .filter((r) => (r.label_en || r.label_th) && r.value),
          }))
          .filter((g) => g.rows.length)
      ),
  ],
  applicationItems: [
    "application_items",
    (v) =>
      JSON.stringify(
        list(v, 24)
          .map((a) => ({ image: str(a?.image, 255), title_en: str(a?.title_en, 160), title_th: str(a?.title_th, 160) }))
          .filter((a) => a.title_en || a.title_th)
      ),
  ],
  catalogUrl: ["catalog_url", (v) => str(v, 255) || null],
  // where the content comes from, e.g. the maker's product page / datasheet;
  // only http(s) links are kept
  sources: [
    "sources",
    (v) =>
      JSON.stringify(
        list(v, 10)
          .map((s) => ({ label: str(s?.label, 160), url: str(s?.url, 500) }))
          .filter((s) => /^https?:\/\/[^\s]+$/i.test(s.url))
          .map((s) => ({ ...s, label: s.label || new URL(s.url).hostname }))
      ),
  ],
  // model codes this series' products start with, e.g. "3G3MX2-" (products auto-link by them)
  modelPrefixes: [
    "model_prefixes",
    (v) =>
      str(v, 1000)
        .split(/[\n,]+/)
        .map((p) => p.trim())
        .filter(Boolean)
        .join("\n") || null,
  ],
  isLegacy: ["is_legacy", (v) => Boolean(v)],
  replacedById: ["replaced_by_id", (v) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null)],
};
const JSON_COLUMNS = new Set(["key_specs", "highlights", "spec_groups", "application_items", "sources"]);

/** [[column, value, sqlCast]] for the guide fields present in `body`. */
function guideValues(body) {
  return Object.entries(GUIDE_FIELDS)
    .filter(([key]) => body[key] !== undefined)
    .map(([key, [column, clean]]) => [column, clean(body[key]), JSON_COLUMNS.has(column) ? "::jsonb" : ""]);
}

export async function listSeriesAdmin(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, b.name AS brand_name, c.name AS category_name
       FROM series s
       JOIN brands b ON b.id = s.brand_id
       JOIN categories c ON c.id = s.category_id
       ORDER BY s.sort_order`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load series" });
  }
}

export async function getSeriesAdmin(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT s.*, b.name AS brand_name, c.name AS category_name
       FROM series s
       JOIN brands b ON b.id = s.brand_id
       JOIN categories c ON c.id = s.category_id
       WHERE s.id = $1`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Series not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load series" });
  }
}

export async function createSeries(req, res) {
  const {
    name,
    slug,
    brandId,
    categoryId,
    tagline,
    description,
    imageUrl,
    isNew = false,
    isActive = true,
    sortOrder = 0,
  } = req.body || {};
  if (!name || !slug || !brandId || !categoryId) {
    return res.status(400).json({ error: "name, slug, brandId, categoryId are required" });
  }
  try {
    const extra = guideValues(req.body);
    const base = [
      name,
      slug,
      brandId,
      categoryId,
      tagline || null,
      description || null,
      imageUrl || null,
      isNew,
      isActive,
      sortOrder,
    ];
    const { rows } = await pool.query(
      `INSERT INTO series
        (name, slug, brand_id, category_id, tagline, description, image_url, is_new, is_active, sort_order
         ${extra.map(([c]) => `, ${c}`).join("")})
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10
         ${extra.map(([, , cast], i) => `, $${11 + i}${cast}`).join("")}) RETURNING *`,
      [...base, ...extra.map(([, v]) => v)]
    );
    logActivity("series_added", `เพิ่มซีรีย์ "${name}"`);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function updateSeries(req, res) {
  const { id } = req.params;
  const {
    name,
    slug,
    brandId,
    categoryId,
    tagline,
    description,
    imageUrl,
    isNew = false,
    isActive = true,
    sortOrder = 0,
  } = req.body || {};
  if (!name || !slug || !brandId || !categoryId) {
    return res.status(400).json({ error: "name, slug, brandId, categoryId are required" });
  }
  try {
    // a series can't replace itself
    const extra = guideValues(req.body).map((e) => (e[0] === "replaced_by_id" && String(e[1]) === String(id) ? [e[0], null, ""] : e));
    const { rows } = await pool.query(
      `UPDATE series SET
        name = $1, slug = $2, brand_id = $3, category_id = $4,
        tagline = $5, description = $6, image_url = $7, is_new = $8, is_active = $9, sort_order = $10,
        ${extra.map(([c, , cast], i) => `${c} = $${12 + i}${cast},`).join(" ")}
        updated_at = now()
       WHERE id = $11 RETURNING *`,
      [
        name,
        slug,
        brandId,
        categoryId,
        tagline || null,
        description || null,
        imageUrl || null,
        isNew,
        isActive,
        sortOrder,
        id,
        ...extra.map(([, v]) => v),
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Series not found" });
    logActivity("series_edited", `แก้ไขซีรีย์ "${name}"`);
    res.json(rows[0]);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function toggleSeriesStatus(req, res) {
  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ error: "isActive (boolean) is required" });
  }
  try {
    const { rows } = await pool.query(
      "UPDATE series SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id, is_active",
      [isActive, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Series not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update series status" });
  }
}

export async function reorderSeries(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  try {
    const result = await reorderRow("series", req.params.id, direction, ["brand_id", "category_id"]);
    if (result === "not-found") return res.status(404).json({ error: "Series not found" });
    res.json({ success: true, moved: result === "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function deleteSeries(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS count FROM products WHERE series_id = $1",
      [id]
    );
    if (rows[0].count > 0) {
      return res.status(409).json({
        error: `Can't delete — ${rows[0].count} product(s) still use this series. Reassign or delete them first.`,
      });
    }
    const result = await pool.query("DELETE FROM series WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Series not found" });
    logActivity("series_deleted", `ลบซีรีย์ (ID ${id})`);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

// ---------------- image upload ----------------

export async function uploadImage(req, res) {
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  const url = `/uploads/${req.file.filename}`; // relative: works on LAN IP and public domain alike
  res.status(201).json({ url, filename: req.file.filename });
}

// ---------------- products ----------------

export async function listProductsAdmin(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.name, p.slug, p.item_no, p.model, p.image_url, p.is_new, p.has_page, p.sort_order, p.updated_at,
              p.availability_status, p.status_updated_at,
              p.brand_id, p.category_id, p.replacement_product_id,
              b.name AS brand, c.name AS category, s.name AS series,
              EXISTS (
                SELECT 1 FROM product_documents d
                WHERE d.product_id = p.id AND d.document_type = 'Datasheet'
              ) AS has_datasheet
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN series s ON s.id = p.series_id
       ORDER BY p.sort_order`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load products" });
  }
}

export async function getProductAdmin(req, res) {
  const { id } = req.params;
  try {
    const productRes = await pool.query("SELECT * FROM products WHERE id = $1", [id]);
    if (!productRes.rows.length) return res.status(404).json({ error: "Product not found" });
    const { stock_quantity, ...product } = productRes.rows[0]; // legacy column, unused

    const [images, specs, documents, related] = await Promise.all([
      pool.query(
        "SELECT id, image_url, sort_order FROM product_images WHERE product_id = $1 ORDER BY sort_order",
        [id]
      ),
      pool.query(
        "SELECT id, label, value, sort_order FROM product_specs WHERE product_id = $1 ORDER BY sort_order",
        [id]
      ),
      pool.query(
        `SELECT id, title, document_type AS "documentType", file_name AS "fileName",
                file_url AS "fileUrl", file_size AS "fileSize", mime_type AS "mimeType",
                created_at AS "createdAt", updated_at AS "updatedAt"
         FROM product_documents WHERE product_id = $1 ORDER BY created_at`,
        [id]
      ),
      pool.query("SELECT related_product_id FROM related_products WHERE product_id = $1", [id]),
    ]);

    res.json({
      ...product,
      images: images.rows,
      specs: specs.rows,
      documents: documents.rows,
      relatedProductIds: related.rows.map((r) => r.related_product_id),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load product" });
  }
}

/**
 * Create/update payload shape:
 * {
 *   name, itemNo, brandId, categoryId, seriesId, model,
 *   (itemNo is the product's original ITEM NO; the URL slug is always generated
 *    from it — see utils/productSlug.js — and any `slug` in the payload is ignored,
 *    except that create falls back to `slug` as the ITEM NO for older clients)
 *   shortDescription, description, features: string[], imageUrl,
 *   isNew, sortOrder,
 *   itemStatus ("Active" | "Discontinued"), statusNote, replacementProductId,
 *   replacementPending (boolean)   (all optional)
 *   images: [{ imageUrl, sortOrder }],
 *   specs: [{ label, value, sortOrder }],
 *   relatedProductIds: number[],
 *   -- documents are NOT part of this payload; they're managed separately
 *   -- via /admin/products/:productId/documents, see productDocumentsController.js
 * }
 */
// Item Status is the only stored status; the database derives
// availability_status from it (Active -> available; Discontinued ->
// replacement_available when a replacement is linked or pending, else discontinued).
const ITEM_STATUSES = ["Active", "Discontinued"];
const MAX_STATUS_NOTE = 500;

// `requireItemNo` is true on create. On update an omitted / blank itemNo means
// "leave ITEM NO and the URL slug exactly as stored" (products created before
// ITEM NO existed have none).
function validateProductPayload(body, { requireItemNo }) {
  const { name, brandId, categoryId } = body || {};
  if (!name || !brandId || !categoryId) {
    return "name, brandId, and categoryId are required";
  }
  if (requireItemNo && !normalizeItemNo(body.itemNo ?? body.slug)) {
    return "itemNo (ITEM NO) is required";
  }
  return null;
}

class ProductIdentityError extends Error {
  constructor(message, status = 409) {
    super(message);
    this.status = status;
  }
}

/**
 * Works out the ITEM NO + URL slug to store.
 *   create   ITEM NO from the payload; slug generated from it.
 *   update   ITEM NO unchanged / not sent -> stored ITEM NO and slug are kept
 *            untouched. ITEM NO changed    -> slug regenerated; if the slug
 *            changes the old one is recorded in product_slug_history so the
 *            old URL redirects.
 * Every collision is reported, never resolved silently: another product with the
 * same ITEM NO, or the same slug (also case-insensitively), or a slug that is a
 * retired URL of another product.
 * Returns { itemNo, slug, oldSlug } (oldSlug only when the slug changed).
 */
async function resolveProductIdentity(client, body, current = null) {
  const sentRaw = body.itemNo !== undefined ? body.itemNo : current ? undefined : body.slug;
  const sent = sentRaw === undefined || sentRaw === null ? "" : normalizeItemNo(sentRaw);

  if (current) {
    if (!sent) {
      if (current.item_no) throw new ProductIdentityError("ITEM NO cannot be empty", 400);
      return { itemNo: current.item_no, slug: current.slug }; // legacy product, nothing to change
    }
    if (sent === current.item_no) return { itemNo: current.item_no, slug: current.slug };
  }

  const problem = validateItemNo(sent);
  if (problem) throw new ProductIdentityError(problem, 400);
  const slug = generateSlugFromItemNo(sent);
  const ownId = current ? current.id : null;

  const sameItemNo = await client.query(
    "SELECT id, item_no FROM products WHERE LOWER(item_no) = LOWER($1) AND ($2::int IS NULL OR id <> $2)",
    [sent, ownId]
  );
  if (sameItemNo.rows.length) {
    throw new ProductIdentityError(
      `ITEM NO "${sent}" is already used by another product (ITEM NO "${sameItemNo.rows[0].item_no}")`
    );
  }
  const sameSlug = await client.query(
    "SELECT id, item_no, slug FROM products WHERE LOWER(slug) = LOWER($1) AND ($2::int IS NULL OR id <> $2)",
    [slug, ownId]
  );
  if (sameSlug.rows.length) {
    const other = sameSlug.rows[0];
    throw new ProductIdentityError(
      `The URL slug "${slug}" generated from ITEM NO "${sent}" is already used by another product${other.item_no ? ` (ITEM NO "${other.item_no}")` : ` (slug "${other.slug}")`}. Products are never merged — choose a different ITEM NO`
    );
  }
  const retired = await client.query(
    `SELECT p.slug AS current_slug FROM product_slug_history h JOIN products p ON p.id = h.product_id
     WHERE LOWER(h.old_slug) = LOWER($1) AND ($2::int IS NULL OR h.product_id <> $2)`,
    [slug, ownId]
  );
  if (retired.rows.length) {
    throw new ProductIdentityError(
      `The URL slug "${slug}" was previously used by another product and still redirects to "${retired.rows[0].current_slug}". Choose a different ITEM NO`
    );
  }
  return { itemNo: sent, slug, oldSlug: current && current.slug !== slug ? current.slug : null };
}

/**
 * Status fields: itemStatus, statusNote, replacementProductId.
 * Returns { error } or { provided, itemStatus, note, replacementId, pending }.
 * `provided` is false when the payload doesn't mention itemStatus at all
 * (then existing values are left untouched). The replacement is only ever
 * what the admin picked — never inferred.
 */
async function resolveAvailability(client, body, ownId, prevReplacementId = null) {
  if (body.itemStatus === undefined) return { provided: false };
  const itemStatus = body.itemStatus;
  if (!ITEM_STATUSES.includes(itemStatus)) {
    return { error: `itemStatus must be one of: ${ITEM_STATUSES.join(", ")}` };
  }
  const note = typeof body.statusNote === "string" ? body.statusNote.trim() : "";
  if (note.length > MAX_STATUS_NOTE) {
    return { error: `statusNote must be at most ${MAX_STATUS_NOTE} characters` };
  }
  // Omitting replacementProductId keeps the stored link (e.g. while an
  // imported status is Available); sending null/"" explicitly clears it.
  const replacementProvided = body.replacementProductId !== undefined;
  let replacementId = replacementProvided ? null : prevReplacementId;
  if (replacementProvided && body.replacementProductId !== null && body.replacementProductId !== "") {
    replacementId = Number(body.replacementProductId);
    if (!Number.isInteger(replacementId) || replacementId <= 0) {
      return { error: "replacementProductId must be a valid product id" };
    }
    if (itemStatus !== "Discontinued") {
      return { error: "A replacement product can only be set for Discontinued products" };
    }
    if (ownId != null && replacementId === Number(ownId)) {
      return { error: "A product cannot be its own replacement" };
    }
    const exists = await client.query("SELECT 1 FROM products WHERE id = $1", [replacementId]);
    if (!exists.rows.length) return { error: "The selected replacement product does not exist" };
  }
  // Only a Discontinued product can be "replacement pending" (exists, not linked yet).
  const pending = itemStatus === "Discontinued" && body.replacementPending === true;
  return { provided: true, itemStatus, note: note || null, replacementId, pending };
}

// Product documents (PDFs) are NOT touched here — they're managed
// independently via /admin/products/:productId/documents (upload/replace/
// delete happen immediately, not on product save) so a product edit can
// never wipe out or orphan an uploaded file.
async function replaceProductChildren(client, productId, body) {
  await client.query("DELETE FROM product_images WHERE product_id = $1", [productId]);
  await client.query("DELETE FROM product_specs WHERE product_id = $1", [productId]);
  await client.query(
    "DELETE FROM related_products WHERE product_id = $1 OR related_product_id = $1",
    [productId]
  );

  for (const img of body.images || []) {
    if (!img.imageUrl) continue;
    await client.query(
      "INSERT INTO product_images (product_id, image_url, sort_order) VALUES ($1, $2, $3)",
      [productId, img.imageUrl, img.sortOrder || 0]
    );
  }
  for (const spec of body.specs || []) {
    if (!spec.label || !spec.value) continue;
    await client.query(
      "INSERT INTO product_specs (product_id, label, value, sort_order) VALUES ($1, $2, $3, $4)",
      [productId, spec.label, spec.value, spec.sortOrder || 0]
    );
  }
  for (const relatedId of body.relatedProductIds || []) {
    if (Number(relatedId) === Number(productId)) continue; // no self-reference
    await client.query(
      "INSERT INTO related_products (product_id, related_product_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [productId, relatedId]
    );
  }
}

export async function createProduct(req, res) {
  const body = req.body || {};
  const validationError = validateProductPayload(body, { requireItemNo: true });
  if (validationError) return res.status(400).json({ error: validationError });

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const identity = await resolveProductIdentity(client, body);
    const avail = await resolveAvailability(client, body, null);
    if (avail.error) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: avail.error });
    }
    const { rows } = await client.query(
      `INSERT INTO products
        (name, slug, brand_id, category_id, series_id, model, short_description, description, features, image_url, is_new, sort_order,
         item_status, status_note, replacement_product_id, status_updated_at, item_no, has_page,
         short_description_th, description_th, features_th, replacement_pending, highlights)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,now(),$16,$17,$18,$19,$20,$21,$22::jsonb)
       RETURNING id`,
      [
        body.name,
        identity.slug,
        body.brandId,
        body.categoryId,
        body.seriesId || null,
        body.model || null,
        body.shortDescription || null,
        body.description || null,
        body.features || [],
        body.imageUrl || null,
        body.isNew || false,
        body.sortOrder || 0,
        avail.provided ? avail.itemStatus : "Active",
        avail.provided ? avail.note : null,
        avail.provided ? avail.replacementId : null,
        identity.itemNo,
        Boolean(body.hasPage),
        body.shortDescriptionTh || null,
        body.descriptionTh || null,
        body.featuresTh || [],
        avail.provided ? avail.pending : false,
        cleanHighlights(body.highlights),
      ]
    );
    const productId = rows[0].id;
    await replaceProductChildren(client, productId, body);
    await client.query("COMMIT");
    logActivity("product_added", `เพิ่มสินค้า "${body.name}"`);
    res.status(201).json({ id: productId, itemNo: identity.itemNo, slug: identity.slug });
  } catch (err) {
    if (client) await client.query("ROLLBACK");
    if (!(err instanceof ProductIdentityError)) console.error(err);
    res.status(err.status || 400).json({ error: err.message });
  } finally {
    if (client) client.release();
  }
}

export async function updateProduct(req, res) {
  const { id } = req.params;
  const body = req.body || {};
  const validationError = validateProductPayload(body, { requireItemNo: false });
  if (validationError) return res.status(400).json({ error: validationError });

  let client;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT id, slug, item_no, item_status, status_note, replacement_product_id, replacement_pending FROM products WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (!current.rows.length) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Product not found" });
    }
    const identity = await resolveProductIdentity(client, body, current.rows[0]);
    const avail = await resolveAvailability(client, body, id, current.rows[0].replacement_product_id);
    if (avail.error) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: avail.error });
    }
    // Item Status not mentioned in the payload → keep what's stored.
    const prev = current.rows[0];
    const nextStatus = avail.provided ? avail.itemStatus : prev.item_status;
    const nextNote = avail.provided ? avail.note : prev.status_note;
    const nextReplacement = avail.provided ? avail.replacementId : prev.replacement_product_id;
    const nextPending = avail.provided ? avail.pending : prev.replacement_pending;
    const statusChanged =
      avail.provided &&
      (nextStatus !== prev.item_status ||
        (nextNote || null) !== (prev.status_note || null) ||
        (nextReplacement ?? null) !== (prev.replacement_product_id ?? null) ||
        nextPending !== prev.replacement_pending);

    const result = await client.query(
      `UPDATE products SET
        name = $1, slug = $2, brand_id = $3, category_id = $4, series_id = $5,
        model = $6, short_description = $7, description = $8, features = $9,
        image_url = $10, is_new = $11, sort_order = $12, updated_at = now(),
        item_status = $14, status_note = $15, replacement_product_id = $16,
        status_updated_at = CASE WHEN $17 THEN now() ELSE status_updated_at END,
        item_no = $18,
        has_page = COALESCE($19, has_page),
        short_description_th = $20, description_th = $21, features_th = $22,
        replacement_pending = $23,
        highlights = COALESCE($24::jsonb, highlights)
       WHERE id = $13`,
      [
        body.name,
        identity.slug,
        body.brandId,
        body.categoryId,
        body.seriesId || null,
        body.model || null,
        body.shortDescription || null,
        body.description || null,
        body.features || [],
        body.imageUrl || null,
        body.isNew || false,
        body.sortOrder || 0,
        id,
        nextStatus,
        nextNote,
        nextReplacement,
        statusChanged,
        identity.itemNo,
        typeof body.hasPage === "boolean" ? body.hasPage : null, // not sent → keep
        body.shortDescriptionTh || null,
        body.descriptionTh || null,
        body.featuresTh || [],
        nextPending,
        Array.isArray(body.highlights) ? cleanHighlights(body.highlights) : null, // not sent → keep
      ]
    );
    if (result.rowCount === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Product not found" });
    }
    if (identity.oldSlug) {
      // The URL changed: keep the old one so it redirects to the new one.
      await client.query(
        `INSERT INTO product_slug_history (product_id, old_slug) VALUES ($1, $2)
         ON CONFLICT (old_slug) DO UPDATE SET product_id = EXCLUDED.product_id`,
        [id, identity.oldSlug]
      );
    }
    // a slug the product is using again no longer needs to redirect
    await client.query("DELETE FROM product_slug_history WHERE product_id = $1 AND old_slug = $2", [id, identity.slug]);
    await replaceProductChildren(client, id, body);
    await client.query("COMMIT");
    logActivity("product_edited", `แก้ไขสินค้า "${body.name}"`);
    res.json({ success: true, itemNo: identity.itemNo, slug: identity.slug, previousSlug: identity.oldSlug || null });
  } catch (err) {
    if (client) await client.query("ROLLBACK");
    if (!(err instanceof ProductIdentityError)) console.error(err);
    res.status(err.status || 400).json({ error: err.message });
  } finally {
    if (client) client.release();
  }
}

// Give a product its own page, or take it away (it stays a finder-table row).
export async function setProductHasPage(req, res) {
  const { id } = req.params;
  const hasPage = req.body?.hasPage;
  if (!/^\d+$/.test(id)) return res.status(400).json({ error: "Invalid product id" });
  if (typeof hasPage !== "boolean") return res.status(400).json({ error: "hasPage must be true or false" });
  try {
    const { rows } = await pool.query(
      "UPDATE products SET has_page = $1, updated_at = now() WHERE id = $2 RETURNING name",
      [hasPage, id]
    );
    if (!rows.length) return res.status(404).json({ error: "Product not found" });
    logActivity("product_edited", `${hasPage ? "เปิด" : "ปิด"}หน้าสินค้า "${rows[0].name}"`);
    res.json({ id: Number(id), hasPage });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update product" });
  }
}

export async function deleteProduct(req, res) {
  const { id } = req.params;
  try {
    const existing = await pool.query("SELECT name FROM products WHERE id = $1", [id]);
    const result = await pool.query("DELETE FROM products WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Product not found" });
    // product_documents rows are gone already (ON DELETE CASCADE) — this
    // just clears the now-orphaned PDF files off disk.
    await deleteAllProductDocumentFiles(id);
    logActivity("product_deleted", `ลบสินค้า "${existing.rows[0]?.name || id}"`);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete product" });
  }
}

// ============================================================
// Solutions ("Solution Blocks" on the Automation Solution page).
// Slug is internal-only (not shown in the admin UI, has no public
// route) so it's generated here rather than exposing another field.
// ============================================================

function slugifySolutionName(name) {
  return name
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]+/g, "-")
    .replace(/(^-|-$)/g, "") || "solution";
}

async function uniqueSolutionSlug(name, excludeId = null) {
  const base = slugifySolutionName(name);
  let slug = base;
  let n = 1;
  for (;;) {
    const { rows } = await pool.query(
      excludeId ? "SELECT 1 FROM solutions WHERE slug = $1 AND id <> $2" : "SELECT 1 FROM solutions WHERE slug = $1",
      excludeId ? [slug, excludeId] : [slug]
    );
    if (!rows.length) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function listSolutionsAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM solutions ORDER BY sort_order, id");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load solutions" });
  }
}

export async function getSolutionAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM solutions WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Solution not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load solution" });
  }
}

// Clamp + default the drag-to-position crop point so bad/missing input
// never reaches the DB as anything but a valid 0–100 integer.
function clampPosition(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

// Optional "related products" link + PDF brochure (migration 049).
// Trim, empty -> NULL, enforce column lengths, and only allow site paths
// ("/products/omron") or http(s) URLs so no javascript:/data: link can
// ever be rendered on the public page. Accepts camelCase (like the other
// fields) or the snake_case column names.
const SOLUTION_LINK_FIELDS = [
  { column: "related_url", key: "relatedUrl", max: 500, url: true },
  { column: "related_label", key: "relatedLabel", max: 150 },
  { column: "related_label_th", key: "relatedLabelTh", max: 150 },
  { column: "brochure_url", key: "brochureUrl", max: 500, url: true },
];

function isSafeLinkUrl(value) {
  if (value.startsWith("/")) return !value.startsWith("//") && !value.startsWith("/\\");
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function parseSolutionLinks(body) {
  const values = {};
  for (const { column, key, max, url } of SOLUTION_LINK_FIELDS) {
    const raw = body[key] !== undefined ? body[key] : body[column];
    if (raw === undefined || raw === null) { values[column] = null; continue; }
    if (typeof raw !== "string") return { error: `${column} must be a string` };
    const trimmed = raw.trim();
    if (!trimmed) { values[column] = null; continue; }
    if (trimmed.length > max) return { error: `${column} must be at most ${max} characters` };
    if (url && !isSafeLinkUrl(trimmed)) return { error: `${column} must be a path starting with "/" or an http(s) URL` };
    values[column] = trimmed;
  }
  return { values };
}

export async function reorderSolution(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  // Own swap rather than reorderRow(): the solutions table has no updated_at.
  // Ordered by (sort_order, id) like the lists, so ties still move.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT id, sort_order FROM solutions ORDER BY sort_order, id FOR UPDATE");
    const index = rows.findIndex((r) => String(r.id) === req.params.id);
    if (index === -1) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Solution not found" });
    }
    const other = index + (direction === "up" ? -1 : 1);
    if (other < 0 || other >= rows.length) {
      await client.query("ROLLBACK");
      return res.json({ success: true, moved: false });
    }
    [rows[index], rows[other]] = [rows[other], rows[index]];
    // renumber 1..n so equal sort_order values can never block a move
    for (let i = 0; i < rows.length; i++) {
      await client.query("UPDATE solutions SET sort_order = $1 WHERE id = $2", [i + 1, rows[i].id]);
    }
    await client.query("COMMIT");
    res.json({ success: true, moved: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Failed to reorder" });
  } finally {
    client.release();
  }
}

export async function createSolution(req, res) {
  const {
    name,
    summary = null,
    services = [],
    benefits = [],
    nameTh = null,
    summaryTh = null,
    servicesTh = [],
    benefitsTh = [],
    imageUrl = null,
    imagePositionX = 50,
    imagePositionY = 50,
  } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "name is required" });
  const links = parseSolutionLinks(req.body || {});
  if (links.error) return res.status(400).json({ error: links.error });
  try {
    const slug = await uniqueSolutionSlug(name);
    const { rows: maxRows } = await pool.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM solutions");
    const { rows } = await pool.query(
      `INSERT INTO solutions (name, slug, summary, services, benefits, name_th, summary_th, services_th, benefits_th, image_url, image_position_x, image_position_y, sort_order,
         related_url, related_label, related_label_th, brochure_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17) RETURNING *`,
      [
        name.trim(),
        slug,
        summary,
        services,
        benefits,
        nameTh,
        summaryTh,
        servicesTh,
        benefitsTh,
        imageUrl,
        clampPosition(imagePositionX),
        clampPosition(imagePositionY),
        maxRows[0].n,
        links.values.related_url,
        links.values.related_label,
        links.values.related_label_th,
        links.values.brochure_url,
      ]
    );
    logActivity("solution_added", `เพิ่ม Solution Block "${name.trim()}"`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

export async function updateSolution(req, res) {
  const { id } = req.params;
  const {
    name,
    summary = null,
    services = [],
    benefits = [],
    nameTh = null,
    summaryTh = null,
    servicesTh = [],
    benefitsTh = [],
    imageUrl = null,
    imagePositionX = 50,
    imagePositionY = 50,
  } = req.body || {};
  if (!name || !name.trim()) return res.status(400).json({ error: "name is required" });
  const links = parseSolutionLinks(req.body || {});
  if (links.error) return res.status(400).json({ error: links.error });
  try {
    const { rows } = await pool.query(
      `UPDATE solutions SET name = $1, summary = $2, services = $3, benefits = $4, name_th = $5, summary_th = $6,
         services_th = $7, benefits_th = $8, image_url = $9, image_position_x = $10, image_position_y = $11,
         related_url = $12, related_label = $13, related_label_th = $14, brochure_url = $15
       WHERE id = $16 RETURNING *`,
      [
        name.trim(),
        summary,
        services,
        benefits,
        nameTh,
        summaryTh,
        servicesTh,
        benefitsTh,
        imageUrl,
        clampPosition(imagePositionX),
        clampPosition(imagePositionY),
        links.values.related_url,
        links.values.related_label,
        links.values.related_label_th,
        links.values.brochure_url,
        id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Solution not found" });
    logActivity("solution_edited", `แก้ไข Solution Block "${name.trim()}"`);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

// ---- a solution's own page (solutions.detail, migration 058) ----
// Rebuilt field by field so only the known shape, bounded strings and safe
// URLs are stored; returns { error } on anything else.
const DETAIL_MAX_ROWS = 20;
const DETAIL_MAX_ITEMS = 30;
const DETAIL_MAX_PROJECTS = 12;

function sanitizeSolutionDetail(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return { error: "detail must be an object" };
  const text = (v, max, label) => {
    if (v === undefined || v === null) return "";
    if (typeof v !== "string") throw new Error(`${label} must be a string`);
    const s = v.trim();
    if (s.length > max) throw new Error(`${label} must be at most ${max} characters`);
    return s;
  };
  const url = (v, label) => {
    const s = text(v, 500, label);
    if (s && !isSafeLinkUrl(s)) throw new Error(`${label} must be a path starting with "/" or an http(s) URL`);
    return s;
  };
  // a built-in icon name, or an uploaded icon's URL
  const icon = (v, label) => {
    const s = text(v, 500, label);
    if (s && !/^[a-z0-9-]{1,40}$/.test(s) && !isSafeLinkUrl(s)) throw new Error(`${label} is not a valid icon`);
    return s || "check";
  };
  const list = (v, max, label) => {
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) throw new Error(`${label} must be a list`);
    if (v.length > max) throw new Error(`${label} can have at most ${max} entries`);
    return v;
  };
  const strings = (v, label) => list(v, DETAIL_MAX_ITEMS, label).map((s, i) => text(s, 300, `${label} #${i + 1}`)).filter(Boolean);
  // past work: each needs a title; `id` keeps each card's identity (the per-project pages are retired)
  const projects = (v) => {
    const seen = new Set();
    return list(v, DETAIL_MAX_PROJECTS, "projects")
      .map((p, i) => {
        const label = `project #${i + 1}`;
        const out = {
          id: text(p?.id, 60, `${label} id`).toLowerCase(),
          image: url(p?.image, `${label} image`),
          // which part of the photo stays in view on the 16:10 card, null = centred
          image_position: cleanPosition(p?.image_position),
          title_en: text(p?.title_en, 150, `${label} title`),
          title_th: text(p?.title_th, 150, `${label} title (Thai)`),
          client_en: text(p?.client_en, 120, `${label} client`),
          client_th: text(p?.client_th, 120, `${label} client (Thai)`),
          result_en: text(p?.result_en, 300, `${label} result`),
          result_th: text(p?.result_th, 300, `${label} result (Thai)`),
          body_en: text(p?.body_en, 5000, `${label} details`),
          body_th: text(p?.body_th, 5000, `${label} details (Thai)`),
        };
        return out.title_en || out.title_th ? out : null;
      })
      .filter(Boolean)
      .map((p, i) => {
        // a new project gets its id from the English title, kept from then on so links stay valid
        const fromTitle = p.title_en.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50);
        let id = /^[a-z0-9-]{1,60}$/.test(p.id) ? p.id : fromTitle || `project-${i + 1}`;
        while (seen.has(id)) id = `${id}-${i + 1}`;
        seen.add(id);
        return { ...p, id };
      });
  };
  try {
    return {
      detail: {
        image: url(raw.image, "image"),
        // which part of the page photo stays in view ("X% Y%"), null = centred
        image_position: cleanPosition(raw.image_position),
        tagline_en: text(raw.tagline_en, 300, "tagline"),
        tagline_th: text(raw.tagline_th, 300, "tagline (Thai)"),
        services: list(raw.services, DETAIL_MAX_ROWS, "services").map((s, i) => ({
          icon: icon(s?.icon, `service #${i + 1} icon`),
          title_en: text(s?.title_en, 150, `service #${i + 1} title`),
          title_th: text(s?.title_th, 150, `service #${i + 1} title (Thai)`),
          items_en: strings(s?.items_en, `service #${i + 1} items`),
          items_th: strings(s?.items_th, `service #${i + 1} items (Thai)`),
        })),
        benefits: list(raw.benefits, DETAIL_MAX_ROWS, "benefits").map((b, i) => ({
          icon: icon(b?.icon, `benefit #${i + 1} icon`),
          text_en: text(b?.text_en, 200, `benefit #${i + 1}`),
          text_th: text(b?.text_th, 200, `benefit #${i + 1} (Thai)`),
          desc_en: text(b?.desc_en, 400, `benefit #${i + 1} description`),
          desc_th: text(b?.desc_th, 400, `benefit #${i + 1} description (Thai)`),
        })),
        projects: projects(raw.projects),
      },
    };
  } catch (err) {
    return { error: err.message };
  }
}

export async function updateSolutionDetail(req, res) {
  if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid id" });
  const parsed = sanitizeSolutionDetail(req.body?.detail);
  if (parsed.error) return res.status(400).json({ error: parsed.error });
  // the solution-page editor leaves `projects` out (Admin > Our Work owns them): keep the stored ones
  const keepProjects = !("projects" in req.body.detail);
  try {
    const { rows } = await pool.query(
      keepProjects
        ? "UPDATE solutions SET detail = $1::jsonb || jsonb_build_object('projects', COALESCE(detail->'projects', '[]'::jsonb)) WHERE id = $2 RETURNING *"
        : "UPDATE solutions SET detail = $1 WHERE id = $2 RETURNING *",
      [JSON.stringify(parsed.detail), req.params.id],
    );
    if (!rows.length) return res.status(404).json({ error: "Solution not found" });
    logActivity("solution_edited", `แก้ไขหน้า Solution "${rows[0].name}"`);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to save solution page" });
  }
}

export async function deleteSolution(req, res) {
  const { id } = req.params;
  try {
    const existing = await pool.query("SELECT name FROM solutions WHERE id = $1", [id]);
    const result = await pool.query("DELETE FROM solutions WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Solution not found" });
    logActivity("solution_deleted", `ลบ Solution Block "${existing.rows[0]?.name || id}"`);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete solution" });
  }
}

// ---------------- customers ("Our Customers" logo carousel) ----------------
// Image-only by design — no name/description fields, matching the public
// section which only ever renders the logos themselves.

export async function listCustomersAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM customers ORDER BY sort_order, id");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load customers" });
  }
}

export async function createCustomer(req, res) {
  const { imageUrl } = req.body || {};
  if (!imageUrl) return res.status(400).json({ error: "imageUrl is required" });
  try {
    const { rows: maxRows } = await pool.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM customers");
    const { rows } = await pool.query(
      "INSERT INTO customers (image_url, sort_order) VALUES ($1, $2) RETURNING *",
      [imageUrl, maxRows[0].n]
    );
    logActivity("customer_added", "เพิ่มโลโก้ลูกค้าใหม่");
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

export async function updateCustomer(req, res) {
  const { id } = req.params;
  const { imageUrl } = req.body || {};
  if (!imageUrl) return res.status(400).json({ error: "imageUrl is required" });
  try {
    const { rows } = await pool.query(
      "UPDATE customers SET image_url = $1, updated_at = now() WHERE id = $2 RETURNING *",
      [imageUrl, id]
    );
    if (!rows.length) return res.status(404).json({ error: "Customer not found" });
    logActivity("customer_edited", "แก้ไขโลโก้ลูกค้า");
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

export async function reorderCustomer(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  try {
    const result = await reorderRow("customers", req.params.id, direction, []);
    if (result === "not-found") return res.status(404).json({ error: "Customer not found" });
    res.json({ success: true, moved: result === "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function deleteCustomer(req, res) {
  const { id } = req.params;
  try {
    const result = await pool.query("DELETE FROM customers WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Customer not found" });
    logActivity("customer_deleted", "ลบโลโก้ลูกค้า");
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete customer" });
  }
}

// ---------------- industries (Home page Industries slider) ----------------

export async function listIndustriesAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM industries ORDER BY sort_order, id");
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load industries" });
  }
}

export async function getIndustryAdmin(req, res) {
  try {
    const { rows } = await pool.query("SELECT * FROM industries WHERE id = $1", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Industry not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load industry" });
  }
}

function industryFields(body) {
  const {
    number = "",
    name = "",
    nameTh = "",
    imageUrl = "",
    overlayColor = "#0f2f5f",
    description = "",
    descriptionTh = "",
    exploreLink = "",
    isActive = true,
    sortOrder = 0,
  } = body || {};
  return { number, name, nameTh, imageUrl, overlayColor, description, descriptionTh, exploreLink, isActive, sortOrder };
}

// English name is the one hard requirement (per spec: "require at least
// one industry name in English"), on both create and update. An image is
// only required when *creating* a new slide — an existing slide (including
// ones from before this rule, like the seed data) must stay editable even
// if it has no image yet, so update never blocks on this. Thai fields are
// intentionally NOT required either — a blank one just falls back to the
// English text on the public site.
function validateIndustryFields(f, { requireImage = false } = {}) {
  if (!f.name.trim()) return "Please enter the industry name (English).";
  if (requireImage && !f.imageUrl) return "Please upload a slide image before saving.";
  return null;
}

export async function createIndustry(req, res) {
  const f = industryFields(req.body);
  const problem = validateIndustryFields(f, { requireImage: true });
  if (problem) return res.status(400).json({ error: problem });
  try {
    const { rows: maxRows } = await pool.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM industries");
    const { rows } = await pool.query(
      `INSERT INTO industries
         (number, name, name_th, image_url, overlay_color, description, description_th, explore_link, is_active, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [
        f.number, f.name, f.nameTh || null, f.imageUrl, f.overlayColor, f.description, f.descriptionTh || null,
        f.exploreLink || null, f.isActive, sortOrderOrDefault(f.sortOrder, maxRows[0].n),
      ]
    );
    logActivity("industry_added", `เพิ่มอุตสาหกรรม "${f.name}"`);
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

// A brand-new industry defaults to "add at the end"; an explicit sortOrder
// (e.g. from an edit) is always respected.
function sortOrderOrDefault(sortOrder, fallback) {
  return sortOrder || fallback;
}

export async function updateIndustry(req, res) {
  const { id } = req.params;
  const f = industryFields(req.body);
  const problem = validateIndustryFields(f);
  if (problem) return res.status(400).json({ error: problem });
  try {
    // sort_order is intentionally not touched here — it's only ever
    // changed via the dedicated reorder endpoint (the list's up/down
    // arrows), so a plain edit can never silently reset an industry's
    // position back to the front of the slider. Editing one language's
    // fields never touches the other's columns, so EN/TH stay independent.
    const { rows } = await pool.query(
      `UPDATE industries
       SET number = $1, name = $2, name_th = $3, image_url = $4, overlay_color = $5, description = $6,
           description_th = $7, explore_link = $8, is_active = $9, updated_at = now()
       WHERE id = $10 RETURNING *`,
      [
        f.number, f.name, f.nameTh || null, f.imageUrl, f.overlayColor, f.description, f.descriptionTh || null,
        f.exploreLink || null, f.isActive, id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: "Industry not found" });
    logActivity("industry_edited", `แก้ไขอุตสาหกรรม "${f.name}"`);
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: err.message });
  }
}

export async function toggleIndustryStatus(req, res) {
  const { isActive } = req.body || {};
  if (typeof isActive !== "boolean") {
    return res.status(400).json({ error: "isActive (boolean) is required" });
  }
  try {
    const { rows } = await pool.query(
      "UPDATE industries SET is_active = $1, updated_at = now() WHERE id = $2 RETURNING id, is_active",
      [isActive, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Industry not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update industry status" });
  }
}

export async function reorderIndustry(req, res) {
  const direction = parseDirection(req, res);
  if (!direction) return;
  try {
    const result = await reorderRow("industries", req.params.id, direction, []);
    if (result === "not-found") return res.status(404).json({ error: "Industry not found" });
    res.json({ success: true, moved: result === "ok" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

export async function deleteIndustry(req, res) {
  const { id } = req.params;
  try {
    const existing = await pool.query("SELECT name FROM industries WHERE id = $1", [id]);
    const result = await pool.query("DELETE FROM industries WHERE id = $1", [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Industry not found" });
    logActivity("industry_deleted", `ลบอุตสาหกรรม "${existing.rows[0]?.name || id}"`);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete industry" });
  }
}
