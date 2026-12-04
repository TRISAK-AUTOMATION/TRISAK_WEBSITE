import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const keySpecs = [
  r("1,500 mm", "Max. sensing distance (E3AS-F, TOF)", "ระยะตรวจจับสูงสุด (E3AS-F, TOF)"),
  r("3 models", "TOF laser / CMOS laser / LED", "TOF เลเซอร์ / CMOS เลเซอร์ / LED"),
  r("IP69K", "Also IP67, IP67G and Ecolab", "รวมถึง IP67, IP67G และ Ecolab"),
  r("SUS316L", "Stainless steel case", "ตัวเรือนสแตนเลส"),
];
const highlights = [
  hl("Long range without reflectors", "ระยะไกล ไม่ต้องใช้แผ่นสะท้อน",
    "E3AS-F measures time of flight, so it detects up to 1,500 mm without a reflector and is hardly affected by the target's color or material.",
    "E3AS-F วัดระยะแบบ Time of Flight ตรวจจับได้ไกลถึง 1,500 mm โดยไม่ต้องใช้แผ่นสะท้อน และแทบไม่ถูกรบกวนจากสีหรือวัสดุของชิ้นงาน"),
  hl("Glossy, curved and clear targets", "ชิ้นงานมันวาว ผิวโค้ง และวัตถุใส",
    "E3AS-HL uses a CMOS laser with line beam and FPGA processing to detect cans, PET bottles and uneven or glossy surfaces up to 500 mm without reflectors.",
    "E3AS-HL ใช้ CMOS เลเซอร์แบบลำแสงเส้นและประมวลผลด้วย FPGA ตรวจจับกระป๋อง ขวด PET และผิวไม่เรียบหรือมันวาวได้ถึง 500 mm โดยไม่ต้องใช้แผ่นสะท้อน"),
  hl("Thin and low-reflective targets", "ชิ้นงานบางและสะท้อนแสงน้อย",
    "E3AS-L has an emitter 6 times more powerful than conventional models. E3AS-L200 senses white and black paper at the same 200 mm.",
    "E3AS-L มีตัวส่งแสงแรงกว่ารุ่นทั่วไป 6 เท่า E3AS-L200 ตรวจจับกระดาษขาวและดำได้ที่ระยะ 200 mm เท่ากัน"),
  hl("Built for washdown, set in 3 seconds", "ทนการฉีดล้าง ตั้งค่าใน 3 วินาที",
    "Stainless steel SUS316L case with IP69K and an antifouling lens coating. One teach button sets the threshold, cutting setup time by 95% compared with adjusters.",
    "ตัวเรือนสแตนเลส SUS316L กันน้ำ IP69K และเลนส์เคลือบกันคราบ ตั้งค่าด้วยปุ่ม Teach ปุ่มเดียว ลดเวลาตั้งค่าได้ 95% เทียบกับแบบหมุนปรับ"),
];
const specGroups = [
  { title_en: "Models", title_th: "รุ่น", rows: [
    r("Up to 1,500 mm", "E3AS-F (TOF laser)", "E3AS-F (TOF เลเซอร์)"),
    r("Up to 500 mm (HL150 / HL500, line or spot beam)", "E3AS-HL (CMOS laser)", "E3AS-HL (CMOS เลเซอร์)"),
    r("Up to 200 mm (L80 / L200)", "E3AS-L (distance-settable LED)", "E3AS-L (LED ตั้งระยะได้)"),
  ]},
  { title_en: "E3AS-HL", title_th: "E3AS-HL", rows: [
    r("Red laser 660 nm, Class 1", "Light source", "แหล่งกำเนิดแสง"),
    r("1.5 ms / 10 ms / 50 ms selectable", "Response time", "เวลาตอบสนอง"),
    r("OLED, 150° viewing angle", "Display", "จอแสดงผล"),
    r("20,000 lx", "Ambient illumination", "ทนแสงรอบข้าง"),
    r("Up to 4 units", "Mutual interference prevention", "ป้องกันการรบกวนกันเอง"),
  ]},
  { title_en: "Common", title_th: "ทั่วไป", rows: [
    r("10 to 30 VDC", "Power supply voltage", "แรงดันไฟเลี้ยง"),
    r("NPN or PNP, 2 outputs", "Control output", "เอาต์พุตควบคุม"),
    r("IO-Link COM3 (PNP models)", "Communication", "การสื่อสาร"),
    r("Teach button, manual or IO-Link", "Threshold setting", "การตั้งค่า"),
    r("IP67, IP67G, IP69K, Ecolab", "Degree of protection", "ระดับการป้องกัน"),
    r("2 m cable, M8 connector, M12 Smartclick pigtail", "Connection", "การต่อสาย"),
  ]},
];
const apps = [
  ["Primary and secondary food packaging", "บรรจุภัณฑ์อาหารชั้นแรกและชั้นที่สอง"],
  ["Cans and PET bottles on multi-lane conveyors", "กระป๋องและขวด PET บนสายพานหลายเลน"],
  ["Converging and diverging lines", "ไลน์ที่รวมและแยกทาง"],
  ["Thin, black or low-reflective parts", "ชิ้นงานบาง สีดำ หรือสะท้อนแสงน้อย"],
];
const { rowCount } = await pool.query(
  `UPDATE series SET tagline=$1, tagline_th=$2, description=$3, description_th=$4, key_specs=$5, highlights=$6,
     spec_groups=$7, applications_en=$8, applications_th=$9, application_items=$10, sources=$11,
     model_prefixes='E3AS', updated_at=now()
   WHERE id=15 AND slug='e3as'`,
  [
    "Distance-settable photoelectric sensors: three models to cover all targets and sensing distances.",
    "เซนเซอร์โฟโตอิเล็กทริกแบบตั้งระยะได้ 3 รุ่น ครอบคลุมทุกชิ้นงานและทุกระยะตรวจจับ",
    "E3AS is Omron's distance-settable photoelectric sensor series in a stainless steel housing. E3AS-F uses a TOF laser to reach 1,500 mm without reflectors, E3AS-HL uses a CMOS laser for glossy, curved and transparent targets up to 500 mm, and E3AS-L handles thin and low-reflective parts up to 200 mm. All are set with one teach button and built for washdown with IP69K.",
    "E3AS คือเซนเซอร์โฟโตอิเล็กทริกแบบตั้งระยะได้ของ Omron ตัวเรือนสแตนเลส E3AS-F ใช้ TOF เลเซอร์ ตรวจจับได้ไกล 1,500 mm โดยไม่ต้องใช้แผ่นสะท้อน E3AS-HL ใช้ CMOS เลเซอร์ ตรวจจับชิ้นงานมันวาว ผิวโค้ง และวัตถุใสได้ถึง 500 mm และ E3AS-L สำหรับชิ้นงานบางและสะท้อนแสงน้อยได้ถึง 200 mm ทุกรุ่นตั้งค่าด้วยปุ่ม Teach ปุ่มเดียว และทนการฉีดล้างระดับ IP69K",
    j(keySpecs), j(highlights), j(specGroups),
    apps.map((a) => a[0]).join("\n"), apps.map((a) => a[1]).join("\n"),
    j(apps.map(([en, th]) => ({ image: "", title_en: en, title_th: th }))),
    j([
      { label: "OMRON E3AS Series brochure (E595)", url: "https://assets.omron.com/m/2a32f140285c9ab5/original/E3AS-Reflective-Sensors-Food-Commodities-Brochure.pdf" },
      { label: "OMRON E3AS-HL datasheet", url: "https://assets.omron.com/m/382aa2d93484cece/original/E3AS-HL-Sensor-Datasheet.pdf" },
    ]),
  ]
);
console.log("updated", rowCount, "linked", await autoLinkProducts());
await pool.end();
