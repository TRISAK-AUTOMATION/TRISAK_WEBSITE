import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const j = JSON.stringify;
const keySpecs = [
  { value: "20 m", label_en: "Max. sensing distance (through-beam)", label_th: "ระยะตรวจจับสูงสุด (แบบ Through-beam)" },
  { value: "0.5 ms", label_en: "Response time", label_th: "เวลาตอบสนอง" },
  { value: "IP67 / IP69K", label_en: "Degree of protection", label_th: "ระดับการป้องกัน" },
  { value: "M18", label_en: "Cylindrical ABS plastic housing", label_th: "ตัวเรือนทรงกระบอกพลาสติก ABS" },
];
const highlights = [
  { image: "", title_en: "Washdown-ready housing", title_th: "ทนการฉีดล้างแรงดันสูง",
    body_en: "Rugged IP67 / IP69K housing withstands high-pressure, high-temperature washdown.",
    body_th: "ตัวเรือนแข็งแรง IP67 / IP69K ทนการฉีดล้างด้วยน้ำแรงดันสูงและอุณหภูมิสูง" },
  { image: "", title_en: "Bright red LED", title_th: "แสง LED สีแดงกำลังสูง",
    body_en: "High-power visible red LED makes alignment easy and keeps outputs dependable in dusty places.",
    body_th: "LED สีแดงกำลังสูงมองเห็นได้ ตั้งแนวง่าย และให้เอาต์พุตที่เชื่อถือได้แม้ในที่ฝุ่นเยอะ" },
  { image: "", title_en: "Stable against noise and ambient light", title_th: "ทนสัญญาณรบกวนและแสงภายนอก",
    body_en: "High EMC protection and ambient light immunity keep detection stable. Retro-reflective models are polarized so mirrored surfaces do not cause false reads.",
    body_th: "ป้องกัน EMC สูงและทนแสงรอบข้าง ตรวจจับได้เสถียร รุ่น Retro-reflective มีโพลาไรซ์ ไม่อ่านผิดเมื่อเจอผิวมันวาว" },
  { image: "", title_en: "Short body, easy setup", title_th: "ตัวสั้น ติดตั้งง่าย",
    body_en: "The short M18 body fits tight spaces, with a flush-mounting option, bright indicators and a large adjuster for a standard screwdriver.",
    body_th: "ตัว M18 แบบสั้น ใส่ในพื้นที่แคบได้ มีตัวเลือกติดตั้งแบบ flush ไฟแสดงสถานะสว่าง และปุ่มปรับขนาดใหญ่ใช้ไขควงทั่วไปได้" },
];
const specGroups = [
  { title_en: "Sensing methods", title_th: "วิธีการตรวจจับ", rows: [
    { value: "20 m", label_en: "Through-beam", label_th: "Through-beam" },
    { value: "0.1 to 4 m (with E39-R1S)", label_en: "Retro-reflective", label_th: "Retro-reflective" },
    { value: "0 to 500 mm (with E39-R1S)", label_en: "Coaxial retro-reflective", label_th: "Coaxial retro-reflective" },
    { value: "100 mm / 300 mm / 1 m", label_en: "Diffuse-reflective", label_th: "Diffuse-reflective" },
    { value: "100 mm / 200 mm", label_en: "BGS (background suppression)", label_th: "BGS (ตัดพื้นหลัง)" },
    { value: "10 to 50 mm", label_en: "Limited distance reflective", label_th: "Limited distance reflective" },
    { value: "100 to 500 mm / 0.1 to 2 m (with E39-RP1)", label_en: "Transparent object detection", label_th: "ตรวจจับวัตถุใส" },
  ]},
  { title_en: "Electrical", title_th: "ไฟฟ้า", rows: [
    { value: "10 to 30 VDC", label_en: "Power supply voltage", label_th: "แรงดันไฟเลี้ยง" },
    { value: "NPN or PNP open collector, 100 mA max.", label_en: "Control output", label_th: "เอาต์พุตควบคุม" },
    { value: "Light-ON / Dark-ON selectable by wiring", label_en: "Operation mode", label_th: "โหมดการทำงาน" },
    { value: "0.5 ms", label_en: "Response time", label_th: "เวลาตอบสนอง" },
    { value: "Reverse polarity, output short-circuit", label_en: "Protection circuits", label_th: "วงจรป้องกัน" },
  ]},
  { title_en: "Construction", title_th: "โครงสร้าง", rows: [
    { value: "Red LED (624 nm)", label_en: "Light source", label_th: "แหล่งกำเนิดแสง" },
    { value: "M18, ABS plastic, PMMA lens", label_en: "Housing", label_th: "ตัวเรือน" },
    { value: "2 m pre-wired cable or M12 4-pin connector", label_en: "Connection", label_th: "การต่อสาย" },
    { value: "IP67, IP69K", label_en: "Degree of protection", label_th: "ระดับการป้องกัน" },
    { value: "-25 to 55°C", label_en: "Operating temperature", label_th: "อุณหภูมิใช้งาน" },
    { value: "Operation (orange), stability (green)", label_en: "Indicators", label_th: "ไฟแสดงสถานะ" },
  ]},
];
const apps = [
  ["Food and beverage lines with washdown", "ไลน์อาหารและเครื่องดื่มที่มีการฉีดล้าง"],
  ["Packaging machines", "เครื่องบรรจุภัณฑ์"],
  ["Conveyors and material handling", "สายพานลำเลียงและขนถ่ายวัสดุ"],
  ["Transparent bottles and film detection", "ตรวจจับขวดใสและฟิล์ม"],
];
const pdf = "https://assets.rs-online.com/v1699294801/Datasheets/38190c7e9bff4d88ff148cff4674be36.pdf";
const { rowCount } = await pool.query(
  `UPDATE series SET tagline=$1, tagline_th=$2, description=$3, description_th=$4, key_specs=$5, highlights=$6,
     spec_groups=$7, applications_en=$8, applications_th=$9, application_items=$10, sources=$11,
     model_prefixes='E3FA', updated_at=now()
   WHERE id=18 AND slug='e3fa'`,
  [
    "M18 plastic photoelectric sensor, IP69K washdown-proof, with every sensing method in one series.",
    "เซนเซอร์โฟโตอิเล็กทริก M18 ตัวพลาสติก ทนการฉีดล้าง IP69K ครบทุกวิธีตรวจจับในซีรีส์เดียว",
    "E3FA is Omron's M18 cylindrical photoelectric sensor in an ABS plastic housing. A short body, high-power red LED and IP67 / IP69K protection make it a dependable general-purpose sensor. Through-beam (20 m), retro-reflective, diffuse, background suppression, limited distance and transparent object models are available, with NPN or PNP output and a 2 m cable or M12 connector.",
    "E3FA คือเซนเซอร์โฟโตอิเล็กทริกทรงกระบอก M18 ของ Omron ตัวเรือนพลาสติก ABS ตัวสั้น ใช้ LED สีแดงกำลังสูง และป้องกันระดับ IP67 / IP69K เหมาะกับงานทั่วไปที่ต้องการความทนทาน มีให้เลือกทั้งแบบ Through-beam (20 m), Retro-reflective, Diffuse, ตัดพื้นหลัง (BGS), Limited distance และตรวจจับวัตถุใส เอาต์พุต NPN หรือ PNP แบบสาย 2 m หรือคอนเนกเตอร์ M12",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([{ label: "OMRON E3FA/E3RA/E3FB/E3RB datasheet (Cat. No. E424-E1-02)", url: pdf }]),
  ]
);
console.log("updated", rowCount, "linked", await autoLinkProducts());
await pool.end();
