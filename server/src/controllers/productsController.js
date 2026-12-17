import pool from "../config/db.js";
import { loadSeriesComparison } from "../utils/seriesComparison.js";

export async function listBrands(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, slug, logo_url FROM brands WHERE is_active = true ORDER BY sort_order"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load brands" });
  }
}

export async function getBrand(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, slug, logo_url FROM brands WHERE slug = $1 AND is_active = true",
      [req.params.brandSlug]
    );
    if (!rows.length) return res.status(404).json({ error: "Brand not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load brand" });
  }
}

export async function listCategories(req, res) {
  try {
    // top-level ("หมวดหมู่ใหญ่") only — subcategories are reached by
    // drilling down from these, not listed flat
    const { rows } = await pool.query(
      "SELECT id, name, slug, image_url, icon_key FROM categories WHERE is_active = true AND parent_id IS NULL ORDER BY sort_order"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load categories" });
  }
}

// Every active category with its parent_id, so the client can build the full
// hierarchy (used by the product filter sidebar). Read-only, no products.
export async function listCategoryTree(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, slug, parent_id, sort_order FROM categories WHERE is_active = true ORDER BY sort_order, id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load category tree" });
  }
}

// Top-level categories that have products (possibly via a descendant
// subcategory) under a given brand — used to build the Brand page's
// category picker.
export async function listCategoriesForBrand(req, res) {
  try {
    const { rows } = await pool.query(
      `WITH RECURSIVE ancestors AS (
         SELECT id AS leaf_id, id AS current_id, parent_id FROM categories
         UNION ALL
         SELECT a.leaf_id, c.id, c.parent_id
         FROM ancestors a JOIN categories c ON c.id = a.parent_id
       ),
       roots AS (
         SELECT leaf_id, current_id AS root_id FROM ancestors WHERE parent_id IS NULL
       )
       SELECT DISTINCT r.id, r.name, r.slug, r.image_url, r.sort_order
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN roots ON roots.leaf_id = p.category_id
       JOIN categories r ON r.id = roots.root_id
       WHERE b.slug = $1 AND r.is_active = true AND b.is_active = true
       ORDER BY r.sort_order`,
      [req.params.brandSlug]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load categories for brand" });
  }
}

export async function getCategory(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, slug, image_url, parent_id FROM categories WHERE slug = $1 AND is_active = true",
      [req.params.categorySlug]
    );
    if (!rows.length) return res.status(404).json({ error: "Category not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load category" });
  }
}

export async function getCategoryById(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, slug, image_url, parent_id FROM categories WHERE id = $1 AND is_active = true",
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: "Category not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load category" });
  }
}

// Direct child categories of :id that have products (possibly via a
// further-nested descendant) under the given brand — powers the
// subcategory drill-down on the Category page.
export async function getCategoryChildren(req, res) {
  const { id } = req.params;
  const { brand } = req.query;
  if (!brand) return res.status(400).json({ error: "brand query param is required" });
  try {
    const { rows } = await pool.query(
      `WITH RECURSIVE descendants AS (
         SELECT id, id AS start_id FROM categories WHERE parent_id = $1
         UNION ALL
         SELECT c.id, d.start_id FROM categories c JOIN descendants d ON c.parent_id = d.id
       )
       SELECT DISTINCT ch.id, ch.name, ch.slug, ch.image_url, ch.sort_order
       FROM categories ch
       JOIN descendants d ON d.start_id = ch.id
       JOIN products p ON p.category_id = d.id
       JOIN brands b ON b.id = p.brand_id
       WHERE ch.parent_id = $1 AND b.slug = $2 AND ch.is_active = true AND b.is_active = true
       ORDER BY ch.sort_order`,
      [id, brand]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load subcategories" });
  }
}

// Ancestor chain from the root category down to :id, for breadcrumbs.
export async function getCategoryBreadcrumb(req, res) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      `WITH RECURSIVE up AS (
         SELECT id, name, slug, parent_id, 0 AS depth FROM categories WHERE id = $1
         UNION ALL
         SELECT c.id, c.name, c.slug, c.parent_id, u.depth + 1
         FROM categories c JOIN up u ON c.id = u.parent_id
       )
       SELECT id, name, slug FROM up ORDER BY depth DESC`,
      [id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load category breadcrumb" });
  }
}

