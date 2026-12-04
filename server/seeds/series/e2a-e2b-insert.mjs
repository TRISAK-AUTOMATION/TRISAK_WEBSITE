import pool from "../../src/config/db.js";
import { autoLinkProducts } from "../../src/utils/seriesAutoLink.js";
const ex = await pool.query(`SELECT id,name FROM series WHERE slug IN ('e2a','e2b')`);
if (ex.rows.length) { console.log("exists", ex.rows); process.exit(1); }
const j = JSON.stringify;
const r = (value, en, th) => ({ value, label_en: en, label_th: th ?? en });
const hl = (en, th, ben, bth) => ({ image: "", title_en: en, title_th: th, body_en: ben, body_th: bth });
const it = (a) => j(a.map(([en, th]) => ({ image: "", title_en: en, title_th: th })));
const src = [{ label: "OMRON Inductive Proximity Sensors brochure (Europe)", url: "https://docs.rs-online.com/b2cf/A700000014360144.pdf" }];
const sizes = (ks) => [r(ks[0], "M8"), r(ks[1], "M12"), r(ks[2], "M18"), r(ks[3], "M30")];
const series = [
  { name: "E2A", slug: "e2a",
    tagline: "Extended sensing range inductive sensor with IP67 / IP69K, for general use with high quality and long life.",
    tagline_th: "พร็อกซิมิตี้เซนเซอร์แบบเหนี่ยวนำ ระยะตรวจจับ 2 เท่า กันน้ำ IP67 / IP69K คุณภาพสูง อายุการใช้งานยาว",
    description: "E2A is Omron's \"PRO\" cylindrical inductive proximity sensor, in nickel-plated brass (M12–M30) or stainless steel (M8) housings. It offers double sensing distance, IP67 and IP69K on all standard models, -40 to 70°C operation, 200 mA load current, and a modular concept with the widest range of models for factory and outdoor use.",
    description_th: "E2A คือพร็อกซิมิตี้เซนเซอร์ทรงกระบอกรุ่น \"PRO\" ของ Omron ตัวเรือนทองเหลืองชุบนิกเกิล (M12–M30) หรือสแตนเลส (M8) ระยะตรวจจับ 2 เท่า กันน้ำ IP67 และ IP69K ทุกรุ่นมาตรฐาน ใช้งานได้ -40 ถึง 70°C รับโหลดได้ 200 mA และออกแบบเป็นโมดูล มีรุ่นให้เลือกมากที่สุด เหมาะทั้งในโรงงานและกลางแจ้ง",
    key_specs: [r("M8–M30", "Body sizes", "ขนาดตัวเซนเซอร์"), r("20 mm", "Max. sensing distance (M30, unshielded)", "ระยะตรวจจับสูงสุด (M30 แบบ Unshielded)"),
      r("IP67 / IP69K", "Degree of protection", "ระดับการป้องกัน"), r("-40 to 70°C", "Operating temperature", "อุณหภูมิใช้งาน")],
    highlights: [
      hl("Double sensing distance", "ระยะตรวจจับ 2 เท่า", "Extended sensing range from 2 mm (M8) up to 20 mm (M30 unshielded), with longer 30 mm and 35 mm models available.", "ระยะตรวจจับไกลขึ้น ตั้งแต่ 2 mm (M8) ถึง 20 mm (M30 Unshielded) และมีรุ่นระยะ 30 mm และ 35 mm ให้เลือก"),
      hl("Built for washdown and outdoors", "ทนการฉีดล้างและใช้งานกลางแจ้ง", "IP67 and IP69K on all standard models and a wide -40 to 70°C range, with high resistance to vibration, noise and temperature change.", "กันน้ำ IP67 และ IP69K ทุกรุ่นมาตรฐาน ใช้งานได้ -40 ถึง 70°C ทนการสั่น สัญญาณรบกวน และการเปลี่ยนแปลงอุณหภูมิได้ดี"),
      hl("Modular, wide lineup", "ออกแบบโมดูล รุ่นครบ", "NO and NC outputs, DC 3-wire, DC 2-wire / 4-wire versions, 200 mA load current, and customization for special needs.", "เอาต์พุต NO และ NC มีทั้งแบบ DC 3 สาย และ DC 2 สาย / 4 สาย รับโหลด 200 mA และปรับแต่งตามงานพิเศษได้"),
    ],
    spec_groups: [
      { title_en: "Sensing distance (shielded / unshielded)", title_th: "ระยะตรวจจับ (Shielded / Unshielded)", rows: sizes(["2 / 4 mm", "4 / 8 mm", "8 / 16 mm", "15 / 20 mm"]) },
      { title_en: "General", title_th: "ทั่วไป", rows: [
        r("12 to 24 VDC (10 to 32 VDC)", "Power supply voltage", "แรงดันไฟเลี้ยง"),
        r("PNP or NPN, NO or NC, 200 mA max.", "Output", "เอาต์พุต"),
        r("1,500 Hz (M8) to 250 Hz (M30)", "Response frequency", "ความถี่ตอบสนอง"),
        r("IP67, IP69K", "Degree of protection", "ระดับการป้องกัน"),
        r("Brass-nickel plated (M8: stainless steel), PBT sensing face", "Material", "วัสดุ"),
        r("2 m PVC cable, M8 or M12 connector", "Connection", "การต่อสาย"),
      ]},
    ],
    apps: [["Valve position control in dairies and breweries", "ตรวจตำแหน่งวาล์วในโรงงานนมและโรงเบียร์"], ["Beverage production lines", "ไลน์ผลิตเครื่องดื่ม"], ["Outdoor and harsh environments", "งานกลางแจ้งและสภาพแวดล้อมรุนแรง"], ["General factory automation", "ระบบอัตโนมัติในโรงงานทั่วไป"]] },
  { name: "E2B", slug: "e2b",
    tagline: "Value-for-money cylindrical proximity sensor for standard industrial conditions.",
    tagline_th: "พร็อกซิมิตี้เซนเซอร์ทรงกระบอก คุ้มค่า สำหรับงานอุตสาหกรรมทั่วไป",
    description: "E2B is Omron's \"LITE\" cylindrical inductive proximity sensor for standard factory applications. Its simple construction and hot-melt production process combine value for money with high reliability. Standard models cover M8, M12, M18 and M30 with IP67, an all-round visible LED and a laser-printed part number.",
    description_th: "E2B คือพร็อกซิมิตี้เซนเซอร์ทรงกระบอกรุ่น \"LITE\" ของ Omron สำหรับงานโรงงานทั่วไป โครงสร้างเรียบง่ายและผลิตด้วยกระบวนการ hot-melt จึงคุ้มค่าและเชื่อถือได้ มีขนาด M8, M12, M18 และ M30 กันน้ำ IP67 ไฟแสดงสถานะมองเห็นรอบตัว และพิมพ์รหัสรุ่นด้วยเลเซอร์",
    key_specs: [r("M8–M30", "Body sizes", "ขนาดตัวเซนเซอร์"), r("30 mm", "Max. sensing distance (M30)", "ระยะตรวจจับสูงสุด (M30)"),
      r("IP67", "Degree of protection", "ระดับการป้องกัน"), r("-25 to 70°C", "Operating temperature", "อุณหภูมิใช้งาน")],
    highlights: [
      hl("Value for money", "คุ้มค่า", "Simple construction and Omron's hot-melt production process give a low-cost sensor with high reliability.", "โครงสร้างเรียบง่ายและกระบวนการผลิต hot-melt ของ Omron ได้เซนเซอร์ราคาประหยัดที่เชื่อถือได้"),
      hl("Easy to check and identify", "ตรวจสอบและระบุรุ่นง่าย", "A ring LED is visible from every angle, and the part number is laser printed on the body.", "ไฟ LED แบบวงแหวนมองเห็นได้รอบทิศ และพิมพ์รหัสรุ่นบนตัวด้วยเลเซอร์"),
      hl("Single and double distance", "ระยะปกติและระยะ 2 เท่า", "Shielded and unshielded models in single and double sensing distance, PNP or NPN, NO or NC.", "มีทั้งแบบ Shielded และ Unshielded ระยะปกติและ 2 เท่า เอาต์พุต PNP หรือ NPN แบบ NO หรือ NC"),
    ],
    spec_groups: [
      { title_en: "Sensing distance (shielded, single distance)", title_th: "ระยะตรวจจับ (Shielded ระยะปกติ)", rows: sizes(["2 mm", "4 mm", "8 mm", "15 mm"]) },
      { title_en: "General", title_th: "ทั่วไป", rows: [
        r("12 to 24 VDC (10 to 32 VDC)", "Power supply voltage", "แรงดันไฟเลี้ยง"),
        r("PNP or NPN, NO or NC", "Output", "เอาต์พุต"),
        r("1,500 Hz (M8) to 250 Hz (M30)", "Response frequency", "ความถี่ตอบสนอง"),
        r("IEC 60947-5-2 (10 to 55 Hz)", "Vibration resistance", "ทนการสั่นสะเทือน"),
        r("IP67", "Degree of protection", "ระดับการป้องกัน"),
        r("Brass-nickel plated (M8: stainless steel), PBT sensing face", "Material", "วัสดุ"),
        r("2 m PVC cable, M8 or M12 connector", "Connection", "การต่อสาย"),
      ]},
    ],
    apps: [["Packaging machines", "เครื่องบรรจุภัณฑ์"], ["Bar feeders on lathes", "ชุดป้อนชิ้นงานของเครื่องกลึง"], ["Turnstiles and access control", "ประตูหมุนและระบบควบคุมการเข้าออก"], ["Standard factory automation", "ระบบอัตโนมัติในโรงงานทั่วไป"]] },
];
for (const s of series) {
  const { rows } = await pool.query(
    `INSERT INTO series (brand_id, category_id, name, slug, tagline, tagline_th, description, description_th,
       key_specs, highlights, spec_groups, applications_en, applications_th, application_items,
       model_prefixes, sources, is_new, is_active, sort_order)
     VALUES (1, 41, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, false, true, 0) RETURNING id`,
    [s.name, s.slug, s.tagline, s.tagline_th, s.description, s.description_th, j(s.key_specs), j(s.highlights), j(s.spec_groups),
     s.apps.map((a) => a[0]).join("\n"), s.apps.map((a) => a[1]).join("\n"), it(s.apps), s.name + "-", j(src)]);
  console.log(s.name, rows[0].id);
}
console.log("linked", await autoLinkProducts());
await pool.end();
