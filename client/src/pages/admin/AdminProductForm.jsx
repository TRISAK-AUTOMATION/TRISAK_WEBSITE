import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams, Link } from "react-router-dom";
import { api } from "../../api/client.js";
import { flattenCategoryTree } from "../../utils/flattenCategoryTree.js";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import AdminBreadcrumb from "../../components/AdminBreadcrumb.jsx";
import AdminModal, { ModalButton } from "../../components/AdminModal.jsx";
import ProductDocumentsPanel from "../../components/ProductDocumentsPanel.jsx";
import { ITEM_STATUS_OPTIONS } from "../../utils/productAvailability.js";
import { generateSlugFromItemNo } from "../../utils/productSlug.js";

const emptyForm = {
  name: "",
  itemNo: "", // original ITEM NO; the URL slug is generated from it (never typed)
  brandId: "",
  categoryId: "",
  seriesId: "",
  model: "",
  shortDescription: "",
  description: "",
  shortDescriptionTh: "",
  descriptionTh: "",
  featuresTh: [],
  imageUrl: "",
  isNew: false,
  hasPage: false, // own product page; false = /products finder-table row only
  features: [],
  images: [],
  specs: [],
  relatedProductIds: [],
  itemStatus: "Active",
  statusNote: "",
  replacementProductId: "",
  replacementPending: false,
};

// Turn a raw API/database error into something an admin can act on.
function saveErrorMessage(err) {
  const msg = (err && err.message) || "";
  if (/duplicate key|unique constraint/i.test(msg)) {
    return "The product could not be saved because this ITEM NO or its URL slug is already used by another product. Please use a different ITEM NO and try again.";
  }
  if (/failed to fetch|networkerror|load failed/i.test(msg)) {
    return "The product could not be saved. Please check your connection and try again.";
  }
  return msg ? `The product could not be saved: ${msg}` : "The product could not be saved. Please try again.";
}

/**
 * Product form. Two modes:
 *  - page mode (default): used by /admin/products/new and /admin/products/:id/edit
 *  - modal mode: pass `onClose` (and optionally `productId` / `onSaved`) to
 *    render the edit form inside the shared admin modal popup — this is what
 *    the Edit button on the product list uses.
 */
