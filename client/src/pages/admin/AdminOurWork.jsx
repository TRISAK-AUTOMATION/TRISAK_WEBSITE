import { useEffect, useState } from "react";
import { api } from "../../api/client.js";
import AdminBreadcrumb from "../../components/AdminBreadcrumb.jsx";
import ImageUploadField from "../../components/ImageUploadField.jsx";
import SuccessModal from "../../components/SuccessModal.jsx";
import PhotoPositionField from "../../components/PhotoPositionField.jsx";
import SectionLabel from "../../components/SectionLabel.jsx";
import { WORK_URL } from "../../components/SolutionProjects.jsx";
import { builtInSolutionDetail } from "../../utils/solutionDetail.js";
import ImagePositionField from "../../components/ImagePositionField.jsx";
import { formatPosition, parsePosition } from "../../utils/imagePosition.js";
import { InlineInput, notifySolutionsChanged } from "./AdminAutomationSolution.jsx";
import { RowTools } from "./AdminSolutionPage.jsx";

/**
 * Admin > Our Work — every solution's past projects (solutions.detail.projects),
 * shown on the public /projects page in this order (solution by solution).
 * Each project belongs to one solution (stored in its detail).
 */

const MAX_PROJECTS = 12; // per solution, as the server allows
// id is left empty: the server makes one from the English title on save
const emptyProject = () => ({
  id: "", image: "", title_en: "", title_th: "", client_en: "", client_th: "",
  result_en: "", result_th: "", body_en: "", body_th: "",
});