export async function listSeries(req, res) {
  const { brand, category, categoryId } = req.query;
  const conditions = ["s.is_active = true"];
  const values = [];

  let query = `
    SELECT s.id, s.name, s.slug, s.tagline, s.description, s.image_url, s.is_new,
           b.slug AS brand_slug, b.name AS brand_name,
           c.id AS category_id, c.slug AS category_slug, c.name AS category_name,
           (SELECT COUNT(*) FROM products p WHERE p.series_id = s.id) AS product_count
    FROM series s
    JOIN brands b ON b.id = s.brand_id
    JOIN categories c ON c.id = s.category_id
  `;

  if (brand) {
    values.push(brand);
    conditions.push(`b.slug = $${values.length}`);
  }
  if (categoryId) {
    values.push(categoryId);
    conditions.push(`c.id = $${values.length}`);
  } else if (category) {
    values.push(category);
    conditions.push(`c.slug = $${values.length}`);
  }
  query += " WHERE " + conditions.join(" AND ");
  query += " ORDER BY s.sort_order";

  try {
    const { rows } = await pool.query(query, values);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load series" });
  }
}

export async function getSeries(req, res) {
  const { brandSlug, categorySlug, seriesSlug } = req.params;
  try {
    const { rows } = await pool.query(
      `SELECT s.id, s.name, s.slug, s.tagline, s.description, s.image_url, s.is_new,
              b.slug AS brand_slug, b.name AS brand_name,
              c.id AS category_id, c.slug AS category_slug, c.name AS category_name
       FROM series s
       JOIN brands b ON b.id = s.brand_id
       JOIN categories c ON c.id = s.category_id
       WHERE b.slug = $1 AND c.slug = $2 AND s.slug = $3 AND s.is_active = true`,
      [brandSlug, categorySlug, seriesSlug]
    );
    if (!rows.length) return res.status(404).json({ error: "Series not found" });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load series" });
  }
}

const PRODUCT_LIST_SELECT = `
  SELECT p.id, p.name, p.slug, p.item_no, p.model, p.short_description, p.short_description_th, p.image_url, p.is_new, p.has_page,
         p.availability_status,
         b.name AS brand, b.slug AS brand_slug,
         c.id AS category_id, c.name AS category, c.slug AS category_slug,
         s.name AS series, s.slug AS series_slug,
         -- the replacement an admin linked (shown only while the product is Replacement Available)
         rp.name AS replacement_name, rp.slug AS replacement_slug, rp.item_no AS replacement_item_no,
         rp.has_page AS replacement_has_page,
         rb.slug AS replacement_brand_slug, rc.slug AS replacement_category_slug, rs.slug AS replacement_series_slug
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN series s ON s.id = p.series_id
  LEFT JOIN products rp ON rp.id = p.replacement_product_id AND p.availability_status = 'replacement_available'
  LEFT JOIN brands rb ON rb.id = rp.brand_id
  LEFT JOIN categories rc ON rc.id = rp.category_id
  LEFT JOIN series rs ON rs.id = rp.series_id
`;

// SQL fragment: ids of the categories matching `where` plus all their descendants.
const CATEGORY_SUBTREE_IDS = (where) => `
  WITH RECURSIVE subtree AS (
    SELECT id FROM categories WHERE ${where}
    UNION
    SELECT ch.id FROM categories ch JOIN subtree st ON ch.parent_id = st.id
  )
  SELECT id FROM subtree`;

