import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const keySpecs = [
  r("30 m", "Max. sensing distance (E3S-C through-beam)", "ระยะตรวจจับสูงสุด (E3S-C แบบ Through-beam)"),
  r("0.5 ms", "Response time (E3S-A)", "เวลาตอบสนอง (E3S-A)"),
  r("IP67 – IP69K", "Degree of protection", "ระดับการป้องกัน"),
  r("10–30 VDC", "Power supply voltage", "แรงดันไฟเลี้ยง"),
];
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const highlights = [
  hl("E3S-A: general purpose", "E3S-A: งานทั่วไป",
    "Built-in amplifier sensor in a PBT case: through-beam 7 m, polarized retro-reflective 0.1–2 m and diffuse 10 / 20 / 70 cm, 0.5 ms response, IP67. Models with timer and self-diagnostic output are available.",
    "เซนเซอร์มีแอมป์ในตัว ตัวเรือน PBT: Through-beam 7 m, Retro-reflective แบบโพลาไรซ์ 0.1–2 m และ Diffuse 10 / 20 / 70 cm ตอบสนอง 0.5 ms กันน้ำ IP67 มีรุ่นที่มีไทเมอร์และเอาต์พุตตรวจสอบตัวเอง"),
  hl("E3S-C: oil-resistant metal body", "E3S-C: ตัวโลหะ ทนน้ำมัน",
    "Metal housing meets IP67 / IP67G (oil tight) and NEMA 6P, with 1,000 m/s² shock resistance. Through-beam reaches 30 m, and NPN/PNP output is selectable on the sensor.",
    "ตัวเรือนโลหะ ผ่านมาตรฐาน IP67 / IP67G (กันน้ำมัน) และ NEMA 6P ทนแรงกระแทก 1,000 m/s² แบบ Through-beam ไกลถึง 30 m และเลือกเอาต์พุต NPN/PNP ได้ที่ตัวเซนเซอร์"),
  hl("E3S-CL: distance-settable", "E3S-CL: ตั้งระยะตรวจจับได้",
    "Set the distance and detect workpieces of any color: black/white error only 2% max. (E3S-CL1), up to 500 mm (E3S-CL2), unaffected by the background.",
    "ตั้งระยะแล้วตรวจจับชิ้นงานได้ทุกสี ความต่างดำ/ขาวไม่เกิน 2% (E3S-CL1) ระยะสูงสุด 500 mm (E3S-CL2) ไม่ถูกรบกวนจากพื้นหลัง"),
  hl("E3S-DB / E3S-R: transparent objects", "E3S-DB / E3S-R: ตรวจจับวัตถุใส",
    "Retro-reflective sensors for PET bottles, glass bottles and clear trays. E3S-DB adds SmartTeach setup, up to 4.5 m sensing and IP69K for food and beverage lines.",
    "เซนเซอร์ Retro-reflective สำหรับขวด PET ขวดแก้ว และถาดใส E3S-DB ตั้งค่าด้วย SmartTeach ระยะสูงสุด 4.5 m และกันน้ำ IP69K เหมาะกับไลน์อาหารและเครื่องดื่ม"),
];
const specGroups = [
  { title_en: "E3S-A (general purpose)", title_th: "E3S-A (งานทั่วไป)", rows: [
    r("Through-beam 7 m, retro-reflective 0.1–2 m, diffuse 10 / 20 / 70 cm", "Sensing distance", "ระยะตรวจจับ"),
    r("0.5 ms max.", "Response time", "เวลาตอบสนอง"),
    r("NPN or PNP open collector, 100 mA max.", "Control output", "เอาต์พุตควบคุม"),
    r("IP67, NEMA 4X", "Degree of protection", "ระดับการป้องกัน"),
    r("PBT, horizontal or vertical", "Case", "ตัวเรือน"),
  ]},
  { title_en: "E3S-C (oil-resistant metal)", title_th: "E3S-C (ตัวโลหะ ทนน้ำมัน)", rows: [
    r("Through-beam 30 m, retro-reflective 3 m, diffuse 700 mm / 2 m", "Sensing distance", "ระยะตรวจจับ"),
    r("1 ms max. (diffuse 2 m: 2 ms)", "Response time", "เวลาตอบสนอง"),
    r("NPN/PNP selectable, 100 mA max.", "Control output", "เอาต์พุตควบคุม"),
    r("IP67 / IP67G, NEMA 6P", "Degree of protection", "ระดับการป้องกัน"),
    r("1,000 m/s²", "Shock resistance", "ทนแรงกระแทก"),
  ]},
  { title_en: "E3S-CL (distance-settable)", title_th: "E3S-CL (ตั้งระยะได้)", rows: [
    r("5–200 mm (CL1), 5–500 mm (CL2)", "Sensing distance", "ระยะตรวจจับ"),
    r("1 ms (CL1), 2 ms (CL2)", "Response time", "เวลาตอบสนอง"),
    r("IP67", "Degree of protection", "ระดับการป้องกัน"),
  ]},
  { title_en: "E3S-DB (transparent objects)", title_th: "E3S-DB (วัตถุใส)", rows: [
    r("0–4.5 m (E39-R8), narrow beam 0–700 mm (E39-R21)", "Sensing distance", "ระยะตรวจจับ"),
    r("SmartTeach", "Setting", "การตั้งค่า"),
    r("IP67, IP69K", "Degree of protection", "ระดับการป้องกัน"),
    r("2 m cable, M12 connector or M12 pigtail", "Connection", "การต่อสาย"),
  ]},
  { title_en: "Common", title_th: "ทั่วไป", rows: [
    r("10 to 30 VDC", "Power supply voltage", "แรงดันไฟเลี้ยง"),
    r("Light-ON / Dark-ON selectable", "Operation mode", "โหมดการทำงาน"),
  ]},
];
const apps = [
  ["Conveyors and general machines", "สายพานลำเลียงและเครื่องจักรทั่วไป"],
  ["Automotive lines with oil mist", "ไลน์ผลิตยานยนต์ที่มีละอองน้ำมัน"],
  ["PET and glass bottle detection", "ตรวจจับขวด PET และขวดแก้ว"],
  ["Detecting workpieces of any color", "ตรวจจับชิ้นงานทุกสี"],
];
const { rowCount } = await pool.query(
  `UPDATE series SET tagline=$1, tagline_th=$2, description=$3, description_th=$4, key_specs=$5, highlights=$6,
     spec_groups=$7, applications_en=$8, applications_th=$9, application_items=$10, sources=$11,
     model_prefixes='E3S', updated_at=now()
   WHERE id=19 AND slug='e3s'`,
  [
    "Omron's square photoelectric sensors with built-in amplifier, from general purpose to oil-resistant and transparent-object models.",
    "เซนเซอร์โฟโตอิเล็กทริกทรงสี่เหลี่ยม มีแอมป์ในตัว จาก Omron ตั้งแต่รุ่นงานทั่วไป รุ่นทนน้ำมัน ไปจนถึงรุ่นตรวจจับวัตถุใส",
    "E3S is a family of Omron photoelectric sensors with built-in amplifier. E3S-A covers general purpose detection in a PBT case. E3S-C has a metal body that resists oil and shock, E3S-CL detects any color at a set distance, and E3S-DB / E3S-R reliably detect transparent bottles and trays. All run on 10–30 VDC with NPN or PNP output.",
    "E3S คือกลุ่มเซนเซอร์โฟโตอิเล็กทริกแบบมีแอมป์ในตัวของ Omron: E3S-A สำหรับงานทั่วไป ตัวเรือน PBT, E3S-C ตัวโลหะทนน้ำมันและแรงกระแทก, E3S-CL ตั้งระยะแล้วตรวจจับได้ทุกสี และ E3S-DB / E3S-R ตรวจจับขวดและถาดใสได้แม่นยำ ทุกรุ่นใช้ไฟ 10–30 VDC เอาต์พุต NPN หรือ PNP",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([
      { label: "OMRON E3S-A datasheet (E220)", url: "https://files.omron.eu/downloads/latest/datasheet/en/e220_e3s-a_built-in_amplifier_photoelectric_sensor_datasheet_en.pdf" },
      { label: "OMRON E3S-C datasheet", url: "https://static.chipdip.ru/lib/444/DOC012444468.pdf" },
      { label: "OMRON E3S-CL datasheet (CSM_E3S-CL_DS_E_4_2)", url: "https://assets.omron.com/m/1826280f080c66a1/original/E3S-CL_DataSheet_EN_201208-pdf.pdf" },
      { label: "OMRON E3S-DB datasheet (E440)", url: "https://assets.omron.com/m/3b74b5fe68e839c4/original/E3S_DB_Sensor_Bro_EN_201507_E74IE01-pdf.pdf" },
      { label: "OMRON E3S-R11 product page", url: "https://www.ia.omron.com/product/item/159" },
    ]),
  ]
);
console.log("updated", rowCount, "linked", await autoLinkProducts());
await pool.end();
