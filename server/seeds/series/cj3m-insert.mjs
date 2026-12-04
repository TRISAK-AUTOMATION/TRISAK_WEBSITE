import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const ex = await pool.query(`SELECT id,name FROM series WHERE slug ILIKE '%cj3m%' OR name ILIKE '%cj3m%'`);
if (ex.rows.length) { console.log("exists", ex.rows); process.exit(1); }
const j = JSON.stringify;
const keySpecs = [
  { value: "5,120", label_en: "Max. I/O points", label_th: "จำนวน I/O สูงสุด" },
  { value: "80 units", label_en: "Max. I/O units (7 expansion racks)", label_th: "จำนวนยูนิตสูงสุด (แร็คขยาย 7 ชุด)" },
  { value: "100K steps", label_en: "Max. program capacity (CJ3M-CPU35 / CPU15)", label_th: "ความจุโปรแกรมสูงสุด (CJ3M-CPU35 / CPU15)" },
  { value: "0.04 µs", label_en: "LD instruction execution time", label_th: "เวลาประมวลผลคำสั่ง LD" },
];
const highlights = [
  { image: "", title_en: "Upgrade by replacing only the CPU", title_th: "อัปเกรดแค่เปลี่ยน CPU",
    body_en: "Keeps compatibility with existing CJ2M programs, memory maps and I/O Units, so a system is upgraded by replacing the CPU Unit alone.",
    body_th: "ใช้โปรแกรม แผนผังหน่วยความจำ และ I/O Unit ของ CJ2M เดิมได้ อัปเกรดระบบได้ด้วยการเปลี่ยนแค่ CPU Unit" },
  { image: "", title_en: "Built-in security", title_th: "ความปลอดภัยในตัว",
    body_en: "Encrypted communications, user authentication by role, IP packet filtering and port open/close control protect the PLC and its data.",
    body_th: "สื่อสารแบบเข้ารหัส ยืนยันตัวตนผู้ใช้ตามสิทธิ์ กรอง IP packet และเปิด/ปิดพอร์ต ช่วยป้องกัน PLC และข้อมูล" },
  { image: "", title_en: "Ready for larger systems", title_th: "รองรับระบบขนาดใหญ่",
    body_en: "Twice the I/O of CJ2M (5,120 points, 7 expansion racks), up to 100K steps of program and 12,000 pps of communications bandwidth, with Modbus/TCP and socket communications.",
    body_th: "I/O มากกว่า CJ2M สองเท่า (5,120 จุด แร็คขยาย 7 ชุด) โปรแกรมสูงสุด 100K สเต็ป แบนด์วิดท์สื่อสาร 12,000 pps รองรับ Modbus/TCP และ socket" },
  { image: "", title_en: "Battery-free, standard interfaces", title_th: "ไม่ต้องใช้แบตเตอรี่ พอร์ตมาตรฐาน",
    body_en: "No backup battery to manage (a battery is needed only for the clock during long power cuts). USB Type-C and SD card replace USB Type-B and CF card.",
    body_th: "ไม่ต้องดูแลแบตเตอรี่สำรอง (ใช้แบตเตอรี่เฉพาะนาฬิกาเมื่อไฟดับนาน) ใช้ USB Type-C และ SD card แทน USB Type-B และ CF card" },
];
const specGroups = [
  { title_en: "Capacity", title_th: "ความจุ", rows: [
    { value: "5,120 points", label_en: "Max. I/O points", label_th: "I/O สูงสุด" },
    { value: "80 Basic / 80 Special I/O Units, up to 7 expansion racks", label_en: "Max. I/O units", label_th: "ยูนิตสูงสุด" },
    { value: "5K / 10K / 20K / 50K / 100K steps", label_en: "Program capacity", label_th: "ความจุโปรแกรม" },
    { value: "64K or 352K words (DM 32K, EM 32K words × 1 to 10 banks)", label_en: "Data memory", label_th: "หน่วยความจำข้อมูล" },
    { value: "0.04 µs", label_en: "LD instruction execution time", label_th: "เวลาประมวลผลคำสั่ง LD" },
  ]},
  { title_en: "Units", title_th: "ยูนิต", rows: [
    { value: "Up to 15 (CPU3□) / 16 (CPU1□)", label_en: "CPU Bus Units", label_th: "CPU Bus Unit" },
    { value: "Positioning up to 4 axes", label_en: "Pulse I/O", label_th: "Pulse I/O" },
  ]},
  { title_en: "Communication", title_th: "การสื่อสาร", rows: [
    { value: "EtherNet/IP, 1 port (CJ3M-CPU3□)", label_en: "Built-in port", label_th: "พอร์ตในตัว" },
    { value: "Modbus/TCP, socket communications", label_en: "Ethernet functions", label_th: "ฟังก์ชัน Ethernet" },
    { value: "12,000 pps", label_en: "Communications bandwidth", label_th: "แบนด์วิดท์สื่อสาร" },
    { value: "USB 2.0 Type-C, SD card", label_en: "Interfaces", label_th: "อินเทอร์เฟซ" },
  ]},
  { title_en: "Programming", title_th: "การเขียนโปรแกรม", rows: [
    { value: "CX-Programmer (CX-One)", label_en: "Software", label_th: "ซอฟต์แวร์" },
    { value: "Ladder, ST, SFC", label_en: "Languages", label_th: "ภาษา" },
  ]},
];
const apps = [
  ["General machines", "เครื่องจักรทั่วไป"],
  ["Large-scale lines and line expansion", "ไลน์ผลิตขนาดใหญ่และการขยายไลน์"],
  ["CJ2M / CS1 replacement", "เปลี่ยนทดแทน CJ2M / CS1"],
  ["Simple positioning (up to 4 axes)", "งานกำหนดตำแหน่งแบบง่าย (สูงสุด 4 แกน)"],
];
const { rows } = await pool.query(
  `INSERT INTO series (brand_id, category_id, name, slug, tagline, tagline_th, description, description_th,
     key_specs, highlights, spec_groups, applications_en, applications_th, application_items,
     catalog_url, model_prefixes, sources, is_new, is_active, sort_order)
   VALUES (1, 60, 'CJ3M Series', 'cj3m-series', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'CJ3M-', $12, true, true, 1)
   RETURNING id`,
  [
    "Next-generation CJ PLC with built-in security, larger capacity and CPU-only upgrade from CJ2M.",
    "PLC ตระกูล CJ รุ่นใหม่ มีระบบความปลอดภัยในตัว ความจุมากขึ้น อัปเกรดจาก CJ2M ได้แค่เปลี่ยน CPU",
    "CJ3M is the latest CPU of the CJ Series. It runs existing CJ2M programs and I/O Units, doubles the system size to 5,120 I/O points over seven expansion racks, and adds encrypted communications and user authentication. Five models with built-in EtherNet/IP and five without cover program capacities from 5K to 100K steps.",
    "CJ3M คือ CPU รุ่นล่าสุดของ CJ Series ใช้โปรแกรมและ I/O Unit ของ CJ2M เดิมได้ ขยายระบบได้เป็นสองเท่าถึง 5,120 จุด บนแร็คขยาย 7 ชุด และเพิ่มการสื่อสารแบบเข้ารหัสกับการยืนยันตัวตนผู้ใช้ มีให้เลือก 5 รุ่นที่มี EtherNet/IP ในตัว และ 5 รุ่นที่ไม่มี ความจุโปรแกรมตั้งแต่ 5K ถึง 100K สเต็ป",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    "https://www.ia.omron.com/data_pdf/cat/cj3m_p179-e1_1_1.pdf?id=3984",
    j([{ label: "OMRON CJ3M brochure (Cat. No. P179-E1-01)", url: "https://www.ia.omron.com/data_pdf/cat/cj3m_p179-e1_1_1.pdf?id=3984" }]),
  ]
);
console.log("inserted id", rows[0].id, "linked products", await autoLinkProducts());
await pool.end();