export async function listProducts(req, res) {
  const { brand, category, categoryId, series, q, sort, limit, isNew } = req.query;
  const conditions = ["b.is_active = true", "c.is_active = true", "(s.id IS NULL OR s.is_active = true)"];
  const values = [];
  let query = PRODUCT_LIST_SELECT;

  if (brand) {
    values.push(brand);
    conditions.push(`b.slug = $${values.length}`);
  }
  // A category filter means "this category AND everything beneath it": products
  // assigned directly to it plus products in any of its subcategories, at any
  // depth. (Matching only c.id / c.slug returned nothing for a parent category
  // whose products all live in subcategories, and dropped subcategory products
  // for parents that have their own.) UNION (not UNION ALL) keeps the recursion
  // finite even if the data ever contains a parent/child loop.
  if (categoryId) {
    values.push(categoryId);
    conditions.push(`c.id IN (${CATEGORY_SUBTREE_IDS(`id = $${values.length}`)})`);
  } else if (category) {
    values.push(category);
    conditions.push(`c.id IN (${CATEGORY_SUBTREE_IDS(`slug = $${values.length}`)})`);
  }
  // isNew=1 → only new products that have their own page (the "latest products" carousel)
  if (isNew === "1") conditions.push("p.is_new = true AND p.has_page = true");
  if (series) {
    values.push(series);
    conditions.push(`s.slug = $${values.length}`);
  }
  // Search: split into words; every word must match at least one searchable field
  // (AND across words, OR across fields) — the same rule the filter sidebar applies
  // in the browser. Fields: product name, model, ITEM NO (as entered, or as it
  // appears in the URL), short description, category, series and brand — never
  // filtered by image/availability. LIKE wildcards typed by the user are escaped.
  const words = String(q || "").trim().split(/\s+/).filter(Boolean).slice(0, 10);
  for (const word of words) {
    values.push(`%${word.replace(/[\\%_]/g, "\\$&")}%`);
    const n = `$${values.length}`;
    conditions.push(
      `(p.name ILIKE ${n} OR p.model ILIKE ${n} OR p.item_no ILIKE ${n} OR p.slug ILIKE ${n}
        OR p.short_description ILIKE ${n} OR c.name ILIKE ${n} OR s.name ILIKE ${n} OR b.name ILIKE ${n})`
    );
  }
  query += " WHERE " + conditions.join(" AND ");
  // sort=newest → most recently added first (opt-in; default order unchanged)
  query += sort === "newest" ? " ORDER BY p.created_at DESC, p.id DESC" : " ORDER BY p.sort_order, p.name";
  const maxRows = Number.parseInt(limit, 10);
  if (Number.isInteger(maxRows) && maxRows > 0) {
    values.push(Math.min(maxRows, 100));
    query += ` LIMIT $${values.length}`;
  }

  try {
    const { rows } = await pool.query(query, values);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load products" });
  }
}

