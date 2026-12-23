import { useState } from "react";
import PhotoPositionField from "../../components/PhotoPositionField.jsx";
import { objectPositionStyle } from "../../utils/imagePosition.js";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import IconPicker from "../../components/IconPicker.jsx";
import { Icon } from "../../components/WhyTrisak.jsx";
import { EXP_PHOTOS_DEFAULT } from "../../components/ExpGallery.jsx";
import { translations } from "../../i18n/translations.js";
import { InlineInput, ItemTools } from "./AboutUsWhyEditor.jsx";

/**
 * Admin > About Us: the "Our Experience" slides laid out as on the site
 * (WorkSection in components/AboutUsSections.jsx), one slide at a time — the
 * label above them and, per slide, the photo, two title lines, tagline, text,
 * icon labels, an optional button and whether the brand logos show. Stored in
 * about_content.exp_slides as JSON text (see migration 063); empty = the
 * built-in slides.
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
  const en = translations.en.aboutUs.expSlides;
  const th = translations.th.aboutUs.expSlides;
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

export default function AboutUsExpEditor({ form, lang, onChange }) {
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState(null); // feature index whose icon picker is open
  const t = translations[lang]?.aboutUs || translations.en.aboutUs;
  const other = lang === "th" ? "en" : "th";

  const slides = parseSlides(form.exp_slides);
  const count = slides.length;
  const i = Math.min(active, count - 1);
  const s = slides[i];
  const show = (n) => {
    setActive(n);
    setPicker(null);
  };
  const setSlides = (list) => onChange("exp_slides", JSON.stringify(list));
  const update = (patch) => setSlides(slides.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const move = (dir) => {
    const next = [...slides];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setSlides(next);
    show(i + dir);
  };
  const remove = () => {
    setSlides(slides.filter((_, idx) => idx !== i));
    show(Math.max(0, i - 1));
  };
  const features = s?.features || [];
  const setFeatures = (list) => update({ features: list });

  // a text box for `${key}_${lang}`, the other language as its faded placeholder
  const field = (key, hint, { multiline = false, rows = 1 } = {}) => (
    <InlineInput
      multiline={multiline}
      rows={rows}
      value={s[`${key}_${lang}`] || ""}
      placeholder={s[`${key}_${other}`] || hint}
      aria-label={`${hint} สไลด์ที่ ${i + 1}`}
      onChange={(e) => update({ [`${key}_${lang}`]: e.target.value })}
    />
  );

  return (
    <section className="work exp-admin">
      <div className="xp">
        {s && (
          <div className="xp__viewport">
            <article className="xp__slide is-active">
              <img
                className="xp__photo"
                src={s.image || EXP_PHOTOS_DEFAULT[i % EXP_PHOTOS_DEFAULT.length]}
                alt=""
                style={s.image ? objectPositionStyle(s.image_position) : undefined}
              />
              <div className="container xp__copy">
                <span className="xp__eyebrow exp-admin__label">
                  <InlineInput
                    value={form[`exp_title_${lang}`] || ""}
                    placeholder={t.experienceTitle}
                    aria-label="ป้ายกำกับเหนือสไลด์ (ใช้ทุกสไลด์)"
                    onChange={(e) => onChange(`exp_title_${lang}`, e.target.value)}
                  />
                </span>
                <div className="exp-admin__bar">
                  <ItemTools index={i} count={count} min={1} label="สไลด์" onMove={move} onRemove={remove} />
                </div>
                <h2 className="xp__title">
                  {field("title1", "หัวข้อบรรทัด 1")}
                  <em>{field("title2", "หัวข้อบรรทัด 2 (สีน้ำเงิน)")}</em>
                </h2>
                <div className="xp__tagline">{field("tagline", "ประโยคเด่น", { multiline: true, rows: 1 })}</div>
                <div className="xp__body">{field("body", "รายละเอียด", { multiline: true, rows: 3 })}</div>

                <ul className="xp__features exp-admin__features">
                  {features.map((f, k) => {
                    const setFeature = (patch) => setFeatures(features.map((x, idx) => (idx === k ? { ...x, ...patch } : x)));
                    return (
                      <li key={k}>
                        <span className="why-admin__icon-wrap">
                          <button
                            type="button"
                            className="exp-admin__icon-btn why-admin__icon-btn"
                            data-icon-trigger=""
                            aria-label="เปลี่ยนไอคอน"
                            aria-expanded={picker === k}
                            title="คลิกเพื่อเปลี่ยนไอคอน"
                            onClick={() => setPicker(picker === k ? null : k)}
                          >
                            <Icon name={f.icon || "check"} />
                          </button>
                          {picker === k && (
                            <IconPicker value={f.icon || "check"} align="start" onChange={(icon) => setFeature({ icon })} onClose={() => setPicker(null)} />
                          )}
                        </span>
                        <InlineInput
                          multiline
                          rows={2}
                          value={f[`label_${lang}`] || ""}
                          placeholder={f[`label_${other}`] || "ข้อความใต้ไอคอน"}
                          aria-label={`ข้อความไอคอนที่ ${k + 1}`}
                          onChange={(e) => setFeature({ [`label_${lang}`]: e.target.value })}
                        />
                        <button
                          type="button"
                          className="contact-admin__remove"
                          onClick={() => setFeatures(features.filter((_, idx) => idx !== k))}
                          aria-label={`ลบไอคอนที่ ${k + 1}`}
                          title="ลบ"
                        >
                          ×
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {features.length < MAX_FEATURES && (
                  <button
                    type="button"
                    className="btn contact-admin__small-btn exp-admin__add-feature"
                    onClick={() => setFeatures([...features, { icon: "check", label_en: "", label_th: "" }])}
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
                      onChange={(e) => update({ [`cta_label_${lang}`]: e.target.value })}
                    />
                  </label>
                  <label className="exp-admin__field">
                    <span>ลิงก์ปุ่ม</span>
                    <input className="exp-admin__input" value={s.cta_to || ""} placeholder="/contacts หรือ https://…" onChange={(e) => update({ cta_to: e.target.value })} />
                  </label>
                  <label className="exp-admin__check">
                    <input type="checkbox" checked={!!s.brands} onChange={(e) => update({ brands: e.target.checked })} />
                    แสดงโลโก้แบรนด์ (จาก Admin &gt; Brands)
                  </label>
                  <div className="exp-admin__field exp-admin__photo-field">
                    <span>รูปของสไลด์นี้ (ว่าง = รูปเริ่มต้น · ใช้ร่วมกันทั้งสองภาษา)</span>
                    <ImageUploadField value={s.image || ""} onChange={(url) => update({ image: url, image_position: "" })} hidePreview />
                    <PhotoPositionField
                      imageUrl={s.image}
                      value={s.image_position}
                      aspectRatio={16 / 9}
                      label="จัดตำแหน่งรูป"
                      onChange={(pos) => update({ image_position: pos || "" })}
                    />
                  </div>
                </div>
              </div>
            </article>
          </div>
        )}

        {/* prev · dots · next, as on the site; here they only pick the slide to edit */}
        <div className="xp__nav">
          <button type="button" className="xp__arrow" onClick={() => show((i - 1 + count) % count)} disabled={count < 2} aria-label="สไลด์ก่อนหน้า">
            ‹
          </button>
          {slides.map((_, n) => (
            <button
              type="button"
              key={n}
              className={`xp__dot${n === i ? " is-active" : ""}`}
              onClick={() => show(n)}
              aria-label={`สไลด์ที่ ${n + 1}`}
              aria-current={n === i ? "true" : undefined}
            />
          ))}
          <button type="button" className="xp__arrow" onClick={() => show((i + 1) % count)} disabled={count < 2} aria-label="สไลด์ถัดไป">
            ›
          </button>
        </div>
      </div>

      <div className="container">
        <div className="sol-admin__list-actions why-admin__actions">
          <button
            type="button"
            className="btn contact-admin__small-btn"
            disabled={count >= MAX_SLIDES}
            onClick={() => {
              setSlides([...slides, emptySlide()]);
              show(count);
            }}
          >
            + เพิ่มสไลด์
          </button>
          <button type="button" className="btn contact-admin__small-btn" onClick={() => setSlides(builtInExpSlides(form.exp_images))}>
            ↺ ใช้ค่าเริ่มต้น
          </button>
        </div>
        <p className="contact-admin__hint">
          ใช้ลูกศร / จุด เลือกสไลด์ที่จะแก้ (หน้าเว็บจริงเลื่อนเองทุก 6 วินาที) · ลิงก์ปุ่มใช้ได้ทั้งหน้าในเว็บ (เริ่มด้วย /) และ https:// ·
          ข้อความที่ยังไม่แปลจะแสดงอีกภาษาแทน (ตัวจาง)
        </p>
      </div>
    </section>
  );
}
