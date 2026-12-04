import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const ex = await pool.query(`SELECT id FROM series WHERE slug='e3x' OR name ILIKE 'e3x%'`);
if (ex.rows.length) { console.log("exists", ex.rows); process.exit(1); }
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const keySpecs = [
  r("50 µs", "Fastest response time (E3X-HD, super-high-speed mode)", "เวลาตอบสนองเร็วสุด (E3X-HD โหมด Super-high-speed)"),
  r("16 units", "Amplifiers connected side by side", "ต่อแอมป์เรียงกันได้"),
  r("10 units", "Mutual interference prevention (E3X-HD)", "ป้องกันการรบกวนกันเอง (E3X-HD)"),
  r("12–24 VDC", "Power supply voltage", "แรงดันไฟเลี้ยง"),
];
const highlights = [
  hl("Smart Tuning in one press", "Smart Tuning กดปุ่มเดียว",
    "E3X-HD sets its own optimum settings with a single button, so anyone can configure it.",
    "E3X-HD ตั้งค่าที่เหมาะสมให้เองด้วยการกดปุ่มเดียว ใครก็ตั้งค่าได้"),
  hl("Compensates for dirt and LED aging", "ชดเชยฝุ่นและ LED เสื่อม",
    "E3X-HD detects dirt, vibration and LED deterioration and automatically adjusts the incident level and light intensity (APC / DPC).",
    "E3X-HD ตรวจพบฝุ่น การสั่น และ LED ที่เสื่อม แล้วปรับระดับแสงรับและความเข้มแสงให้อัตโนมัติ (APC / DPC)"),
  hl("Power for difficult workpieces", "แสงแรง ตรวจชิ้นงานยาก",
    "GIGA RAY II gives E3X-HD the power to detect low-reflective and large workpieces stably.",
    "GIGA RAY II ทำให้ E3X-HD มีกำลังแสงสูง ตรวจจับชิ้นงานที่สะท้อนแสงน้อยและชิ้นงานขนาดใหญ่ได้เสถียร"),
  hl("E3X-NA: simple and ready to use", "E3X-NA: ใช้ง่าย พร้อมใช้งาน",
    "E3X-NA works right after plug-in with an 8-turn adjuster and LED bar display. Green LED models detect marks, and IP66 water-resistant models are available.",
    "E3X-NA เสียบแล้วใช้งานได้ทันที ปรับด้วยปุ่มหมุน 8 รอบ และมีแถบไฟ LED แสดงระดับ มีรุ่น LED สีเขียวสำหรับตรวจจับมาร์ก และรุ่นกันน้ำ IP66"),
];
const specGroups = [
  { title_en: "E3X-HD (Smart Fiber Amplifier)", title_th: "E3X-HD (Smart Fiber Amplifier)", rows: [
    r("Red 4-element LED (625 nm)", "Light source", "แหล่งกำเนิดแสง"),
    r("50 µs / 250 µs / 1 ms / 16 ms", "Response time (SHS / HS / STND / GIGA)", "เวลาตอบสนอง (SHS / HS / STND / GIGA)"),
    r("Up to 10 units (optical sync)", "Mutual interference prevention", "ป้องกันการรบกวนกันเอง"),
    r("Power tuning, differential detection, DPC, timer, zero reset, Eco mode", "Functions", "ฟังก์ชัน"),
    r("720 mW max. (Eco ON: 530 mW)", "Power consumption", "กำลังไฟที่ใช้"),
    r("2 m cable, wire-saving connector, M8 connector", "Connection", "การต่อสาย"),
  ]},
  { title_en: "E3X-NA (simple amplifier)", title_th: "E3X-NA (แอมป์ใช้งานง่าย)", rows: [
    r("Red LED (680 nm), green LED (520 nm) for mark detection", "Light source", "แหล่งกำเนิดแสง"),
    r("200 µs (high-speed models faster)", "Response time", "เวลาตอบสนอง"),
    r("Up to 5 units (optical sync)", "Mutual interference prevention", "ป้องกันการรบกวนกันเอง"),
    r("8-turn adjuster with indicator", "Sensitivity adjustment", "การปรับความไว"),
    r("IP50 (IP66 water-resistant models)", "Degree of protection", "ระดับการป้องกัน"),
  ]},
  { title_en: "Common", title_th: "ทั่วไป", rows: [
    r("12 to 24 VDC ±10%", "Power supply voltage", "แรงดันไฟเลี้ยง"),
    r("NPN or PNP open collector", "Control output", "เอาต์พุตควบคุม"),
    r("Light-ON / Dark-ON", "Operation mode", "โหมดการทำงาน"),
    r("Up to 16 units with E3X-CN11 / CN12 connectors", "Gang mounting", "การต่อเรียงกัน"),
  ]},
];
const apps = [
  ["Small part detection with fiber units", "ตรวจจับชิ้นงานขนาดเล็กด้วยไฟเบอร์"],
  ["Low-reflective or large workpieces", "ชิ้นงานสะท้อนแสงน้อยหรือชิ้นงานใหญ่"],
  ["Mark detection (green LED)", "ตรวจจับมาร์ก (LED สีเขียว)"],
  ["Tight spaces in machines", "พื้นที่แคบในเครื่องจักร"],
];
const { rows } = await pool.query(
  `INSERT INTO series (brand_id, category_id, name, slug, tagline, tagline_th, description, description_th,
     key_specs, highlights, spec_groups, applications_en, applications_th, application_items,
     model_prefixes, sources, is_new, is_active, sort_order)
   VALUES (1, 38, 'E3X', 'e3x', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'E3X', $11, false, true, 0)
   RETURNING id`,
  [
    "Omron fiber amplifiers: Smart Tuning E3X-HD and the simple E3X-NA.",
    "แอมป์ไฟเบอร์ของ Omron: E3X-HD พร้อม Smart Tuning และ E3X-NA ใช้งานง่าย",
    "E3X is Omron's fiber amplifier series for use with fiber units. E3X-HD sets itself up with one-button Smart Tuning, compensates for dirt and LED aging, and switches response time from 50 µs to 16 ms. E3X-NA is a simple manual amplifier that works right after plug-in. Both run on 12–24 VDC with NPN or PNP output, and up to 16 amplifiers can be mounted side by side with wire-saving connectors.",
    "E3X คือแอมป์ไฟเบอร์ของ Omron ใช้คู่กับไฟเบอร์ยูนิต E3X-HD ตั้งค่าเองด้วย Smart Tuning กดปุ่มเดียว ชดเชยฝุ่นและ LED เสื่อม และเลือกเวลาตอบสนองได้ตั้งแต่ 50 µs ถึง 16 ms ส่วน E3X-NA เป็นแอมป์แบบปรับมือ เสียบแล้วใช้งานได้ทันที ทั้งสองรุ่นใช้ไฟ 12–24 VDC เอาต์พุต NPN หรือ PNP และต่อเรียงกันได้สูงสุด 16 ตัวด้วยคอนเนกเตอร์ประหยัดสาย",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([
      { label: "OMRON E3X-HD datasheet (CSM_E3X-HD_DS_E_7_5)", url: "https://www.fa.omron.co.jp/data_pdf/cat/e3x-hd_ds_e_7_5_csm1012032.pdf?id=3103" },
      { label: "E3X-HD specifications (PHA Automation)", url: "https://pneu-hyd.co.th/omron/omron-sensors/fiber-sensors/fiber-amplifier/omron-fiber-sensor-e3x-hd-series.html" },
      { label: "OMRON E3X-NA datasheet", url: "https://assets.rs-online.com/v1698933521/Datasheets/3e0699845da731d1ed3d11b88069a1cf.pdf" },
    ]),
  ]
);
console.log("inserted", rows[0].id, "linked", await autoLinkProducts());
await pool.end();
