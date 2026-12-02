import { useState } from "react";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import IconPicker from "../../components/IconPicker.jsx";
import { Icon } from "../../components/WhyTrisak.jsx";
import { EXP_PHOTOS_DEFAULT } from "../../components/ExpGallery.jsx";
import { translations } from "../../i18n/translations.js";
import { InlineInput, ItemTools } from "./HistoryWhyEditor.jsx";

/**
 * Admin > History: the "Our Experience" slides (WorkSection in
 * components/HistorySections.jsx) — the label above them and, per slide, the
 * photo, two title lines, tagline, text, icon labels, an optional button and
 * whether the brand logos show. Stored in about_content.exp_slides as JSON
 * text (see migration 063); empty = the built-in slides.
 */

const MAX_SLIDES = 8;
const MAX_FEATURES = 4;

const parseSlides = (text) => {
  try {
    const list = JSON.parse(text || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/**
 * The built-in slides in both languages, as stored in the DB. `photos` (the
 * older per-position photo list, exp_images) gives each slide its photo.
 */
export function builtInExpSlides(photos = []) {
  const en = translations.en.history.expSlides;
  const th = translations.th.history.expSlides;
  return en.map((s, i) => ({
    title1_en: s.title[0],
    title1_th: th[i]?.title[0] || "",
    title2_en: s.title[1],
    title2_th: th[i]?.title[1] || "",
    tagline_en: s.tagline,
    tagline_th: th[i]?.tagline || "",
    body_en: s.body,
    body_th: th[i]?.body || "",
    features: (s.features || []).map((f, k) => ({ icon: f.icon, label_en: f.label, label_th: th[i]?.features?.[k]?.label || "" })),
    cta_label_en: s.cta?.label || "",
    cta_label_th: th[i]?.cta?.label || "",
    cta_to: s.cta?.to || "",
    brands: !!s.brands,
    image: photos[i] || "",
  }));
}

const emptySlide = () => ({
  title1_en: "", title1_th: "", title2_en: "", title2_th: "",
  tagline_en: "", tagline_th: "", body_en: "", body_th: "",
  features: [], cta_label_en: "", cta_label_th: "", cta_to: "", brands: false, image: "",
});

export default function HistoryExpEditor({ form, lang, onChange }) {
  const [picker, setPicker] = useState(null); // "slide:feature" whose icon picker is open
  const t = translations[lang]?.history || translations.en.history;
  const other = lang === "th" ? "en" : "th";

  const slides = parseSlides(form.exp_slides);
  const setSlides = (list) => onChange("exp_slides", JSON.stringify(list));
  const update = (i, patch) => setSlides(slides.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  const move = (i, dir) => {
    const next = [...slides];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setSlides(next);
    setPicker(null);
  };
  const remove = (i) => {
    setSlides(slides.filter((_, idx) => idx !== i));
    setPicker(null);
  };
  const setFeatures = (i, features) => update(i, { features });

  // a text box for `${key}_${lang}`, the other language as its faded placeholder
  const field = (i, s, key, hint, { multiline = false, rows = 1 } = {}) => (
    <InlineInput
      multiline={multiline}
      rows={rows}
      value={s[`${key}_${lang}`] || ""}
      placeholder={s[`${key}_${other}`] || hint}
      aria-label={`${hint} สไลด์ที่ ${i + 1}`}
      onChange={(e) => update(i, { [`${key}_${lang}`]: e.target.value })}
    />
  );

  return (
    <section className="work exp-admin">
      <div className="container">
        <span className="xp__eyebrow exp-admin__label">
          <InlineInput
            value={form[`exp_title_${lang}`] || ""}
            placeholder={t.experienceTitle}
            aria-label="ป้ายกำกับเหนือสไลด์"
            onChange={(e) => onChange(`exp_title_${lang}`, e.target.value)}
          />
        </span>

        <ol className="exp-admin__list">
          {slides.map((s, i) => (
            <li className="exp-admin__slide" key={i}>
              <div className="exp-admin__photo">
                <img src={s.image || EXP_PHOTOS_DEFAULT[i % EXP_PHOTOS_DEFAULT.length]} alt="" />
                <ImageUploadField value={s.image || ""} onChange={(url) => update(i, { image: url })} hidePreview />
              </div>

              <div className="exp-admin__copy">
                <div className="exp-admin__bar">
                  <span className="xp__count">
                    {String(i + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
                  </span>
                  <ItemTools index={i} count={slides.length} min={1} label="สไลด์" onMove={(dir) => move(i, dir)} onRemove={() => remove(i)} />
                </div>
                <h3 className="xp__title">
                  {field(i, s, "title1", "หัวข้อบรรทัด 1")}
                  <em>{field(i, s, "title2", "หัวข้อบรรทัด 2 (สีน้ำเงิน)")}</em>
                </h3>
                <div className="xp__tagline">{field(i, s, "tagline", "ประโยคเด่น", { multiline: true, rows: 1 })}</div>
                <div className="xp__body">{field(i, s, "body", "รายละเอียด", { multiline: true, rows: 3 })}</div>

                <ul className="xp__features exp-admin__features">
                  {(s.features || []).map((f, k) => {
                    const id = `${i}:${k}`;
                    const setFeature = (patch) => setFeatures(i, s.features.map((x, idx) => (idx === k ? { ...x, ...patch } : x)));
                    return (
                      <li key={k}>
                        <span className="why-admin__icon-wrap">
                          <button
                            type="button"
                            className="exp-admin__icon-btn why-admin__icon-btn"
                            data-icon-trigger=""
                            aria-label="เปลี่ยนไอคอน"
                            aria-expanded={picker === id}
                            title="คลิกเพื่อเปลี่ยนไอคอน"
                            onClick={() => setPicker(picker === id ? null : id)}
                          >
                            <Icon name={f.icon || "check"} />
                          </button>
                          {picker === id && (
                            <IconPicker value={f.icon || "check"} align="start" onChange={(icon) => setFeature({ icon })} onClose={() => setPicker(null)} />
                          )}
                        </span>
                        <InlineInput
                          multiline
                          rows={2}
                          value={f[`label_${lang}`] || ""}
                          placeholder={f[`label_${other}`] || "ข้อความใต้ไอคอน"}
                          aria-label={`ข้อความไอคอนที่ ${k + 1} สไลด์ที่ ${i + 1}`}
                          onChange={(e) => setFeature({ [`label_${lang}`]: e.target.value })}
                        />
                        <button
                          type="button"
                          className="contact-admin__remove"
                          onClick={() => setFeatures(i, s.features.filter((_, idx) => idx !== k))}
                          aria-label={`ลบไอคอนที่ ${k + 1}`}
                          title="ลบ"
                        >
                          ×
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {(s.features || []).length < MAX_FEATURES && (
                  <button
                    type="button"
                    className="btn contact-admin__small-btn exp-admin__add-feature"
                    onClick={() => setFeatures(i, [...(s.features || []), { icon: "check", label_en: "", label_th: "" }])}
                  >
                    + เพิ่มไอคอน
                  </button>
                )}

                <div className="exp-admin__extras">
                  <label className="exp-admin__field">
                    <span>ข้อความปุ่ม (ว่าง = ไม่มีปุ่ม)</span>
                    <input
                      className="exp-admin__input"
                      value={s[`cta_label_${lang}`] || ""}
                      placeholder={s[`cta_label_${other}`] || "เช่น Talk to Our Sales Team"}
                      onChange={(e) => update(i, { [`cta_label_${lang}`]: e.target.value })}
                    />
                  </label>
                  <label className="exp-admin__field">
                    <span>ลิงก์ปุ่ม</span>
                    <input
                      className="exp-admin__input"
                      value={s.cta_to || ""}
                      placeholder="/contacts หรือ https://…"
                      onChange={(e) => update(i, { cta_to: e.target.value })}
                    />
                  </label>
                  <label className="exp-admin__check">
                    <input type="checkbox" checked={!!s.brands} onChange={(e) => update(i, { brands: e.target.checked })} />
                    แสดงโลโก้แบรนด์ (จาก Admin &gt; Brands)
                  </label>
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div className="sol-admin__list-actions why-admin__actions">
          <button type="button" className="btn contact-admin__small-btn" disabled={slides.length >= MAX_SLIDES} onClick={() => setSlides([...slides, emptySlide()])}>
            + เพิ่มสไลด์
          </button>
          <button type="button" className="btn contact-admin__small-btn" onClick={() => setSlides(builtInExpSlides(form.exp_images))}>
            ↺ ใช้ค่าเริ่มต้น
          </button>
        </div>
        <p className="contact-admin__hint">
          รูปว่าง = ใช้รูปเริ่มต้น (ใช้ร่วมกันทั้งสองภาษา) · ภาพแนวนอนคมชัดจะดูดีที่สุด · ลิงก์ปุ่มใช้ได้ทั้งหน้าในเว็บ (เริ่มด้วย /) และ https:// ·
          ข้อความที่ยังไม่แปลจะแสดงอีกภาษาแทน (ตัวจาง)
        </p>
      </div>
    </section>
  );
}