export default function AdminOurWork() {
  const [lang, setLang] = useState("th");
  const [rows, setRows] = useState([]);
  const [work, setWork] = useState({}); // solution id → its projects
  const [saved, setSaved] = useState({}); // solution id → JSON of its stored projects
  const [hero, setHero] = useState({ work_hero_image: "", work_hero_position: null }); // /projects hero photo
  const [savedHero, setSavedHero] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const load = (list) => {
    setRows(list);
    const w = Object.fromEntries(list.map((r) => [r.id, r.detail?.projects || []]));
    setWork(w);
    setSaved(Object.fromEntries(Object.entries(w).map(([id, p]) => [id, JSON.stringify(p)])));
  };

  const loadHero = (c) => {
    const h = { work_hero_image: c?.work_hero_image || "", work_hero_position: c?.work_hero_position || null };
    setHero(h);
    setSavedHero(JSON.stringify(h));
  };

  useEffect(() => {
    Promise.all([api.adminGetSolutions(), api.adminGetAutomationSolutionContent()])
      .then(([list, content]) => {
        load(list || []);
        loadHero(content);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="empty-state">กำลังโหลด…</p>;

  const th = lang === "th";
  const other = th ? "en" : "th";
  const changed = rows.filter((r) => JSON.stringify(work[r.id]) !== saved[r.id]);
  const heroDirty = JSON.stringify(hero) !== savedHero;
  const hasChanges = heroDirty || changed.length > 0;

  const setProjects = (solId, projects) => {
    setSuccess(false);
    setWork((w) => ({ ...w, [solId]: projects }));
  };
  const bind = (obj, field, label, onPatch) => ({
    value: obj[`${field}_${lang}`] || "",
    placeholder: obj[`${field}_${other}`] || label,
    "aria-label": label,
    onChange: (e) => onPatch({ [`${field}_${lang}`]: e.target.value }),
  });

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      if (heroDirty) loadHero(await api.adminUpdateWorkPageHero(hero));
      const next = [...rows];
      for (const r of changed) {
        // a solution without a saved page shows the built-in text: keep it when adding projects
        const base = r.detail || builtInSolutionDetail(r.slug) || {};
        const row = await api.adminUpdateSolutionDetail(r.id, { ...base, projects: work[r.id] });
        next[next.findIndex((x) => x.id === r.id)] = row;
      }
      // the server trims, drops untitled projects and gives new ones an id: show what was stored
      load(next);
      notifySolutionsChanged();
      setSuccess(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="sol-admin">
      <AdminBreadcrumb items={[{ label: "ผลงานของเรา (Our Work)" }]} />

      <div className="admin-edit-tabbar admin-edit-tabbar--actions-only">
        <div className="admin-edit-tabbar__actions home-admin__toolbar">
          <label className="career-admin__lang">
            <span>ภาษา</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="th">🇹🇭 ภาษาไทย</option>
              <option value="en">🇬🇧 English</option>
            </select>
          </label>
          <a className="btn" href={WORK_URL} target="_blank" rel="noopener noreferrer">
            ดูหน้าเว็บ ↗
          </a>
          <button type="button" className="btn btn-primary" disabled={saving || !hasChanges} onClick={handleSave}>
            💾 {saving ? "กำลังบันทึก…" : hasChanges ? "บันทึก" : "บันทึกแล้ว"}
          </button>
        </div>
      </div>

      {error && <p className="contact-form__status contact-form__status--error">{error}</p>}
      {success && <SuccessModal onClose={() => setSuccess(false)} />}

      <div className="admin-edit-notice">
        🔔 กำลังแก้ไขเวอร์ชัน <strong>{th ? "ภาษาไทย 🇹🇭" : "English 🇬🇧"}</strong> — ผลงานทั้งหมดแสดงรวมกันที่หน้า <code>{WORK_URL}</code>{" "}
        เรียงตาม Solution ด้านล่าง ผลงานแต่ละชิ้นต้องอยู่ใต้ Solution ที่เกี่ยวข้อง และปุ่ม "ดูผลงานของเรา" จะขึ้นในหน้า Solution ที่มีผลงาน
        ช่องที่เว้นว่างจะใช้ข้อความอีกภาษา (ตัวจาง)
      </div>

      <div className="home-admin__page">
        <div className="panel home-admin__hero-bg">
          <span className="admin-edit-sidebar__label">
            ภาพหรือวิดีโอพื้นหลัง hero หน้า {WORK_URL} (ไม่บังคับ — ใช้ร่วมกันทั้งสองภาษา ถ้าไม่ใส่จะใช้รูปของผลงานชิ้นแรก)
          </span>
          <ImageUploadField
            accept="image/*,video/mp4"
            maxSizeMB={10}
            value={hero.work_hero_image}
            onChange={(url) => {
              setSuccess(false);
              setHero({ work_hero_image: url || "", work_hero_position: null });
            }}
          />
          <PhotoPositionField
            imageUrl={hero.work_hero_image}
            value={hero.work_hero_position}
            aspectRatio={16 / 5}
            onChange={(pos) => {
              setSuccess(false);
              setHero((h) => ({ ...h, work_hero_position: pos }));
            }}
          />
        </div>

        {rows.map((r) => {
          const projects = work[r.id] || [];
          const edit = (i, patch) => setProjects(r.id, projects.map((x, idx) => (idx === i ? { ...x, ...patch } : x)));
          const move = (i, dir) => {
            const next = [...projects];
            [next[i], next[i + dir]] = [next[i + dir], next[i]];
            setProjects(r.id, next);
          };
          return (
            <section className="section sol-work" key={r.id}>
              <div className="container">
                <SectionLabel title={(th && r.name_th) || r.name} />
                <ul className="sol-work__grid">
                  {projects.map((p, i) => {
                    const patch = (x) => edit(i, x);
                    const pos = parsePosition(p.image_position);
                    return (
                      <li key={p.id || `new-${i}`} className="sol-work__card">
                        <div className="sol-work__link sol-admin__project">
                          {/* the card photo itself is the position frame: drag it to pick what stays in view */}
                          <div className="sol-work__media">
                            {p.image && (
                              <ImagePositionField
                                imageUrl={p.image}
                                positionX={pos.x}
                                positionY={pos.y}
                                aspectRatio={16 / 10}
                                onChange={(pos) => patch({ image_position: formatPosition(pos) })}
                              />
                            )}
                          </div>
                          <div className="sol-work__copy">
                            <div className="sol-admin__project-bar">
                              <span className="admin-edit-sidebar__label">ผลงานที่ {i + 1}</span>
                              <RowTools
                                index={i}
                                count={projects.length}
                                label="ผลงาน"
                                onMove={(dir) => move(i, dir)}
                                onRemove={() => setProjects(r.id, projects.filter((_, idx) => idx !== i))}
                              />
                            </div>
                            <ImageUploadField value={p.image || ""} onChange={(url) => patch({ image: url, image_position: null })} hidePreview />
                            {p.image && (
                              <p className="contact-admin__hint">
                                ลากรูปด้านบนเพื่อเลือกส่วนที่จะแสดง
                                {p.image_position && p.image_position !== "50% 50%" && (
                                  <>
                                    {" · "}
                                    <button type="button" className="sol-admin__link-btn" onClick={() => patch({ image_position: null })}>
                                      กลับไปกึ่งกลาง
                                    </button>
                                  </>
                                )}
                              </p>
                            )}
                            <span className="sol-work__client">
                              <InlineInput {...bind(p, "client", "ลูกค้า / อุตสาหกรรม (ไม่บังคับ)", patch)} />
                            </span>
                            <p className="contact-admin__hint sol-admin__privacy">
                              ใส่ชื่อบริษัทเฉพาะเมื่อลูกค้าอนุญาตเป็นลายลักษณ์อักษรแล้ว ไม่อย่างนั้นใส่ประเภทอุตสาหกรรมแทน เช่น
                              "โรงงานชิ้นส่วนยานยนต์" — และเลือกรูปที่ไม่มีโลโก้ลูกค้า หน้าคน หรือข้อมูลบนหน้าจอ
                            </p>
                            <h3 className="sol-work__title">
                              <InlineInput multiline rows={2} {...bind(p, "title", "ชื่องาน (จำเป็น)", patch)} />
                            </h3>
                            <div className="sol-work__body">
                              <InlineInput multiline rows={4} {...bind(p, "body", "รายละเอียดงาน (ไม่บังคับ) — เล่าโจทย์และสิ่งที่ทำ", patch)} />
                            </div>
                            <div className="sol-work__result">
                              <InlineInput multiline rows={2} {...bind(p, "result", "ผลลัพธ์ 1 บรรทัด เช่น ลดเวลาหยุดเครื่อง 30%", patch)} />
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {!projects.length && <p className="sol-admin__empty">ยังไม่มีผลงานของ Solution นี้</p>}
                <button
                  type="button"
                  className="btn sol-admin__add"
                  disabled={projects.length >= MAX_PROJECTS}
                  onClick={() => setProjects(r.id, [...projects, emptyProject()])}
                >
                  + เพิ่มผลงาน
                </button>
              </div>
            </section>
          );
        })}
        {!rows.length && <p className="empty-state">ยังไม่มี Solution — เพิ่มได้ที่ Admin &gt; Automation Solution</p>}
      </div>
    </div>
  );
}
