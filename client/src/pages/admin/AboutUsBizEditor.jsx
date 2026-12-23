import { useState } from "react";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import PhotoPositionField from "../../components/PhotoPositionField.jsx";
import { objectPositionStyle } from "../../utils/imagePosition.js";
import IconPicker from "../../components/IconPicker.jsx";
import { Icon, parseIconList } from "../../components/WhyTrisak.jsx";
import { FIELD_IMAGES } from "../../components/BusinessFields.jsx";
import { translations } from "../../i18n/translations.js";
import { InlineInput, ItemTools, builtInWhyList } from "./AboutUsWhyEditor.jsx";

/**
 * Admin > About Us: the "Our Business Fields" section laid out as on the site
 * (components/BusinessFields.jsx) — heading and lede, the numbered list on the
 * left (title, icon, order) and the stage on the right showing the chosen
 * field's photo and text. Click a row to edit that field in the stage.
 * Fields live in about_content.biz_fields as JSON text
 * ([{icon,title_en,title_th,body_en,body_th,image}]). The first field also
 * shows the brand logos on the page.
 */

const MAX_FIELDS = 8;
const pad = (n) => String(n).padStart(2, "0");

/** The built-in fields in both languages, as stored in the DB (no photos). */
export const builtInBizFields = () => builtInWhyList("bizFields").map((f) => ({ ...f, image: "" }));

export default function AboutUsBizEditor({ form, lang, onChange }) {
  const [active, setActive] = useState(0);
  const [picker, setPicker] = useState(null); // index whose icon picker is open
  const t = translations[lang]?.aboutUs || translations.en.aboutUs;
  const other = lang === "th" ? "en" : "th";

  const bind = (base, placeholder, label) => ({
    value: form[`${base}_${lang}`] || "",
    placeholder,
    "aria-label": label,
    onChange: (e) => onChange(`${base}_${lang}`, e.target.value),
  });

  const fields = parseIconList(form.biz_fields);
  const count = fields.length;
  const cur = Math.min(active, count - 1);
  const f = fields[cur];
  const setFields = (list) => onChange("biz_fields", JSON.stringify(list));
  const update = (i, patch) => setFields(fields.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
  const move = (i, dir) => {
    const next = [...fields];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setFields(next);
    setActive(i + dir);
    setPicker(null);
  };
  const remove = (i) => {
    setFields(fields.filter((_, idx) => idx !== i));
    setActive(Math.max(0, i - 1));
    setPicker(null);
  };
  const text = (i, key, hint, rows) => (
    <InlineInput
      multiline
      rows={rows}
      value={fields[i][`${key}_${lang}`] || ""}
      placeholder={fields[i][`${key}_${other}`] || hint}
      aria-label={`${hint}ที่ ${i + 1}`}
      onChange={(e) => update(i, { [`${key}_${lang}`]: e.target.value })}
    />
  );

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

        <div className="bf__body">
          <ol className="bf__list">
            {fields.map((x, i) => (
              <li key={i} className={`bf__item biz-admin__row${i === cur ? " is-active" : ""}`} onClick={() => setActive(i)}>
                <div className="bf__tab">
                  <span className="bf__num">{pad(i + 1)}</span>
                  <span className="bf__tab-title">{text(i, "title", "ชื่อธุรกิจ", 2)}</span>
                  <span className="why-admin__icon-wrap">
                    <button
                      type="button"
                      className="bf__tab-icon why-admin__icon-btn"
                      data-icon-trigger=""
                      aria-label={`เปลี่ยนไอคอนธุรกิจที่ ${i + 1}`}
                      aria-expanded={picker === i}
                      title="คลิกเพื่อเปลี่ยนไอคอน"
                      onClick={() => setPicker(picker === i ? null : i)}
                    >
                      <Icon name={x.icon || "check"} />
                    </button>
                    {picker === i && (
                      <IconPicker value={x.icon || "check"} align="start" onChange={(icon) => update(i, { icon })} onClose={() => setPicker(null)} />
                    )}
                  </span>
                </div>
                <ItemTools index={i} count={count} min={1} label="ธุรกิจ" onMove={(dir) => move(i, dir)} onRemove={() => remove(i)} />
              </li>
            ))}
          </ol>

          {f && (
            <div className="bf__stage">
              <div className="bf__slide is-active">
                <img className="bf__photo" src={f.image || FIELD_IMAGES[cur % FIELD_IMAGES.length]} alt="" style={f.image ? objectPositionStyle(f.image_position) : undefined} />
                <div className="bf__stage-copy">
                  <span className="bf__stage-icon">
                    <Icon name={f.icon || "check"} />
                  </span>
                  <h3 className="bf__stage-title">{f[`title_${lang}`] || f[`title_${other}`] || "ชื่อธุรกิจ"}</h3>
                  <div className="bf__stage-body">{text(cur, "body", "รายละเอียด", 5)}</div>
                  {cur === 0 && <p className="contact-admin__hint">ลำดับที่ 1 แสดงโลโก้แบรนด์ (จาก Admin &gt; Brands) ใต้รายละเอียด</p>}
                  <div className="biz-admin__upload">
                    <span className="admin-edit-sidebar__label">รูปของธุรกิจนี้ (ว่าง = รูปเริ่มต้น)</span>
                    <ImageUploadField value={f.image || ""} onChange={(url) => update(cur, { image: url, image_position: "" })} hidePreview />
                    <PhotoPositionField
                      imageUrl={f.image}
                      value={f.image_position}
                      aspectRatio={4 / 3}
                      onChange={(pos) => update(cur, { image_position: pos || "" })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="sol-admin__list-actions why-admin__actions">
          <button
            type="button"
            className="btn contact-admin__small-btn"
            disabled={count >= MAX_FIELDS}
            onClick={() => {
              setFields([...fields, { icon: "check", title_en: "", title_th: "", body_en: "", body_th: "", image: "" }]);
              setActive(count);
            }}
          >
            + เพิ่มธุรกิจ
          </button>
          <button type="button" className="btn contact-admin__small-btn" onClick={() => setFields(builtInBizFields())}>
            ↺ ใช้ค่าเริ่มต้น
          </button>
        </div>
        <p className="contact-admin__hint">
          คลิกแถวทางซ้ายเพื่อแก้รายละเอียดและรูปทางขวา · คลิกไอคอนเพื่อเปลี่ยน · รูปใช้ร่วมกันทั้งสองภาษา · ข้อความที่ยังไม่แปลจะแสดงอีกภาษาแทน (ตัวจาง)
        </p>
      </div>
    </section>
  );
}
