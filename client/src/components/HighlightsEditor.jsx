import ImageUploadField from "./ImageUploadField.jsx";
import HighlightIcon, { HIGHLIGHT_ICON_NAMES } from "./highlightIcons.jsx";

// limit matches the server (cleanHighlights in server/src/controllers/adminController.js)
export const MAX_HIGHLIGHTS = 12;

export const emptyHighlight = () => ({
  image: "",
  icon: "",
  title_en: "",
  title_th: "",
  body_en: "",
  body_th: "",
  note_en: "",
  note_th: "",
});

/** Stored highlights → editable rows with every field present. */
export const toHighlightRows = (v) => (Array.isArray(v) ? v : []).map((h) => ({ ...emptyHighlight(), ...h }));

/** Move item i by `step` (-1 up, +1 down) in a copy of the list. */
export function move(list, i, step) {
  const j = i + step;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

/** ↑ ↓ ✕ buttons for one item of a repeatable list. */
export function RowTools({ index, count, onMove, onRemove, label }) {
  return (
    <div className="guide-edit__tools">
      <button type="button" className="btn" onClick={() => onMove(index, -1)} disabled={index === 0} aria-label={`เลื่อน${label}ขึ้น`}>
        ↑
      </button>
      <button type="button" className="btn" onClick={() => onMove(index, 1)} disabled={index === count - 1} aria-label={`เลื่อน${label}ลง`}>
        ↓
      </button>
      <button type="button" className="btn guide-edit__remove" onClick={() => onRemove(index)} aria-label={`ลบ${label}`}>
        ลบ
      </button>
    </div>
  );
}

/**
 * Highlights of a series or a product page: Tabler icon, title, one-line
 * text, optional note and picture (rules: server/seeds/series/HIGHLIGHTS.md).
 */
export default function HighlightsEditor({ highlights, onChange }) {
  const set = (i, key, value) => onChange(highlights.map((h, j) => (j === i ? { ...h, [key]: value } : h)));
  return (
    <>
      <div className="admin-edit-notice">
        จุดเด่น 4–8 ข้อ (สูงสุด {MAX_HIGHLIGHTS}) — ไอคอนไม่ซ้ำกัน, หัวข้อไม่เกิน 3 คำ, ข้อความ 1 ประโยค
        ไม่เกิน 10 คำ ไม่ใส่จุดท้าย, เงื่อนไขเช่น "Depending on model" ใส่ในหมายเหตุ, ใช้ Sentence case
        ห้ามพิมพ์ใหญ่ทั้งประโยค — ไม่ใส่รูปก็ได้ (รายละเอียด: server/seeds/series/HIGHLIGHTS.md)
      </div>
      {highlights.length === 0 && <p className="guide-edit__empty">ยังไม่มีจุดเด่น</p>}
      {highlights.map((h, i) => (
        <div className="guide-edit__item" key={i}>
          <div className="guide-edit__item-head">
            <strong>จุดเด่น #{i + 1}</strong>
            <RowTools
              index={i}
              count={highlights.length}
              label="จุดเด่น"
              onMove={(a, step) => onChange(move(highlights, a, step))}
              onRemove={(a) => onChange(highlights.filter((_, j) => j !== a))}
            />
          </div>
          <div className="guide-edit__highlight">
            <div className="guide-edit__highlight-image">
              <span className="admin-edit-sidebar__label">รูปประกอบ</span>
              <ImageUploadField value={h.image} minWidth={1000} onChange={(url) => set(i, "image", url || "")} />
            </div>
            <div>
              <label className="contact-form__field">
                <span>ไอคอน (Tabler)</span>
                <span className="guide-edit__icon-pick">
                  <HighlightIcon name={h.icon} size={24} />
                  <select value={h.icon || ""} onChange={(e) => set(i, "icon", e.target.value)}>
                    <option value="">— ไม่มีไอคอน —</option>
                    {HIGHLIGHT_ICON_NAMES.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <div className="guide-edit__pair guide-edit__pair--tight">
                <label className="contact-form__field">
                  <span>หัวข้อ — EN</span>
                  <input value={h.title_en} onChange={(e) => set(i, "title_en", e.target.value)} />
                </label>
                <label className="contact-form__field">
                  <span>หัวข้อ — TH</span>
                  <input value={h.title_th} onChange={(e) => set(i, "title_th", e.target.value)} />
                </label>
              </div>
              <div className="guide-edit__pair guide-edit__pair--tight">
                <label className="contact-form__field">
                  <span>ข้อความ — EN</span>
                  <textarea rows={3} value={h.body_en} onChange={(e) => set(i, "body_en", e.target.value)} />
                </label>
                <label className="contact-form__field">
                  <span>ข้อความ — TH</span>
                  <textarea rows={3} value={h.body_th} onChange={(e) => set(i, "body_th", e.target.value)} />
                </label>
              </div>
              <div className="guide-edit__pair guide-edit__pair--tight">
                <label className="contact-form__field">
                  <span>หมายเหตุ — EN (ไม่บังคับ)</span>
                  <input value={h.note_en || ""} onChange={(e) => set(i, "note_en", e.target.value)} />
                </label>
                <label className="contact-form__field">
                  <span>หมายเหตุ — TH (ไม่บังคับ)</span>
                  <input value={h.note_th || ""} onChange={(e) => set(i, "note_th", e.target.value)} />
                </label>
              </div>
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        className="btn guide-edit__add"
        disabled={highlights.length >= MAX_HIGHLIGHTS}
        onClick={() => onChange([...highlights, emptyHighlight()])}
      >
        + เพิ่มจุดเด่น
      </button>
    </>
  );
}
