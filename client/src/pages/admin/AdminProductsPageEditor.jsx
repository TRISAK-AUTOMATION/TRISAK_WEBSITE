import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import AdminBreadcrumb from "../../components/AdminBreadcrumb.jsx";
import { AdminEditLayout, AdminLanguageSelect } from "../../components/AdminEditSidebar.jsx";
import ImageListField from "../../components/ImageListField.jsx";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import PhotoPositionField from "../../components/PhotoPositionField.jsx";
import SuccessModal from "../../components/SuccessModal.jsx";

const FIELD_SUFFIXES = [
  "hero_meta",
  "hero_title",
  "hero_accent",
  "hero_sub",
  "brands_eyebrow",
  "categories_eyebrow",
  "cta_title",
];

function emptyForm() {
  const form = { hero_bg_images: [], hero_product_image: "" };
  for (const base of FIELD_SUFFIXES) {
    form[`${base}_en`] = "";
    form[`${base}_th`] = "";
  }
  return form;
}

export default function AdminProductsPageEditor() {
  const [form, setForm] = useState(emptyForm);
  const [lang, setLang] = useState("th");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    api
      .adminGetProductsPageContent()
      .then((d) => {
        if (d) {
          // Older rows only have the single hero_bg_image — show it as slide 1.
          const images = Array.isArray(d.hero_bg_images) && d.hero_bg_images.length
            ? d.hero_bg_images
            : d.hero_bg_image
              ? [d.hero_bg_image]
              : [];
          setForm((f) => ({ ...f, ...d, hero_bg_images: images }));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const field = (base) => `${base}_${lang}`;
  const value = (base) => form[field(base)] || "";
  const update = (base, val) => {
    setSuccess(false);
    setForm((f) => ({ ...f, [field(base)]: val }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const updated = await api.adminUpdateProductsPageContent(form);
      setForm((f) => ({ ...f, ...updated, hero_bg_images: updated.hero_bg_images || f.hero_bg_images }));
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="empty-state">กำลังโหลด…</p>;
  }

  return (
    <form onSubmit={handleSubmit}>
      <AdminBreadcrumb items={[{ label: "สินค้า (หน้าเว็บไซต์)" }]} />

      <div className="admin-edit-tabbar admin-edit-tabbar--actions-only">
        <div className="admin-edit-tabbar__actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            💾 {saving ? "กำลังบันทึก…" : "บันทึก"}
          </button>
        </div>
      </div>

      {error && <p className="contact-form__status contact-form__status--error">{error}</p>}
      {success && <SuccessModal onClose={() => setSuccess(false)} />}

      <div className="admin-edit-notice">
        🔔 กำลังแก้ไขข้อความหน้าสินค้า (/products) ในเวอร์ชัน{" "}
        <strong>{lang === "th" ? "ภาษาไทย 🇹🇭" : "English 🇬🇧"}</strong> — เลือกภาษาจากเมนูด้านข้างเพื่อแก้อีกภาษา
        รายการสินค้า/แบรนด์/หมวดหมู่บนหน้านี้ดึงจากข้อมูลจริงและไม่ได้แก้ที่นี่ (ไปที่เมนู "สินค้า" ในแถบด้านซ้าย)
      </div>

      <AdminEditLayout sidebar={<AdminLanguageSelect value={lang} onChange={setLang} />}>
        <div className="admin-form">
          <div className="admin-form__section panel">
            <h3>Hero</h3>
            <label className="contact-form__field">
              <span>ข้อความเล็กเหนือหัวข้อ (Meta)</span>
              <input value={value("hero_meta")} onChange={(e) => update("hero_meta", e.target.value)} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 20 }}>
              <span>หัวข้อหลัก</span>
              <input value={value("hero_title")} onChange={(e) => update("hero_title", e.target.value)} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 20 }}>
              <span>หัวข้อบรรทัดที่ 2 (สีฟ้า — เว้นว่างได้)</span>
              <input value={value("hero_accent")} onChange={(e) => update("hero_accent", e.target.value)} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 20 }}>
              <span>คำอธิบายใต้หัวข้อ</span>
              <textarea rows={3} value={value("hero_sub")} onChange={(e) => update("hero_sub", e.target.value)} />
            </label>
            <div className="contact-form__field" style={{ marginTop: 20 }}>
              <span>Hero background slideshow (Products page only — optional)</span>
              <small style={{ display: "block", margin: "4px 0 10px", opacity: 0.7 }}>
                อัปโหลดได้หลายรูป (สูงสุด 10) เปลี่ยนรูปอัตโนมัติทุก 3 วินาทีตามลำดับที่เห็น — ถ้ามีรูปเดียวจะแสดงรูปนิ่ง
              </small>
              <ImageListField
                value={form.hero_bg_images}
                onChange={(urls) => {
                  setSuccess(false);
                  setForm((f) => ({ ...f, hero_bg_images: urls }));
                }}
              />
              {/* one position frame per slide (kept by image URL, so reordering keeps them) */}
              {form.hero_bg_images.length > 0 && (
                <div className="photo-position__list">
                  {form.hero_bg_images.map((url, i) => (
                    <PhotoPositionField
                      key={url}
                      imageUrl={url}
                      value={form.hero_bg_positions?.[url] || null}
                      aspectRatio={3}
                      label={`จัดตำแหน่งรูปที่ ${i + 1}`}
                      onChange={(pos) => {
                        setSuccess(false);
                        setForm((f) => {
                          const next = { ...(f.hero_bg_positions || {}) };
                          if (pos) next[url] = pos;
                          else delete next[url];
                          return { ...f, hero_bg_positions: next };
                        });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="contact-form__field" style={{ marginTop: 20 }}>
              <span>ภาพสินค้าด้านขวาของ Hero (optional)</span>
              <small style={{ display: "block", margin: "4px 0 10px", opacity: 0.7 }}>
                ใช้ภาพสินค้าที่ตัดพื้นหลังออกแล้ว (PNG หรือ WebP พื้นหลังโปร่งใส) แนะนำกว้างอย่างน้อย 1200px — ใช้ร่วมกันทั้งสองภาษา
              </small>
              <ImageUploadField
                value={form.hero_product_image || ""}
                accept="image/png,image/webp"
                maxSizeMB={5}
                minWidth={1200}
                onChange={(url) => {
                  setSuccess(false);
                  setForm((f) => ({ ...f, hero_product_image: url || "" }));
                }}
              />
            </div>
          </div>

          <div className="admin-form__section panel">
            <h3>หัวข้อส่วนต่างๆ</h3>
            <div className="admin-form__row">
              <label className="contact-form__field">
                <span>Eyebrow ส่วน "เลือกตามแบรนด์"</span>
                <input
                  value={value("brands_eyebrow")}
                  onChange={(e) => update("brands_eyebrow", e.target.value)}
                />
              </label>
              <label className="contact-form__field">
                <span>Eyebrow ส่วน "เลือกตามหมวดหมู่"</span>
                <input
                  value={value("categories_eyebrow")}
                  onChange={(e) => update("categories_eyebrow", e.target.value)}
                />
              </label>
            </div>
          </div>

          <div className="admin-form__section panel">
            <h3>CTA ท้ายหน้า</h3>
            <label className="contact-form__field">
              <span>หัวข้อ</span>
              <input value={value("cta_title")} onChange={(e) => update("cta_title", e.target.value)} />
            </label>
          </div>

          <div className="admin-form__submit-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "กำลังบันทึก…" : "บันทึก"}
            </button>
          </div>
        </div>
      </AdminEditLayout>
    </form>
  );
}
