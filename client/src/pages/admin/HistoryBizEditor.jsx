import { useState } from "react";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import IconPicker from "../../components/IconPicker.jsx";
import { Icon, parseIconList } from "../../components/WhyTrisak.jsx";
import { FIELD_IMAGES } from "../../components/BusinessFields.jsx";
import { translations } from "../../i18n/translations.js";
import { InlineInput, ItemTools, builtInWhyList } from "./HistoryWhyEditor.jsx";

/**
 * Admin > History: the "Our Business Fields" section (components/BusinessFields.jsx)
 * — heading, lede and each field's icon, title, text, photo and order.
 * Fields live in about_content.biz_fields as JSON text
 * ([{icon,title_en,title_th,body_en,body_th,image}]). The first field also
 * shows the brand logos on the page.
 */

const MAX_FIELDS = 8;

/** The built-in fields in both languages, as stored in the DB (no photos). */
export const builtInBizFields = () => builtInWhyList("bizFields").map((f) => ({ ...f, image: "" }));

export default function HistoryBizEditor({ form, lang, onChange }) {
  const [picker, setPicker] = useState(null); // index whose icon picker is open
  const t = translations[lang]?.history || translations.en.history;
  const other = lang === "th" ? "en" : "th";

  const bind = (base, placeholder, label) => ({
    value: form[`${base}_${lang}`] || "",
    placeholder,
    "aria-label": label,
    onChange: (e) => onChange(`${base}_${lang}`, e.target.value),
  });

  const fields = parseIconList(form.biz_fields);
  const setFields = (list) => onChange("biz_fields", JSON.stringify(list));
  const update = (i, patch) => setFields(fields.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  const move = (i, dir) => {
    const next = [...fields];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setFields(next);
    setPicker(null);
  };
  const remove = (i) => {
    setFields(fields.filter((_, idx) => idx !== i));
    setPicker(null);
  };

  return (
    <section className="bf biz-admin">
      <div className="container">
        <header className="bf__head">
          <h2 className="bf__title">
            <InlineInput multiline rows={1} {...bind("biz_title", t.bizTitle, "หัวข้อส่วน Business Fields")} />
          </h2>
          <div className="bf__lede">
            <InlineInput multiline rows={3} {...bind("biz_lede", t.bizLede, "คำอธิบายใต้หัวข้อ")} />
          </div>
        </header>

        <ol className="biz-admin__list">
          {fields.map((f, i) => (
            <li className="biz-admin__item" key={i}>
              <div className="biz-admin__photo">
                <img src={f.image || FIELD_IMAGES[i % FIELD_IMAGES.length]} alt="" />
                <ImageUploadField value={f.image || ""} onChange={(url) => update(i, { image: url })} hidePreview />
              </div>
              <div className="biz-admin__text">
                <div className="biz-admin__head">
                  <span className="bf__num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="why-admin__icon-wrap">
                    <button
                      type="button"
                      className="bf__stage-icon why-admin__icon-btn"
                      data-icon-trigger=""
                      aria-label="เปลี่ยนไอคอน"
                      aria-expanded={picker === i}
                      title="คลิกเพื่อเปลี่ยนไอคอน"
                      onClick={() => setPicker(picker === i ? null : i)}
                    >
                      <Icon name={f.icon || "check"} />
                      <span className="sol-admin__ring-edit" aria-hidden="true">✎</span>
                    </button>
                    {picker === i && (
                      <IconPicker
                        value={f.icon || "check"}
                        align="start"
                        onChange={(icon) => update(i, { icon })}
                        onClose={() => setPicker(null)}
                      />
                    )}
                  </span>
                  <ItemTools index={i} count={fields.length} min={1} label="ธุรกิจ" onMove={(dir) => move(i, dir)} onRemove={() => remove(i)} />
                </div>
                <h3 className="bf__stage-title">
                  <InlineInput
                    multiline
                    rows={2}
                    value={f[`title_${lang}`] || ""}
                    placeholder={f[`title_${other}`] || "ชื่อธุรกิจ"}
                    aria-label={`ชื่อธุรกิจที่ ${i + 1}`}
                    onChange={(e) => update(i, { [`title_${lang}`]: e.target.value })}
                  />
                </h3>
                <div className="bf__stage-body">
                  <InlineInput
                    multiline
                    rows={5}
                    value={f[`body_${lang}`] || ""}
                    placeholder={f[`body_${other}`] || "รายละเอียด"}
                    aria-label={`รายละเอียดธุรกิจที่ ${i + 1}`}
                    onChange={(e) => update(i, { [`body_${lang}`]: e.target.value })}
                  />
                </div>
                {i === 0 && <p className="contact-admin__hint">ลำดับที่ 1 แสดงโลโก้แบรนด์ (จาก Admin &gt; Brands) ใต้รายละเอียด</p>}
              </div>
            </li>
          ))}
        </ol>

        <div className="sol-admin__list-actions why-admin__actions">
          <button
            type="button"
            className="btn contact-admin__small-btn"
            disabled={fields.length >= MAX_FIELDS}
            onClick={() => setFields([...fields, { icon: "check", title_en: "", title_th: "", body_en: "", body_th: "", image: "" }])}
          >
            + เพิ่มธุรกิจ
          </button>
          <button type="button" className="btn contact-admin__small-btn" onClick={() => setFields(builtInBizFields())}>
            ↺ ใช้ค่าเริ่มต้น
          </button>
        </div>
        <p className="contact-admin__hint">
          คลิกไอคอนเพื่อเปลี่ยน · รูปว่าง = ใช้รูปเริ่มต้น (ใช้ร่วมกันทั้งสองภาษา) · ข้อความที่ยังไม่แปลจะแสดงอีกภาษาแทน (ตัวจาง)
        </p>
      </div>
    </section>
  );
}