export default function AdminProductForm({ productId, onClose, onSaved } = {}) {
  const routeParams = useParams();
  const embedded = Boolean(onClose);
  const id = productId != null ? String(productId) : routeParams.id;
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [searchParams] = useSearchParams();
  // "+ เพิ่ม" on the product-pages list opens /admin/products/new?page=1
  const [form, setForm] = useState(() => ({ ...emptyForm, hasPage: searchParams.get("page") === "1" }));
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [seriesList, setSeriesList] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [stored, setStored] = useState({ itemNo: null, slug: "" }); // what is saved right now (edit mode)
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [initialSnapshot, setInitialSnapshot] = useState(null);
  const [statusUpdatedAt, setStatusUpdatedAt] = useState(null);
  const [replacementFilter, setReplacementFilter] = useState("");

  useEffect(() => {
    api.adminGetBrands().then(setBrands).catch(() => {});
    api.adminGetCategories().then(setCategories).catch(() => {});
    api.adminGetSeriesList().then(setSeriesList).catch(() => {});
    api.adminGetProducts().then(setAllProducts).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api
      .adminGetProduct(id)
      .then((p) => {
        const loaded = {
          name: p.name || "",
          itemNo: p.item_no || "",
          brandId: String(p.brand_id || ""),
          categoryId: String(p.category_id || ""),
          seriesId: p.series_id ? String(p.series_id) : "",
          model: p.model || "",
          shortDescription: p.short_description || "",
          description: p.description || "",
          shortDescriptionTh: p.short_description_th || "",
          descriptionTh: p.description_th || "",
          featuresTh: p.features_th || [],
          imageUrl: p.image_url || "",
          isNew: p.is_new || false,
          hasPage: Boolean(p.has_page),
          features: p.features || [],
          images: p.images?.map((i) => ({ imageUrl: i.image_url, sortOrder: i.sort_order })) || [],
          specs: p.specs?.map((s) => ({ label: s.label, value: s.value, sortOrder: s.sort_order })) || [],
          relatedProductIds: p.relatedProductIds || [],
          itemStatus: p.item_status || "Active",
          statusNote: p.status_note || "",
          replacementProductId: p.replacement_product_id ? String(p.replacement_product_id) : "",
          replacementPending: Boolean(p.replacement_pending),
          // Preserve the product's existing position — otherwise saving
          // an unrelated edit would silently reset it and undo any
          // reordering done from the product list.
          sortOrder: p.sort_order ?? 0,
        };
        setForm(loaded);
        setStored({ itemNo: p.item_no || null, slug: p.slug || "" });
        setStatusUpdatedAt(p.status_updated_at || null);
        setInitialSnapshot(JSON.stringify(loaded));
      })
      .catch((err) => {
        setLoadFailed(true);
        setError(err.message || "The product could not be loaded.");
      })
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const seriesForBrandCategory = seriesList.filter(
    (s) => String(s.brand_id) === form.brandId && String(s.category_id) === form.categoryId
  );

  const updateField = (field, value) => setForm((f) => ({ ...f, [field]: value }));

  // The URL slug is never typed: it is generated from the ITEM NO (spaces -> hyphens).
  // Products created before ITEM NO existed have none; they keep their slug until one is entered.
  const itemNoTrimmed = form.itemNo.trim();
  const legacyWithoutItemNo = isEdit && !stored.itemNo;
  const generatedSlug = itemNoTrimmed ? generateSlugFromItemNo(itemNoTrimmed) : stored.slug;
  const itemNoChanged = isEdit && itemNoTrimmed !== "" && itemNoTrimmed !== (stored.itemNo || "");
  const slugWillChange = itemNoChanged && generatedSlug !== stored.slug;

  // ---- dynamic list helpers (features / specs / images) ----
  const addListItem = (field, item) =>
    setForm((f) => ({ ...f, [field]: [...f[field], item] }));
  const updateListItem = (field, index, patch) =>
    setForm((f) => ({
      ...f,
      [field]: f[field].map((it, i) => (i === index ? { ...it, ...patch } : it)),
    }));
  const removeListItem = (field, index) =>
    setForm((f) => ({ ...f, [field]: f[field].filter((_, i) => i !== index) }));

  const toggleRelated = (productId) => {
    setForm((f) => {
      const has = f.relatedProductIds.includes(productId);
      return {
        ...f,
        relatedProductIds: has
          ? f.relatedProductIds.filter((id2) => id2 !== productId)
          : [...f.relatedProductIds, productId],
      };
    });
  };

  // In the popup, backdrop-click / Esc only dismiss it while nothing has been
  // changed, so a stray click can't throw away a long edit.
  const dirty = embedded && initialSnapshot !== null && JSON.stringify(form) !== initialSnapshot;

  const validate = () => {
    if (!form.name.trim()) return "Please enter the product name.";
    if (!itemNoTrimmed && !legacyWithoutItemNo) return "Please enter the ITEM NO.";
    if (itemNoTrimmed && !/^[A-Za-z0-9 \t-]+$/.test(itemNoTrimmed))
      return "ITEM NO can contain only letters, numbers, spaces and hyphens.";
    if (!form.brandId) return "Please select a brand.";
    if (!form.categoryId) return "Please select a category.";
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      ...form,
      name: form.name.trim(),
      itemNo: itemNoTrimmed,
      brandId: Number(form.brandId),
      categoryId: Number(form.categoryId),
      seriesId: form.seriesId ? Number(form.seriesId) : null,
      featuresTh: form.featuresTh.map((s) => s.trim()).filter(Boolean),
      // Replacement is only sent for statuses that can have one, and only
      // when the admin picked it — nothing is inferred.
      statusNote: form.statusNote.trim(),
      replacementProductId: form.replacementProductId ? Number(form.replacementProductId) : null,
      // "Has a replacement, not picked yet" — moot once a replacement is linked.
      replacementPending: form.replacementPending && !form.replacementProductId,
      // New product: append to the end of the current order instead of
      // defaulting to 0, which would jump it in front of every existing
      // product (and collide with whichever product already sits at 0).
      sortOrder: isEdit
        ? form.sortOrder ?? 0
        : allProducts.reduce((max, p) => Math.max(max, p.sort_order ?? 0), -1) + 1,
    };
    // Picker hidden (status Available): don't send the field at all, so the
    // stored replacement link is kept, not cleared.
    if (!canHaveReplacement) delete payload.replacementProductId;
    // Legacy product with no ITEM NO entered: leave ITEM NO and URL slug untouched.
    if (!itemNoTrimmed) delete payload.itemNo;
    try {
      if (isEdit) {
        await api.adminUpdateProduct(id, payload);
      } else {
        await api.adminCreateProduct(payload);
      }
      if (embedded) {
        onSaved?.();
      } else {
        navigate(form.hasPage ? "/admin/product-pages" : "/admin/products");
      }
    } catch (err) {
      setError(saveErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const canHaveReplacement = form.itemStatus === "Discontinued";
  const filterText = replacementFilter.trim().toLowerCase();
  const replacementChoices = allProducts.filter((p) => {
    if (String(p.id) === String(id)) return false; // never itself
    if (String(p.id) === form.replacementProductId) return true; // keep current pick visible
    if (!filterText) return true;
    return [p.model, p.name, p.brand].filter(Boolean).join(" ").toLowerCase().includes(filterText);
  });

  const formId = "product-edit-form";

  const fields = (
    <>
        <div className="admin-form__section panel">
          <h3>Basics</h3>
          <div className="admin-form__row">
            <label className="contact-form__field">
              <span>Name *</span>
              <input required value={form.name} onChange={(e) => updateField("name", e.target.value)} />
            </label>
            <label className="contact-form__field">
              <span>ITEM NO {legacyWithoutItemNo ? "" : "*"}</span>
              <input
                required={!legacyWithoutItemNo}
                value={form.itemNo}
                placeholder="e.g. CIMR JT2A0010BAA"
                onChange={(e) => updateField("itemNo", e.target.value)}
              />
            </label>
          </div>

          <div className="admin-form__row">
            <label className="contact-form__field">
              <span>URL slug (generated from ITEM NO)</span>
              <input value={generatedSlug} readOnly disabled />
            </label>
          </div>
          {legacyWithoutItemNo && (
            <p className="admin-list-table__muted">
              This product has no ITEM NO recorded yet. Its URL slug stays "{stored.slug}" until you enter an ITEM NO;
              the slug is then generated from it (the old URL keeps redirecting).
            </p>
          )}
          {slugWillChange && (
            <p className="admin-import-issue admin-import-issue--warning">
              ℹ Saving will change this product's URL slug from "{stored.slug}" to "{generatedSlug}". The old URL
              will redirect to the new one.
            </p>
          )}
          {!isEdit && itemNoTrimmed && (
            <p className="admin-list-table__muted">
              The product URL will end in "/{generatedSlug}" (spaces in the ITEM NO become hyphens).
            </p>
          )}

          <div className="admin-form__row">
            <label className="contact-form__field">
              <span>Brand *</span>
              <select
                required
                value={form.brandId}
                onChange={(e) => updateField("brandId", e.target.value)}
              >
                <option value="">Select brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="contact-form__field">
              <span>Category *</span>
              <select
                required
                value={form.categoryId}
                onChange={(e) => updateField("categoryId", e.target.value)}
              >
                <option value="">Select category</option>
                {flattenCategoryTree(categories).map((c) => (
                  <option key={c.id} value={c.id}>
                    {"- ".repeat(c.depth)}{c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="contact-form__field">
              <span>
                Series
                {!embedded && (
                  <>
                    {" "}
                    <Link to="/admin/series/new" className="admin-form__inline-link">
                      (+ add new)
                    </Link>
                  </>
                )}
              </span>
              <select value={form.seriesId} onChange={(e) => updateField("seriesId", e.target.value)}>
                <option value="">No series</option>
                {seriesForBrandCategory.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="admin-form__row">
            <label className="contact-form__field">
              <span>Model</span>
              <input value={form.model} onChange={(e) => updateField("model", e.target.value)} />
            </label>
            <label className="contact-form__field">
              <span>Short Description</span>
              <input
                value={form.shortDescription}
                onChange={(e) => updateField("shortDescription", e.target.value)}
              />
            </label>
          </div>

          <label className="contact-form__field">
            <span>Description</span>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => updateField("description", e.target.value)}
            />
          </label>

          <label className="contact-form__field">
            <span>Short Description (TH)</span>
            <input
              value={form.shortDescriptionTh}
              onChange={(e) => updateField("shortDescriptionTh", e.target.value)}
            />
          </label>

          <label className="contact-form__field">
            <span>Description (TH)</span>
            <textarea
              rows={4}
              value={form.descriptionTh}
              onChange={(e) => updateField("descriptionTh", e.target.value)}
            />
          </label>

          <div className="admin-form__row">
            <div className="contact-form__field">
              <span>Main Image</span>
              <ImageUploadField
                value={form.imageUrl}
                onChange={(url) => updateField("imageUrl", url)}
              />
            </div>
            <label className="admin-form__checkbox">
              <input
                type="checkbox"
                checked={form.isNew}
                onChange={(e) => updateField("isNew", e.target.checked)}
              />
              <span>Mark as "NEW"</span>
            </label>
            <label className="admin-form__checkbox">
              <input
                type="checkbox"
                checked={form.hasPage}
                onChange={(e) => updateField("hasPage", e.target.checked)}
              />
              <span>มีหน้าสินค้าของตัวเอง (ไม่ติ๊ก = แสดงในตารางค้นหาสินค้าเท่านั้น)</span>
            </label>
          </div>
        </div>

        <div className="admin-form__section panel">
          <h3>Status</h3>
          <div className="admin-form__row">
            <label className="contact-form__field">
              <span>Status (Item Status)</span>
              <select value={form.itemStatus} onChange={(e) => updateField("itemStatus", e.target.value)}>
                {ITEM_STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="contact-form__field">
              <span>Status note (optional)</span>
              <input
                maxLength={500}
                value={form.statusNote}
                onChange={(e) => updateField("statusNote", e.target.value)}
                placeholder="e.g. Last-time buy until Dec 2026"
              />
            </label>
          </div>

          {canHaveReplacement && (
            <div className="admin-form__row">
              <label className="contact-form__field">
                <span>Find replacement product</span>
                <input
                  value={replacementFilter}
                  onChange={(e) => setReplacementFilter(e.target.value)}
                  placeholder="Search model, name or brand"
                />
              </label>
              <label className="contact-form__field">
                <span>Replacement product</span>
                <select
                  value={form.replacementProductId}
                  onChange={(e) => updateField("replacementProductId", e.target.value)}
                >
                  <option value="">No replacement selected</option>
                  {replacementChoices.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.model ? `${p.model} — ${p.name}` : p.name} ({p.brand})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {canHaveReplacement && !form.replacementProductId && (
            <label className="admin-form__checkbox">
              <input
                type="checkbox"
                checked={form.replacementPending}
                onChange={(e) => updateField("replacementPending", e.target.checked)}
              />
              <span>เลิกผลิต/มีรุ่นทดแทน (ยังไม่ระบุสินค้าทดแทน)</span>
            </label>
          )}

          <p className="admin-list-table__muted">
            Same value as the Item Status column in Excel (Active = Active, Discontinued = Discontinued). A
            Discontinued product with a replacement product selected, or ticked as having one, shows as Replacement
            Available. An Excel import
            with a valid Item Status overwrites it; it never changes the replacement product.
          </p>

          {isEdit && (
            <p className="admin-list-table__muted">
              Status last updated:{" "}
              {statusUpdatedAt
                ? new Date(statusUpdatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
                : "not recorded yet"}
            </p>
          )}
        </div>

        <div className="admin-form__section panel">
          <h3>Features</h3>
          {form.features.map((feat, i) => (
            <div className="admin-form__list-row" key={i}>
              <input
                value={feat}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    features: f.features.map((x, idx) => (idx === i ? e.target.value : x)),
                  }))
                }
              />
              <button
                type="button"
                className="btn"
                onClick={() =>
                  setForm((f) => ({ ...f, features: f.features.filter((_, idx) => idx !== i) }))
                }
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn"
            onClick={() => setForm((f) => ({ ...f, features: [...f.features, ""] }))}
          >
            + Add feature
          </button>
          <label className="contact-form__field">
            <span>Features (TH) — one per line</span>
            <textarea
              rows={4}
              value={form.featuresTh.join("\n")}
              onChange={(e) => updateField("featuresTh", e.target.value.split("\n"))}
            />
          </label>
        </div>

        <div className="admin-form__section panel">
          <h3>Additional Images</h3>
          <div className="admin-form__image-grid">
            {form.images.map((img, i) => (
              <div className="admin-form__image-slot" key={i}>
                <ImageUploadField
                  value={img.imageUrl}
                  onChange={(url) => updateListItem("images", i, { imageUrl: url })}
                />
                <button type="button" className="btn" onClick={() => removeListItem("images", i)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => addListItem("images", { imageUrl: "", sortOrder: form.images.length })}
          >
            + Add image
          </button>
        </div>

        <div className="admin-form__section panel">
          <h3>Specifications</h3>
          {form.specs.map((spec, i) => (
            <div className="admin-form__list-row admin-form__list-row--pair" key={i}>
              <input
                placeholder="Label (e.g. Program Capacity)"
                value={spec.label}
                onChange={(e) => updateListItem("specs", i, { label: e.target.value })}
              />
              <input
                placeholder="Value (e.g. 512 KB)"
                value={spec.value}
                onChange={(e) => updateListItem("specs", i, { value: e.target.value })}
              />
              <button type="button" className="btn" onClick={() => removeListItem("specs", i)}>
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn"
            onClick={() =>
              addListItem("specs", { label: "", value: "", sortOrder: form.specs.length })
            }
          >
            + Add spec
          </button>
        </div>

        <div className="admin-form__section panel">
          <h3>Documents</h3>
          {isEdit ? (
            <ProductDocumentsPanel productId={id} />
          ) : (
            <p className="admin-form__hint">Save the product first, then come back to edit it to add PDF documents.</p>
          )}
        </div>

        <div className="admin-form__section panel">
          <h3>Related Products</h3>
          <div className="admin-form__related-grid">
            {allProducts
              .filter((p) => !isEdit || String(p.id) !== id)
              .map((p) => (
                <label key={p.id} className="admin-form__checkbox">
                  <input
                    type="checkbox"
                    checked={form.relatedProductIds.includes(p.id)}
                    onChange={() => toggleRelated(p.id)}
                  />
                  <span>
                    {p.name} <span className="tag-index">{p.brand}</span>
                  </span>
                </label>
              ))}
          </div>
        </div>

    </>
  );

  // ---------- modal mode ----------
  if (embedded) {
    return (
      <AdminModal
        title="Edit Product"
        size="lg"
        onClose={onClose}
        busy={saving}
        dismissible={!dirty}
        error={error}
        footer={
          <>
            <ModalButton onClick={onClose} disabled={saving}>
              Cancel
            </ModalButton>
            <ModalButton
              type="submit"
              form={formId}
              variant="primary"
              disabled={saving || loading || loadFailed}
            >
              {saving ? "Saving…" : "Save"}
            </ModalButton>
          </>
        }
      >
        {loading && <p className="empty-state">กำลังโหลด…</p>}
        {!loading && !loadFailed && (
          <form id={formId} className="admin-form" onSubmit={handleSubmit}>
            {fields}
          </form>
        )}
      </AdminModal>
    );
  }

  // ---------- page mode ----------
  if (loading) {
    return <p className="empty-state">กำลังโหลด…</p>;
  }

  return (
    <>
      <AdminBreadcrumb
        items={[
          { label: "ตารางสินค้า", to: "/admin/products" },
          { label: isEdit ? "แก้ไข" : "เพิ่ม" },
        ]}
      />

      {loadFailed ? (
        <p className="contact-form__status contact-form__status--error">{error}</p>
      ) : (
        <form className="admin-form" onSubmit={handleSubmit}>
          {error && <p className="contact-form__status contact-form__status--error">{error}</p>}
          {fields}

          <div className="admin-form__submit-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Product"}
            </button>
            <Link to="/admin/products" className="btn">
              Cancel
            </Link>
          </div>
        </form>
      )}
    </>
  );
}
