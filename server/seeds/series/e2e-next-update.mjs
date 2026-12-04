import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const { rows: [s] } = await pool.query("SELECT * FROM series WHERE id=11 AND slug='e2e-next'");
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const keySpecs = [...s.key_specs, r("IP69K", "Also IP67 and IP67G (oil)", "รวมถึง IP67 และ IP67G (กันน้ำมัน)")];
const highlights = [...s.highlights,
  hl("2-year oil resistance", "ทนน้ำมัน 2 ปี",
    "About 30% of unexpected failures come from cutting oil. E2E NEXT uses PVC cables with enhanced oil resistance, verified for 2 years under IP67G and Omron's own evaluation.",
    "ราว 30% ของความเสียหายที่ไม่คาดคิดมาจากน้ำมันตัดกลึง E2E NEXT ใช้สาย PVC ที่ทนน้ำมันสูง ผ่านการทดสอบทนน้ำมัน 2 ปีตาม IP67G และมาตรฐานของ Omron"),
  hl("Stable over temperature", "ระยะคงที่แม้อุณหภูมิเปลี่ยน",
    "Thermal Distance Control (TDC) writes temperature correction into the PROX2 hybrid IC, keeping the sensing distance stable from -25 to 70°C.",
    "เทคโนโลยี Thermal Distance Control (TDC) บันทึกค่าชดเชยอุณหภูมิไว้ในชิป PROX2 ทำให้ระยะตรวจจับคงที่ตั้งแต่ -25 ถึง 70°C"),
  hl("IO-Link as standard", "IO-Link มาตรฐาน",
    "IO-Link comes standard on NO/PNP 3-wire models, with a 360° visible output indicator.",
    "รุ่น 3 สาย PNP แบบ NO มี IO-Link เป็นมาตรฐาน และมีไฟแสดงสถานะมองเห็นได้รอบ 360°"),
];
const specGroups = [...s.spec_groups.filter((g) => g.title_en !== "General"), { title_en: "General", title_th: "ทั่วไป", rows: [
  r("DC 2-wire, DC 3-wire (NPN / PNP)", "Output type", "ชนิดเอาต์พุต"),
  r("1×, 2×, 3× and 4× distance, shielded and unshielded", "Lineup", "รุ่นที่มี"),
  r("-25 to 70°C", "Operating temperature", "อุณหภูมิใช้งาน"),
  r("IP67, IP67G, IP69K (connector models: IP67, IP69K)", "Degree of protection", "ระดับการป้องกัน"),
  r("PVC or robot PVC cable, pigtail, M8 3/4-pin, M12 4-pin", "Connection", "การต่อสาย"),
  r("Short and long body, spatter-resistant coating available", "Housing", "ตัวเรือน"),
  r("UL, CSA, CE", "Certifications", "มาตรฐานรับรอง"),
]}];
const apps = [
  ["Metal plate position confirmation", "ตรวจตำแหน่งแผ่นโลหะ"],
  ["Spindle presence detection", "ตรวจการมีอยู่ของสปินเดิล"],
  ["Welding jigs and tight spaces", "จิ๊กงานเชื่อมและพื้นที่แคบ"],
  ["Machine tools with cutting oil", "เครื่องจักรกลที่ใช้น้ำมันตัดกลึง"],
];
const { rowCount } = await pool.query(
  `UPDATE series SET key_specs=$1, highlights=$2, spec_groups=$3, applications_en=$4, applications_th=$5,
     application_items=$6, sources=$7, tagline_th=COALESCE(tagline_th,$8), model_prefixes='E2E-', updated_at=now()
   WHERE id=11 AND slug='e2e-next'`,
  [JSON.stringify(keySpecs), JSON.stringify(highlights), JSON.stringify(specGroups),
   apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
   JSON.stringify(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
   JSON.stringify([{ label: "OMRON E2E NEXT Series brochure", url: "https://assets.omron.com/m/5bf7a9928d97ba69/original/E2E-NEXT-Series-Product-Brochure.pdf" },
                   { label: "OMRON E2E NEXT datasheet (D121)", url: "https://files.omron.eu/downloads/latest/datasheet/en/d121_e2e_next_datasheet_en.pdf" }]),
   "พร็อกซิมิตี้เซนเซอร์แบบเหนี่ยวนำ ระยะตรวจจับไกลขึ้น"]
);
console.log("updated", rowCount, "th", s.tagline_th, s.description_th ? "has desc_th" : "NO desc_th", "linked", await autoLinkProducts());
await pool.end();