export async function getFeaturedProducts(req, res) {
  try {
    const { rows } = await pool.query(
      `${PRODUCT_LIST_SELECT}
       WHERE b.is_active = true AND c.is_active = true AND (s.id IS NULL OR s.is_active = true)
       ORDER BY p.is_new DESC, p.sort_order LIMIT 8`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load featured products" });
  }
}

// Full product detail page: product + images + specs + documents + related products
export async function getProductBySlug(req, res) {
  const { slug } = req.params;
  try {
    const productRes = await pool.query(
      `SELECT p.*, b.name AS brand, b.slug AS brand_slug,
              c.name AS category, c.slug AS category_slug,
              s.name AS series, s.slug AS series_slug,
              s.key_specs AS series_key_specs, s.highlights AS series_highlights,
              s.spec_groups AS series_spec_groups, s.application_items AS series_application_items,
              s.sources AS series_sources, s.catalog_url AS series_catalog_url
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN series s ON s.id = p.series_id
       WHERE p.slug = $1`,
      [slug]
    );
    if (!productRes.rows.length) {
      // A product whose ITEM NO (and so URL slug) was changed keeps its old URL as a
      // redirect. The client navigates to the new URL (replace) when it sees this.
      const moved = await pool.query(
        `SELECT p.slug, b.slug AS brand_slug, c.slug AS category_slug, s.slug AS series_slug
         FROM product_slug_history h
         JOIN products p ON p.id = h.product_id
         JOIN brands b ON b.id = p.brand_id
         LEFT JOIN categories c ON c.id = p.category_id
         LEFT JOIN series s ON s.id = p.series_id
         WHERE h.old_slug = $1`,
        [slug]
      );
      if (moved.rows.length) return res.json({ redirectTo: moved.rows[0] });
      return res.status(404).json({ error: "Product not found" });
    }
    const product = productRes.rows[0];

    // Replacement is whatever an admin explicitly linked (never inferred).
    let replacementProduct = null;
    // (a Discontinued product with a link is Replacement Available; an Available
    //  product keeps the stored link but doesn't display it)
    if (product.replacement_product_id && product.availability_status === "replacement_available") {
      const rep = await pool.query(
        `SELECT p.id, p.name, p.slug, p.model,
                s.slug AS series_slug, b.slug AS brand_slug, c.slug AS category_slug
         FROM products p
         LEFT JOIN series s ON s.id = p.series_id
         JOIN brands b ON b.id = p.brand_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE p.id = $1`,
        [product.replacement_product_id]
      );
      replacementProduct = rep.rows[0] || null;
    }

    const [images, specs, documents, related] = await Promise.all([
      pool.query(
        "SELECT id, image_url, sort_order FROM product_images WHERE product_id = $1 ORDER BY sort_order",
        [product.id]
      ),
      pool.query(
        "SELECT id, label, value, sort_order FROM product_specs WHERE product_id = $1 ORDER BY sort_order",
        [product.id]
      ),
      pool.query(
        `SELECT id, title, document_type AS "documentType", file_name AS "fileName",
                file_url AS "fileUrl", file_size AS "fileSize", mime_type AS "mimeType"
         FROM product_documents WHERE product_id = $1 ORDER BY created_at`,
        [product.id]
      ),
      pool.query(
        `SELECT p.id, p.name, p.slug, p.model, p.image_url,
                s.slug AS series_slug, b.slug AS brand_slug, c.slug AS category_slug
         FROM related_products rp
         JOIN products p ON p.id = rp.related_product_id
         LEFT JOIN series s ON s.id = p.series_id
         JOIN brands b ON b.id = p.brand_id
         LEFT JOIN categories c ON c.id = p.category_id
         WHERE rp.product_id = $1`,
        [product.id]
      ),
    ]);

    // internal: Item Status is the Excel source value (the public status is
    // availability_status); stock_quantity is a legacy column no longer used
    const {
      stock_quantity,
      item_status,
      series_key_specs,
      series_highlights,
      series_spec_groups,
      series_application_items,
      series_sources,
      series_catalog_url,
      ...publicProduct
    } = product;
    res.json({
      ...publicProduct,
      // the product's series content (Products guide), shown on the product page like a series page
      seriesGuide: product.series_id
        ? {
            keySpecs: series_key_specs || [],
            highlights: series_highlights || [],
            specGroups: series_spec_groups || [],
            applicationItems: series_application_items || [],
            sources: series_sources || [],
            catalogUrl: series_catalog_url || null,
            comparison: await loadSeriesComparison(product.series_id),
          }
        : null,
      images: images.rows,
      specs: specs.rows,
      documents: documents.rows,
      relatedProducts: related.rows,
      replacementProduct,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load product" });
  }
}

export async function listSolutions(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, name, name_th, slug, summary, summary_th, services, services_th, benefits, benefits_th, image_url, image_position_x, image_position_y, related_url, related_label, related_label_th, brochure_url, detail FROM solutions ORDER BY sort_order, id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load solutions" });
  }
}

export async function listCustomers(req, res) {
  try {
    const { rows } = await pool.query(
      "SELECT id, image_url FROM customers ORDER BY sort_order, id"
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load customers" });
  }
}

// Public — used by the Home page slider. Only active industries, in
// display order, with both languages' text so the client can switch
// instantly without a refetch (see IndustriesSlider's `lang` handling).
export async function listIndustries(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, number, name, name_th AS "nameTh", image_url AS "imageUrl", overlay_color AS "overlayColor",
              description, description_th AS "descriptionTh", explore_link AS "exploreLink", sort_order AS "sortOrder"
       FROM industries WHERE is_active = true ORDER BY sort_order`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to load industries" });
  }
}
