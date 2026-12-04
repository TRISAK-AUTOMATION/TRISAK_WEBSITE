import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const ex = await pool.query(`SELECT id FROM series WHERE slug='e3nx' OR name ILIKE 'e3nx%'`);
if (ex.rows.length) { console.log("exists", ex.rows); process.exit(1); }
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const keySpecs = [
  r("1.5×", "Sensing distance vs. E3X-HD", "ระยะตรวจจับเทียบกับ E3X-HD"),
  r("30 µs", "Response time (super-high-speed mode)", "เวลาตอบสนอง (โหมด Super-high-speed)"),
  r("30 units", "Max. connectable amplifiers", "ต่อแอมป์ได้สูงสุด"),
  r("IO-Link", "E3NX-FA51-IL3 / FA54-IL3", "E3NX-FA51-IL3 / FA54-IL3"),
];
const highlights = [
  hl("Ultra-stable detection", "ตรวจจับเสถียรสูง",
    "GIGA RAY2S raises optical coupling efficiency to 40%, giving 1.5 times the sensing distance and 1/10 the minimum sensing object of E3X-HD.",
    "GIGA RAY2S เพิ่มประสิทธิภาพการส่งแสงเข้าไฟเบอร์เป็น 40% ได้ระยะตรวจจับไกลขึ้น 1.5 เท่า และตรวจวัตถุเล็กลง 1/10 เทียบกับ E3X-HD"),
  hl("Low noise, fast processing", "สัญญาณรบกวนต่ำ ประมวลผลเร็ว",
    "Smart Noise Reduction improves the signal-to-noise ratio 2.5 times, and the N-Core IC doubles processing speed for a 30 µs response.",
    "Smart Noise Reduction เพิ่มอัตราสัญญาณต่อสัญญาณรบกวน 2.5 เท่า และชิป N-Core ประมวลผลเร็วขึ้น 2 เท่า ตอบสนองได้ 30 µs"),
  hl("Smart Tuning in one step", "Smart Tuning ขั้นตอนเดียว",
    "Press TUNE once with and once without the workpiece, and light intensity and threshold are set to optimum values, from transparent to black workpieces.",
    "กดปุ่ม TUNE ครั้งหนึ่งตอนมีชิ้นงาน อีกครั้งตอนไม่มี ระบบตั้งความเข้มแสงและค่า threshold ที่เหมาะสมให้ทันที ใช้ได้ตั้งแต่ชิ้นงานใสถึงสีดำ"),
  hl("IO-Link and predictive maintenance", "IO-Link และบำรุงรักษาเชิงคาดการณ์",
    "IO-Link models allow batch parameter setup and monitoring. Dirt detection warns before false detection, and Find Me shows which fiber unit is on which amplifier.",
    "รุ่น IO-Link ตั้งค่าพารามิเตอร์ได้ทีละหลายตัวและเฝ้าดูสถานะได้ แจ้งเตือนเมื่อสกปรกก่อนตรวจจับผิดพลาด และฟังก์ชัน Find Me บอกว่าไฟเบอร์ต่ออยู่กับแอมป์ตัวไหน"),
];
const specGroups = [
  { title_en: "Performance", title_th: "สมรรถนะ", rows: [
    r("Red 4-element LED (625 nm), infrared models available", "Light source", "แหล่งกำเนิดแสง"),
    r("30 µs / 250 µs / 1 ms / 16 ms", "Response time (SHS / HS / Stnd / GIGA)", "เวลาตอบสนอง (SHS / HS / Stnd / GIGA)"),
    r("2-point, full auto, position, max. sensitivity, power, percentage tuning or manual", "Sensitivity adjustment", "การปรับความไว"),
    r("Up to 10 units", "Mutual interference prevention", "ป้องกันการรบกวนกันเอง"),
    r("Dual 7-segment (white main, green sub), reversible", "Display", "จอแสดงผล"),
  ]},
  { title_en: "Electrical", title_th: "ไฟฟ้า", rows: [
    r("10 to 30 VDC", "Power supply voltage", "แรงดันไฟเลี้ยง"),
    r("840 mW max. (Eco ON: 650 mW), standard models at 24 VDC", "Power consumption", "กำลังไฟที่ใช้"),
    r("NPN or PNP open collector, 1 or 2 outputs", "Control output", "เอาต์พุตควบคุม"),
    r("1 external input on advanced models", "External input", "อินพุตภายนอก"),
    r("Analog output models (E3NX-FA□AN)", "Analog", "อนาล็อก"),
  ]},
  { title_en: "Connection", title_th: "การต่อสาย", rows: [
    r("2 m cable, wire-saving connector, M8 connector", "Connecting method", "วิธีต่อสาย"),
    r("Up to 30", "Max. connectable units", "ต่อเรียงได้สูงสุด"),
    r("IO-Link (E3NX-FA51-IL3, FA54-IL3)", "Communication", "การสื่อสาร"),
  ]},
];
const apps = [
  ["Small and fast-moving workpieces", "ชิ้นงานขนาดเล็กและเคลื่อนที่เร็ว"],
  ["Transparent to black workpieces", "ชิ้นงานใสถึงสีดำ"],
  ["Machines with many sensors in a row", "เครื่องจักรที่ใช้เซนเซอร์หลายตัวเรียงกัน"],
  ["Lines needing IO-Link monitoring", "ไลน์ที่ต้องการเฝ้าดูผ่าน IO-Link"],
];
const { rows } = await pool.query(
  `INSERT INTO series (brand_id, category_id, name, slug, tagline, tagline_th, description, description_th,
     key_specs, highlights, spec_groups, applications_en, applications_th, application_items,
     model_prefixes, sources, is_new, is_active, sort_order)
   VALUES (1, 38, 'E3NX', 'e3nx', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'E3NX', $11, false, true, 0)
   RETURNING id`,
  [
    "Smart fiber amplifier: highly stable detection and easy setup for any workpiece by any operator.",
    "แอมป์ไฟเบอร์อัจฉริยะ ตรวจจับเสถียรสูง ตั้งค่าง่าย ใช้ได้กับทุกชิ้นงาน ทุกคนตั้งได้",
    "E3NX-FA is Omron's smart fiber amplifier. GIGA RAY2S, Smart Noise Reduction and the N-Core IC give 1.5 times the sensing distance of E3X-HD and a 30 µs response. One-button Smart Tuning sets light intensity and threshold for anything from transparent to black workpieces, up to 30 amplifiers can be connected, and IO-Link models support batch setup and predictive maintenance.",
    "E3NX-FA คือแอมป์ไฟเบอร์อัจฉริยะของ Omron ใช้ GIGA RAY2S, Smart Noise Reduction และชิป N-Core ได้ระยะตรวจจับไกลกว่า E3X-HD 1.5 เท่า และตอบสนองเร็ว 30 µs ตั้งความเข้มแสงและ threshold ได้ด้วย Smart Tuning ปุ่มเดียว ใช้ได้ตั้งแต่ชิ้นงานใสถึงสีดำ ต่อแอมป์ได้สูงสุด 30 ตัว และรุ่น IO-Link รองรับการตั้งค่าทีละหลายตัวและการบำรุงรักษาเชิงคาดการณ์",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([{ label: "OMRON E3NX-FA datasheet (E426)", url: "https://files.omron.eu/downloads/latest/datasheet/en/e426_e3nx-fa_datasheet_en.pdf" }]),
  ]
);
console.log("inserted", rows[0].id, "linked", await autoLinkProducts());
await pool.end();
