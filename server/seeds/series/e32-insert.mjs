import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const ex = await pool.query(`SELECT id FROM series WHERE slug='e32' OR name ILIKE 'e32%'`);
if (ex.rows.length) { console.log("exists", ex.rows); process.exit(1); }
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const keySpecs = [
  r("400°C", "Max. heat resistance (heat-resistant models)", "ทนความร้อนสูงสุด (รุ่นทนความร้อน)"),
  r("6 m", "E32-LT11 through-beam with E3NX-FA", "E32-LT11 แบบ Through-beam กับ E3NX-FA"),
  r("Through-beam / Reflective", "Sensing methods", "วิธีการตรวจจับ"),
  r("IP67", "Degree of protection (standard models)", "ระดับการป้องกัน (รุ่นมาตรฐาน)"),
];
const highlights = [
  hl("Special-beam heads", "หัวแสงพิเศษ",
    "Small-spot, area-sensing (E32-T16J), limited-reflective (E32-L24L) and high-power (E32-T17L) heads solve small workpieces, vibration and dust problems.",
    "หัวแสงจุดเล็ก หัวตรวจจับเป็นพื้นที่ (E32-T16J) หัวสะท้อนแบบจำกัดระยะ (E32-L24L) และหัวกำลังสูง (E32-T17L) แก้ปัญหาชิ้นงานเล็ก การสั่น และฝุ่น"),
  hl("For harsh environments", "สำหรับสภาพแวดล้อมรุนแรง",
    "Heat-resistant models up to 400°C, chemical-resistant models with fluororesin cover, and vacuum-resistant models.",
    "รุ่นทนความร้อนสูงถึง 400°C รุ่นทนสารเคมีหุ้มฟลูออโรเรซิน และรุ่นใช้งานในสุญญากาศ"),
  hl("Application-specific models", "รุ่นเฉพาะงาน",
    "Label detection (E32-G14), alignment check (E32-L16), liquid-level detection (E32-D36T), and glass-substrate and wafer mapping for semiconductor and FPD lines.",
    "ตรวจจับฉลาก (E32-G14) ตรวจการวางตำแหน่ง (E32-L16) ตรวจระดับของเหลว (E32-D36T) และตรวจแผ่นกระจกและเวเฟอร์สำหรับไลน์เซมิคอนดักเตอร์และจอ FPD"),
  hl("Fits small spaces", "ใส่ในพื้นที่แคบได้",
    "Only the fiber head goes to the detection point, while the amplifier (E3NX, E3X) mounts away from it. Many models allow free cutting of the fiber.",
    "นำเฉพาะหัวไฟเบอร์ไปติดที่จุดตรวจจับ ส่วนแอมป์ (E3NX, E3X) ติดตั้งห่างออกไปได้ หลายรุ่นตัดความยาวไฟเบอร์เองได้"),
];
const specGroups = [
  { title_en: "Lineup", title_th: "กลุ่มรุ่น", rows: [
    r("Through-beam, reflective, convergent-reflective", "Standard models", "รุ่นมาตรฐาน"),
    r("Small spot, area sensing, limited-reflective, high power", "Special-beam models", "รุ่นหัวแสงพิเศษ"),
    r("Heat (up to 400°C), chemical, vacuum", "Environment-resistive models", "รุ่นทนสภาพแวดล้อม"),
    r("Label, alignment, liquid level, glass substrate and wafer mapping", "Application models", "รุ่นเฉพาะงาน"),
  ]},
  { title_en: "Example: E32-T14", title_th: "ตัวอย่าง: E32-T14", rows: [
    r("Through-beam, square, side-view", "Type", "ชนิด"),
    r("4,000 mm", "Sensing distance", "ระยะตรวจจับ"),
    r("R25, 2 m, free cut", "Fiber", "ไฟเบอร์"),
    r("-40 to 70°C, IP67", "Environment", "สภาพแวดล้อม"),
  ]},
  { title_en: "Materials", title_th: "วัสดุ", rows: [
    r("Plastic, or glass for heat-resistant models", "Fiber core", "แกนไฟเบอร์"),
    r("Polyethylene, fluororesin or SUS spiral", "Sheath", "ปลอกหุ้ม"),
  ]},
];
const apps = [
  ["Small workpieces and tight spaces", "ชิ้นงานเล็กและพื้นที่แคบ"],
  ["High-temperature or chemical environments", "พื้นที่อุณหภูมิสูงหรือมีสารเคมี"],
  ["Label and liquid-level detection", "ตรวจจับฉลากและระดับของเหลว"],
  ["Semiconductor wafer and glass substrate handling", "งานเวเฟอร์เซมิคอนดักเตอร์และแผ่นกระจก"],
];
const { rows } = await pool.query(
  `INSERT INTO series (brand_id, category_id, name, slug, tagline, tagline_th, description, description_th,
     key_specs, highlights, spec_groups, applications_en, applications_th, application_items,
     model_prefixes, sources, is_new, is_active, sort_order)
   VALUES (1, 39, 'E32', 'e32', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'E32', $11, false, true, 0)
   RETURNING id`,
  [
    "Omron fiber units: standard, special-beam, environment-resistive and application-specific heads.",
    "ไฟเบอร์ยูนิตของ Omron ครบทั้งรุ่นมาตรฐาน หัวแสงพิเศษ รุ่นทนสภาพแวดล้อม และรุ่นเฉพาะงาน",
    "E32 is Omron's fiber unit series, used with E3NX and E3X fiber amplifiers. Through-beam and reflective heads come in many shapes, plus special-beam models for small or vibrating workpieces, environment-resistive models for heat up to 400°C, chemicals and vacuum, and application models for label, liquid-level, glass substrate and wafer detection.",
    "E32 คือไฟเบอร์ยูนิตของ Omron ใช้คู่กับแอมป์ไฟเบอร์ E3NX และ E3X มีหัวแบบ Through-beam และแบบสะท้อนหลายรูปทรง พร้อมรุ่นหัวแสงพิเศษสำหรับชิ้นงานเล็กหรือสั่น รุ่นทนสภาพแวดล้อม ทนความร้อนถึง 400°C สารเคมี และสุญญากาศ และรุ่นเฉพาะงานสำหรับตรวจฉลาก ระดับของเหลว แผ่นกระจก และเวเฟอร์",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([
      { label: "OMRON Fiber Sensor catalog (E32 Fiber Units)", url: "https://assets.rs-online.com/v1698933506/Datasheets/6db83633efadf1c72aee5a545551d83c.pdf" },
      { label: "OMRON E32-T14 2M product sheet", url: "https://docs.rs-online.com/785b/A700000014064409.pdf" },
      { label: "OMRON E3NX-FA datasheet (E32-LT11 sensing distance)", url: "https://files.omron.eu/downloads/latest/datasheet/en/e426_e3nx-fa_datasheet_en.pdf" },
    ]),
  ]
);
console.log("inserted", rows[0].id, "linked", await autoLinkProducts());
await pool.end();
