import ImageUploadField from "../../components/ImageUploadField.jsx";
import ImageListField from "../../components/ImageListField.jsx";
import PhotoPositionField from "../../components/PhotoPositionField.jsx";
import { ABOUT_US_ADMIN_BASE, AboutUsFormShell, useAboutUsItemForm } from "../../components/AboutUsAdmin.jsx";

const LIST_PATH = `${ABOUT_US_ADMIN_BASE}/timeline`;

const emptyForm = {
  yearEn: "",
  yearTh: "",
  titleEn: "",
  titleTh: "",
  descriptionEn: "",
  descriptionTh: "",
  imageUrl: "",
  imagePosition: "",
  productImages: [],
  photoStyle: "",
  summaryEn: "",
  summaryTh: "",
  productTagsEn: "",
  productTagsTh: "",
  isActive: true,
};

const rowToForm = (r) => ({
  yearEn: r.year_en || "",
  yearTh: r.year_th || "",
  titleEn: r.title_en || "",
  titleTh: r.title_th || "",
  descriptionEn: r.description_en || "",
  descriptionTh: r.description_th || "",
  imageUrl: r.image_url || "",
  imagePosition: r.image_position || "",
  productImages: Array.isArray(r.product_images) ? r.product_images : [],
  photoStyle: r.photo_style || "",
  summaryEn: r.summary_en || "",
  summaryTh: r.summary_th || "",
  productTagsEn: r.product_tags_en || "",
  productTagsTh: r.product_tags_th || "",
  isActive: r.is_active ?? true,
});

function validate(f) {
  if (!f.yearEn.trim()) return { message: "Please enter the year or date (English).", lang: "en" };
  if (!f.titleEn.trim()) return { message: "Please enter the event title (English).", lang: "en" };
  return null;
}

/** Add / Edit one timeline entry. */
export default function AdminAboutUsTimelineForm() {
  const ctl = useAboutUsItemForm({
    section: "timeline",
    listPath: LIST_PATH,
    noun: "timeline entry",
    emptyForm,
    rowToForm,
    validate,
  });
  const { form, set, lang } = ctl;

  const missingTh = !form.yearTh.trim() || !form.titleTh.trim() || !form.descriptionTh.trim();

  return (
    <AboutUsFormShell
      ctl={ctl}
      tabLabel="ไทม์ไลน์ (Timeline)"
      itemLabel="Timeline Entry"
      listPath={LIST_PATH}
      statusText="Active (shown on the About Us page)"
      missingTh={missingTh}
    >
      <div className="admin-form__section panel">
        {lang === "th" ? (
          <>
            <h3>Thai (ไทย)</h3>
            <label className="contact-form__field">
              <span>Year / Date (TH)</span>
              <input value={form.yearTh} onChange={(e) => set("yearTh")(e.target.value)} maxLength={100} placeholder="เช่น 2539 หรือ ก่อตั้ง" />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>Event Title (TH)</span>
              <input value={form.titleTh} onChange={(e) => set("titleTh")(e.target.value)} maxLength={255} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>Event Description (TH)</span>
              <textarea rows={5} value={form.descriptionTh} onChange={(e) => set("descriptionTh")(e.target.value)} maxLength={5000} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>ประโยคสั้น (TH) — แสดงบนหน้าจอใหญ่แทนคำอธิบายเต็ม ไม่บังคับ</span>
              <input value={form.summaryTh} onChange={(e) => set("summaryTh")(e.target.value)} maxLength={300} placeholder="1–2 บรรทัด เช่น เริ่มต้นธุรกิจจากความร่วมมือไทย–ญี่ปุ่น" />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>สินค้าในยุคนั้น (TH) — คั่นด้วยจุลภาค ไม่บังคับ</span>
              <input value={form.productTagsTh} onChange={(e) => set("productTagsTh")(e.target.value)} maxLength={255} placeholder="เช่น Servo, Motion Controller, Robot" />
            </label>
          </>
        ) : (
          <>
            <h3>English</h3>
            <label className="contact-form__field">
              <span>
                Year / Date (EN)<span className="admin-required">*</span>
              </span>
              <input value={form.yearEn} onChange={(e) => set("yearEn")(e.target.value)} maxLength={100} placeholder="e.g. 1996 or Founding" />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>
                Event Title (EN)<span className="admin-required">*</span>
              </span>
              <input value={form.titleEn} onChange={(e) => set("titleEn")(e.target.value)} maxLength={255} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>Event Description (EN)</span>
              <textarea rows={5} value={form.descriptionEn} onChange={(e) => set("descriptionEn")(e.target.value)} maxLength={5000} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>Short line (EN) — shown on large screens instead of the full description, optional</span>
              <input value={form.summaryEn} onChange={(e) => set("summaryEn")(e.target.value)} maxLength={300} />
            </label>
            <label className="contact-form__field" style={{ marginTop: 16 }}>
              <span>Products of that time (EN) — comma-separated, optional</span>
              <input value={form.productTagsEn} onChange={(e) => set("productTagsEn")(e.target.value)} maxLength={255} placeholder="e.g. Servo, Motion Controller, Robot" />
            </label>
          </>
        )}
      </div>

      <div className="admin-form__section panel">
        <h3>Image (optional)</h3>
        <label className="contact-form__field">
          <span>Current image preview / Upload / Replace / Remove</span>
          <ImageUploadField
            value={form.imageUrl}
            onChange={(url) => {
              set("imageUrl")(url);
              set("imagePosition")("");
            }}
          />
        </label>
        <PhotoPositionField
          imageUrl={form.imageUrl}
          value={form.imagePosition}
          aspectRatio={16 / 9}
          label="จัดตำแหน่งรูป — ส่วนที่จะแสดงเต็มจอในหน้าประวัติบริษัท"
          onChange={(pos) => set("imagePosition")(pos || "")}
        />
        <label className="contact-form__field" style={{ marginTop: 16 }}>
          <span>โทนรูป</span>
          <select value={form.photoStyle} onChange={(e) => set("photoStyle")(e.target.value)}>
            <option value="">ตามรูปที่อัปโหลด</option>
            <option value="archive">ภาพเก่า (โทนซีเปีย) — เหมาะกับรูปถ่ายจริงยุคก่อตั้ง</option>
          </select>
        </label>
      </div>

      <div className="admin-form__section panel">
        <h3>รูปสินค้า (optional)</h3>
        <p className="contact-admin__hint">
          รูปสินค้าแบบตัดพื้นหลัง (PNG พื้นใส) — เมื่อใส่แล้ว ปีนี้จะแสดงพื้นน้ำเงินพร้อมสินค้าทางขวาแทนรูปเต็มจอ
          ใช้รูปสินค้ารุ่นปัจจุบันจากแบรนด์ได้ แต่อย่าสื่อว่าเป็นรุ่นที่ขายในปีนั้นจริง
        </p>
        <p className="contact-admin__hint">ใส่ได้หลายสินค้า (สูงสุด 12) — สินค้าจะเลื่อนจากขวาไปซ้ายตามลำดับที่เห็น</p>
        <ImageListField value={form.productImages} onChange={set("productImages")} max={12} addLabel="+ เพิ่มสินค้า" />
      </div>
    </AboutUsFormShell>
  );
}
