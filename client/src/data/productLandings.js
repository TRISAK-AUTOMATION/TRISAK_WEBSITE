/**
 * Sales page content (pages/products/ProductLanding.jsx):
 *   /products/series/control-components   OMRON relays, by category (TYPE_LANDINGS)
 *   /products/inverter   OMRON + YASKAWA inverters, one block per brand
 *   /products/servo      OMRON + YASKAWA servo, one block per brand
 *   /products/series/robotics   OMRON + YASKAWA robots, one block per brand (TYPE_LANDINGS)
 *
 * Text is { en, th }. Series lists are examples for the page, not a full
 * catalog; check availability with the brand before changing them.
 * shortcut: content lives in code, not the admin CMS; move it to the database
 * if staff need to edit these pages themselves.
 */

import { MORE_TYPE_LANDINGS } from "./typeLandings.js";

const MOTION_TABS = [
  { to: "/products/inverter", label: { en: "Inverter", th: "Inverter" } },
  { to: "/products/servo", label: { en: "Servo", th: "Servo" } },
];

const RELAY = {
  title: { en: "Control Components", th: "Control Components" },
  meta: { en: "OMRON · Relay & Control Components", th: "OMRON · Relay & Control Components" },
  tagline: { en: "Relays for every industrial control system", th: "รีเลย์สำหรับทุกระบบควบคุมในงานอุตสาหกรรม" },
  intro: {
    en: "From general control circuits and PLC interfaces to machine safety and AC/DC loads such as heaters. Pick by the job, and TRISAK helps you find the right model.",
    th: "ตั้งแต่วงจรควบคุมทั่วไป เชื่อมต่อ PLC ระบบ Safety ไปจนถึงคุมโหลด AC/DC และฮีตเตอร์ เลือกจากงานของคุณ แล้วให้ TRISAK ช่วยหารุ่นที่ใช่",
  },
  quoteTopic: "OMRON Relay",
  categoriesHead: {
    eyebrow: { en: "Product categories", th: "Product categories" },
    title: { en: "Pick a relay for the job", th: "เลือก Relay ให้ตรงกับงาน" },
    text: {
      en: "Machine control, control panels, PLC systems or heaters: there is a relay type for each.",
      th: "งานเครื่องจักร ตู้ไฟฟ้า PLC หรือฮีตเตอร์ มี Relay ให้เลือกตามการใช้งาน",
    },
  },
  categories: [
    {
      id: "general-purpose",
      tag: "General Purpose",
      title: { en: "Relays for control panels and machines", th: "รีเลย์สำหรับตู้ควบคุมและเครื่องจักร" },
      text: {
        en: "Switch circuits and drive electrical devices. Plug-in and slim types.",
        th: "เปิด–ปิดวงจร สั่งงานอุปกรณ์ไฟฟ้า มีทั้งแบบ Plug-in และ Slim",
      },
      series: ["MY", "LY", "G2R", "G2RV-ST", "MK-S"],
    },
    {
      id: "ssr",
      tag: "Solid State Relay",
      title: { en: "Heaters and frequently switched loads", th: "คุมฮีตเตอร์และโหลดที่สวิตช์บ่อย" },
      text: {
        en: "No contacts to wear out. AC/DC and single- or three-phase models.",
        th: "ไม่มีหน้าสัมผัสสึกหรอ มีรุ่น AC/DC และ 1 เฟส / 3 เฟส",
      },
      series: ["G3NA", "G3PA", "G3PE", "G3PJ", "G3PH", "G3PF", "G3NE", "G3NB"],
    },
    {
      id: "safety",
      tag: "Safety Relay",
      title: { en: "Machine safety", th: "ความปลอดภัยเครื่องจักร" },
      text: {
        en: "For emergency stop, safety door and interlock circuits.",
        th: "ใช้กับวงจร Emergency Stop, Safety Door และ Interlock",
      },
      series: ["G7SA", "G7S", "G9SA"],
    },
    {
      id: "terminal",
      tag: "Terminal / I/O Relay",
      title: { en: "Connect the PLC to field devices", th: "เชื่อม PLC กับอุปกรณ์ภาคสนาม" },
      text: {
        en: "Less wiring and less panel space, for many I/O points.",
        th: "ลดการเดินสาย ประหยัดพื้นที่ในตู้ เหมาะกับงาน I/O หลายจุด",
      },
      series: ["G6D", "G6B", "G7T", "G3S4"],
    },
    {
      id: "power",
      tag: "Power Relay",
      title: { en: "High-power loads", th: "โหลดกำลังสูง" },
      text: {
        en: "Heaters, compressors and other rated power loads.",
        th: "Heater, Compressor และโหลดไฟฟ้ากำลังตามพิกัด",
      },
      series: ["G7J", "G7L", "G7Z", "MM"],
    },
    {
      id: "pcb",
      tag: "PCB Relay",
      title: { en: "Mounted on circuit boards", th: "ติดตั้งบนแผงวงจร" },
      text: {
        en: "For equipment makers and control boards, signal and power switching.",
        th: "สำหรับผู้ผลิตอุปกรณ์และบอร์ดควบคุม งาน Signal และ Power",
      },
      series: ["G5NB", "G2RL", "G5Q"],
    },
  ],
  apps: [
    { title: "Control Panel", text: { en: "Machine control cabinets", th: "ตู้ควบคุมเครื่องจักร" } },
    { title: "Heater Control", text: { en: "Heaters and temperature", th: "คุมฮีตเตอร์และอุณหภูมิ" } },
    { title: "PLC Interface", text: { en: "PLC to field devices", th: "เชื่อม PLC กับภาคสนาม" } },
    { title: "Machine Safety", text: { en: "Machine protection", th: "ระบบป้องกันเครื่องจักร" } },
    { title: "Power Control", text: { en: "Rated power loads", th: "คุมโหลดตามพิกัด" } },
    { title: "PCB Assembly", text: { en: "Control circuit boards", th: "แผงวงจรควบคุม" } },
  ],
  pick: {
    title: { en: "Which model for this job", th: "งานแบบนี้ ใช้รุ่นไหน" },
    text: {
      en: "No need to know the series. Find your job, then ask for a price.",
      th: "ไม่รู้ Series ก็ได้ ดูจากงานที่ต้องการ แล้วกดสอบถามราคา",
    },
    rows: [
      [{ en: "General switching in a control panel", th: "สั่งงานในตู้ควบคุมทั่วไป" }, "MY / LY"],
      [{ en: "Slim relay for PLC outputs", th: "Relay บางสำหรับ PLC output" }, "G2RV-ST"],
      [{ en: "Single-phase heater", th: "คุมฮีตเตอร์ 1 เฟส" }, "G3PA / G3PE"],
      [{ en: "Three-phase heater", th: "คุมฮีตเตอร์ 3 เฟส" }, "G3PE / G3PH"],
      [{ en: "E-stop or safety door circuit", th: "วงจร E-Stop / ประตู safety" }, "G7SA / G9SA"],
      [{ en: "Many I/O points from a PLC", th: "I/O หลายจุดจาก PLC" }, "G7T / G6D"],
      [{ en: "High-current loads", th: "โหลดกระแสสูง" }, "G7J / G7L"],
    ],
    why: [
      { title: { en: "Many formats", th: "หลายรูปแบบ" }, text: "Plug-in, Slim, Terminal, PCB" },
      { title: { en: "Every job covered", th: "ครบทุกงาน" }, text: "Control, Interface, Safety, Power" },
      { title: { en: "Works with PLCs", th: "เข้ากับ PLC" }, text: { en: "Fits straight into automation systems", th: "ใช้ร่วมระบบ Automation ได้ทันที" } },
      { title: { en: "Help choosing", th: "ทีมช่วยเลือก" }, text: { en: "Send the old model or a photo, we find a match", th: "ส่งรุ่นเดิมหรือรูป เราหารุ่นแทนให้" } },
    ],
  },
  cta: {
    title: { en: "Which relay do you need? Let TRISAK help", th: "ต้องการ Relay รุ่นไหน? ให้ TRISAK ช่วยแนะนำ" },
    text: {
      en: "Send the current part number, a photo of the relay, or what it controls. Our team checks it and sends a quote.",
      th: "ส่งรหัสรุ่นเดิม รูป Relay ที่ใช้อยู่ หรือบอกว่าใช้คุมอะไร ทีมงานตรวจสอบและเสนอราคาให้",
    },
    button: { en: "Ask for a quote", th: "สอบถามสินค้า / ขอใบเสนอราคา" },
  },
};

const INVERTER = {
  title: { en: "Inverter", th: "Inverter" },
  meta: { en: "Industrial Inverter · AC Drive", th: "Industrial Inverter · AC Drive" },
  tagline: {
    en: "Motor speed and torque control for machines, pumps, fans and conveyors",
    th: "คุมความเร็วและแรงบิดมอเตอร์ สำหรับเครื่องจักร ปั๊ม พัดลม และสายพาน",
  },
  intro: {
    en: "Two brands: OMRON and YASKAWA. Choose the brand you already use, or send the motor nameplate and our team will find the model.",
    th: "มีให้เลือก 2 แบรนด์ คือ OMRON และ YASKAWA เลือกตามแบรนด์ที่ใช้อยู่ หรือส่งรูป nameplate มอเตอร์ให้ทีมงานช่วยหารุ่น",
  },
  tabs: MOTION_TABS,
  quoteTopic: "Inverter",
  brandsHead: {
    eyebrow: { en: "Brands & series", th: "Brands & series" },
    title: { en: "Choose an inverter by brand", th: "เลือก Inverter ตามแบรนด์" },
    text: {
      en: "Each brand has its own team. Ask from a brand's block and the request goes straight to that team.",
      th: "แต่ละแบรนด์มีทีมดูแลของตัวเอง กดสอบถามจากบล็อกไหน คำขอจะไปถึงทีมนั้นโดยตรง",
    },
  },
  brands: [
    {
      id: "omron",
      name: "OMRON",
      team: "TRISAK Automation",
      points: [
        { en: "Compact, easy to fit in a panel", th: "ขนาดกะทัดรัด ติดตั้งง่ายในตู้" },
        { en: "Pairs directly with OMRON PLCs", th: "ใช้คู่กับ PLC OMRON ได้ทันที" },
        { en: "Sized by motor power and load", th: "เลือกตามกำลังมอเตอร์และโหลด" },
      ],
      groups: [
        {
          items: [
            { name: "3G3MX2-V2", use: { en: "General machines, conveyors, speed control", th: "เครื่องจักรทั่วไป สายพานลำเลียง งานคุมความเร็ว" } },
            { name: "3G3RX2", use: { en: "Industrial machines that need high control performance", th: "เครื่องจักรอุตสาหกรรมที่ต้องการสมรรถนะการควบคุมสูง" } },
          ],
        },
      ],
    },
    {
      id: "yaskawa",
      name: "YASKAWA",
      team: "Hytron-Trisak",
      points: [
        { en: "General and application-specific models", th: "มีรุ่นงานทั่วไปและรุ่นเฉพาะงาน" },
        { en: "Pumps, fans, elevators, cranes", th: "ปั๊ม พัดลม ลิฟต์ เครน" },
        { en: "Regenerative, low-harmonic models", th: "รุ่น Regenerative ลดฮาร์มอนิก" },
      ],
      groups: [
        {
          label: { en: "General use", th: "งานทั่วไป" },
          items: [
            { name: "GA500", use: { en: "General machines, tight spaces", th: "เครื่องจักรทั่วไป พื้นที่ติดตั้งจำกัด" } },
            { name: "GA700", use: { en: "Industrial machines, high performance", th: "เครื่องจักรอุตสาหกรรม สมรรถนะสูง" } },
            { name: "A1000", use: { en: "Precise, efficient motor control", th: "คุมมอเตอร์แม่นยำ ประสิทธิภาพสูง" } },
            { name: "V1000 / J1000", use: { en: "General and basic speed control", th: "คุมความเร็วรอบทั่วไปและงานพื้นฐาน" } },
          ],
        },
        {
          label: { en: "Specific applications", th: "งานเฉพาะทาง" },
          items: [
            { name: "E1000", use: { en: "Fans, pumps, HVAC", th: "พัดลม ปั๊ม ระบบ HVAC" } },
            { name: "L1000", use: { en: "Elevators", th: "ระบบลิฟต์" } },
            { name: "CR700", use: { en: "Cranes and hoists", th: "เครนและงานยก" } },
            { name: "U1000 / D1000 / R1000", use: { en: "Regenerative, low harmonics, energy management", th: "Regenerative ลดฮาร์มอนิก จัดการพลังงาน" } },
          ],
        },
      ],
    },
  ],
  appsTitle: { en: "Where inverters are used", th: "Inverter ใช้กับงานอะไร" },
  apps: [
    { title: "Conveyor", text: { en: "Conveyor speed", th: "คุมความเร็วสายพาน" } },
    { title: "Pump", text: { en: "Water pump systems", th: "ระบบปั๊มน้ำ" } },
    { title: "Fan & Blower", text: { en: "Fans and blowers", th: "พัดลมและโบลเวอร์" } },
    { title: "Crane & Hoist", text: { en: "Lifting and cranes", th: "ระบบยกและเครน" } },
  ],
  cta: {
    title: { en: "Match an inverter to your motor", th: "เลือก Inverter ให้เหมาะกับมอเตอร์" },
    text: {
      en: "Send these details and the brand's team will pick the model and quote it.",
      th: "ส่งข้อมูลเหล่านี้มา ทีมของแบรนด์นั้นจะช่วยเลือกรุ่นและเสนอราคาให้",
    },
    bring: [
      { en: "Motor power (kW)", th: "กำลังมอเตอร์ (kW)" },
      { en: "Supply 220 / 380 V", th: "แรงดันไฟ 220 / 380 V" },
      { en: "Load type", th: "ลักษณะโหลด" },
      { en: "Nameplate photo", th: "รูป nameplate" },
      { en: "Current model", th: "รุ่นเดิม" },
    ],
    button: { en: "Ask about inverters", th: "สอบถาม Inverter" },
  },
};

const SERVO = {
  title: { en: "Servo", th: "Servo" },
  meta: { en: "Servo Systems · Motion Control", th: "Servo Systems · Motion Control" },
  tagline: {
    en: "Servo motors and drives for precise position, speed and torque control",
    th: "Servo Motor และ Servo Drive สำหรับงานคุมตำแหน่ง ความเร็ว และแรงบิดที่ต้องแม่นยำ",
  },
  intro: {
    en: "For packaging machines, pick & place and multi-axis machinery. Two brands: OMRON and YASKAWA.",
    th: "สำหรับเครื่องบรรจุภัณฑ์ Pick & Place และเครื่องจักรหลายแกน มีให้เลือก 2 แบรนด์ คือ OMRON และ YASKAWA",
  },
  tabs: MOTION_TABS,
  quoteTopic: "Servo",
  brandsHead: {
    eyebrow: { en: "Brands & series", th: "Brands & series" },
    title: { en: "Choose a servo by brand", th: "เลือก Servo ตามแบรนด์" },
    text: INVERTER.brandsHead.text,
  },
  brands: [
    {
      id: "omron",
      name: "OMRON",
      team: "TRISAK Automation",
      points: [
        { en: "Position, speed and torque control", th: "คุมตำแหน่ง ความเร็ว แรงบิด" },
        { en: "EtherCAT, pulse and analog", th: "EtherCAT, Pulse และ Analog" },
        { en: "Pairs with OMRON PLCs and motion controllers", th: "ใช้คู่กับ PLC และ Motion Controller OMRON" },
      ],
      groups: [
        {
          items: [
            { name: "1S Series", use: { en: "High-precision automated machines, safety models available", th: "เครื่องจักรอัตโนมัติที่ต้องการความแม่นยำสูง มีรุ่น Safety" } },
            { name: "G5 EtherCAT", use: { en: "Motion control over EtherCAT", th: "Motion Control ผ่าน EtherCAT" } },
            { name: "G5 Pulse / Analog", use: { en: "Positioning by pulse or analog", th: "งาน Positioning คุมด้วย Pulse หรือ Analog" } },
            { name: "G5 Linear Motor", use: { en: "High-precision linear motion", th: "เคลื่อนที่เชิงเส้นที่ต้องการความแม่นยำสูง" } },
            { name: "SMARTSTEP 2", use: { en: "Basic positioning", th: "งานคุมตำแหน่งพื้นฐาน" } },
          ],
        },
      ],
    },
    {
      id: "yaskawa",
      name: "YASKAWA",
      team: "FAC",
      points: [
        { en: "Servo motors and drives in many sizes", th: "Servo Motor และ Drive หลายขนาด" },
        { en: "Precise motion control", th: "คุมการเคลื่อนที่อย่างแม่นยำ" },
        { en: "Built for multi-axis automated machines", th: "เหมาะกับเครื่องจักรอัตโนมัติหลายแกน" },
      ],
      groups: [
        {
          items: [
            { name: "Sigma-X (Σ-X)", use: { en: "Latest generation, for high precision and performance", th: "รุ่นใหม่ล่าสุด สำหรับเครื่องจักรที่ต้องการความแม่นยำและสมรรถนะสูง" } },
            { name: "Sigma-7 (Σ-7)", use: { en: "General automation and motion control", th: "งาน Automation และ Motion Control ทั่วไป" } },
            { name: "Sigma-V (Σ-V)", use: { en: "Previous generation, for existing machines and replacements", th: "รุ่นก่อนหน้า สำหรับเครื่องเดิมและหารุ่นทดแทน" } },
            { name: "Sigma-S (Σ-S)", use: { en: "Specific uses, by supported sub-model", th: "งานเฉพาะตามรุ่นย่อยที่รองรับ" } },
          ],
        },
      ],
    },
  ],
  appsTitle: { en: "Where servos are used", th: "Servo ใช้กับงานอะไร" },
  apps: [
    { title: "Packaging Machine", text: { en: "Feeding and cutting packs", th: "ป้อนและตัดบรรจุภัณฑ์" } },
    { title: "Pick & Place", text: { en: "Pick and place positioning", th: "คุมตำแหน่งหยิบและวาง" } },
    { title: "Precision Machinery", text: { en: "Precise machine axes", th: "คุมแกนเครื่องจักรแม่นยำ" } },
    { title: "Multi-axis Motion", text: { en: "Several axes in sync", th: "เคลื่อนที่หลายแกนพร้อมกัน" } },
  ],
  cta: {
    title: { en: "Looking for a servo motor or drive?", th: "กำลังมองหา Servo Motor หรือ Drive?" },
    text: {
      en: "Send these details and the brand's team will pick the servo system and quote it.",
      th: "ส่งข้อมูลเหล่านี้มา ทีมของแบรนด์นั้นจะช่วยเลือก Servo System และเสนอราคาให้",
    },
    bring: [
      { en: "Motor power (W / kW)", th: "กำลังมอเตอร์ (W / kW)" },
      { en: "Number of axes", th: "จำนวนแกน" },
      { en: "Type of motion", th: "ลักษณะการเคลื่อนที่" },
      { en: "Command: EtherCAT / pulse", th: "วิธีสั่งงาน EtherCAT / Pulse" },
      { en: "Current model", th: "รุ่นเดิม" },
    ],
    button: { en: "Ask about servos", th: "สอบถาม Servo" },
  },
};

// robot series rows: { name, models, use }
const rb = (name, models, en, th) => ({ name, models, use: { en, th } });
// application card; img is a file in client/public/images/robot/ (missing file → plain card)
const app = (name, en, th, img) => ({ name, use: { en, th }, img });
const appsLabel = (brand) => ({ en: `${brand} robot applications`, th: `${brand} Robot Applications` });

const ROBOT = {
  title: { en: "OMRON & YASKAWA Robot", th: "OMRON & YASKAWA Robot" },
  meta: { en: "Industrial Robot & Automation Solutions", th: "Industrial Robot & Automation Solutions" },
  tagline: {
    en: "Industrial robots for material transport, picking, assembly, welding, painting and palletizing",
    th: "หุ่นยนต์อุตสาหกรรมสำหรับงานขนส่งวัสดุ หยิบจับชิ้นงาน ประกอบ เชื่อมโลหะ พ่นสี และจัดเรียงสินค้า",
  },
  intro: {
    en: "Raise efficiency, cut repetitive work and take your plant's automation further. Two brands: OMRON and YASKAWA.",
    th: "ช่วยเพิ่มประสิทธิภาพ ลดงานซ้ำ และยกระดับระบบ Automation ในโรงงาน มีให้เลือก 2 แบรนด์ คือ OMRON และ YASKAWA",
  },
  quoteTopic: "Robot",
  brandAsk: false, // no per-brand ask button; the hero and CTA buttons cover it
  brandsHead: {
    eyebrow: { en: "Brands & series", th: "Brands & series" },
    title: { en: "Choose a robot by brand", th: "เลือก Robot ตามแบรนด์" },
    text: {
      en: "Each brand shows its robot types, example series and the jobs they suit. Ask from a brand's block and the request goes straight to that team.",
      th: "แต่ละแบรนด์แสดงประเภทหุ่นยนต์ Series ตัวอย่าง และลักษณะงานที่เหมาะสม กดสอบถามจากบล็อกไหน คำขอจะไปถึงทีมนั้นโดยตรง",
    },
  },
  brands: [
    {
      id: "omron",
      name: "OMRON",
      intro: {
        en: "Two main groups: mobile robots that move materials on their own, and collaborative robots that work beside people.",
        th: "แบ่งเป็น 2 กลุ่มหลัก ได้แก่ Mobile Robot สำหรับขนส่งวัสดุอัตโนมัติ และ Collaborative Robot สำหรับทำงานร่วมกับพนักงาน",
      },
      points: [
        { en: "Mobile Robot (AMR)", th: "Mobile Robot (AMR)" },
        { en: "Collaborative Robot (Cobot)", th: "Collaborative Robot (Cobot)" },
      ],
      groups: [
        {
          label: { en: "Mobile Robot · Autonomous Mobile Robot (AMR)", th: "Mobile Robot · Autonomous Mobile Robot (AMR)" },
          text: {
            en: "Moves raw materials, parts and goods around the plant or warehouse, navigating and avoiding obstacles as the system supports.",
            th: "หุ่นยนต์เคลื่อนที่อัตโนมัติสำหรับขนส่งวัตถุดิบ ชิ้นงาน และสินค้าในโรงงานหรือคลังสินค้า สามารถนำทางและหลบหลีกสิ่งกีดขวางตามระบบที่รองรับ",
          },
          items: [
            rb("LD Series", "LD-60, LD-90, LD-250", "General parts and materials", "ขนส่งชิ้นงานและวัสดุทั่วไป"),
            rb("OL Series", "OL-450S", "Material transport, moves in several directions", "ขนส่งวัสดุ รองรับการเคลื่อนที่หลายทิศทาง"),
            rb("MD Series", "MD-650, MD-900", "Heavy materials", "ขนส่งวัสดุน้ำหนักมาก"),
            rb("HD Series", "HD-1500", "Materials and large loads", "ขนส่งวัสดุและโหลดขนาดใหญ่"),
          ],
          note: {
            en: "Autonomous navigation · Obstacle detection & avoidance · Fleet management · For smart factories and intralogistics",
            th: "Autonomous Navigation · Obstacle Detection & Avoidance · Fleet Management · รองรับการประยุกต์ใช้ใน Smart Factory และ Intralogistics",
          },
        },
        {
          label: { en: "Collaborative Robot · Cobot", th: "Collaborative Robot · COBOT" },
          text: {
            en: "Robot arms designed to work beside people, for assembly, picking, inspection and machine tending.",
            th: "หุ่นยนต์แขนกลที่ออกแบบมาเพื่อรองรับการทำงานร่วมกับพนักงาน เหมาะกับงานประกอบ หยิบจับ ตรวจสอบ และป้อนชิ้นงานเข้าเครื่องจักร",
          },
          items: [
            rb("TM S Series", "TM5S, TM6S, TM7S", "Assembly and inspection", "งานประกอบและตรวจสอบ"),
            rb("TM S Series", "TM12S, TM14S, TM20S, TM25S, TM30S", "Picking and moving parts", "งานหยิบจับและขนย้ายชิ้นงาน"),
            rb("TM Series", "TM5-700, TM5-900, TM12, TM14, TM16, TM20", "Automation and machine tending", "งาน Automation และ Machine Tending"),
          ],
          note: {
            en: "Safety is assessed for each real application · Vision on supported models and configurations · TMflow software for programming · Fits many automation systems",
            th: "Collaborative Robot สำหรับงานที่ต้องประเมินความปลอดภัยตามการใช้งานจริง · รองรับระบบ Vision ในรุ่นและ configuration ที่กำหนด · TMflow Software สำหรับการตั้งโปรแกรม · ประยุกต์ใช้กับระบบ Automation ได้หลากหลาย",
          },
        },
        {
          label: appsLabel("OMRON"),
          cards: true,
          items: [
            app("Material Transport", "Moving materials in the plant", "ขนส่งวัสดุภายในโรงงาน", "/images/robot/omron-material-transport.jpg"),
            app("Machine Tending", "Loading and unloading machines", "ป้อนและนำชิ้นงานออกจากเครื่องจักร", "/images/robot/omron-machine-tending.jpg"),
            app("Assembly", "Automated part assembly", "ประกอบชิ้นส่วนอัตโนมัติ", "/images/robot/omron-assembly.jpg"),
            app("Inspection", "Checking and sorting parts", "ตรวจสอบและคัดแยกชิ้นงาน", "/images/robot/omron-inspection.jpg"),
          ],
        },
      ],
    },
    {
      id: "yaskawa",
      name: "YASKAWA",
      intro: {
        en: "YASKAWA MOTOMAN industrial robots for many kinds of production: picking, welding, painting, packaging and palletizing.",
        th: "YASKAWA MOTOMAN หุ่นยนต์อุตสาหกรรมสำหรับงานผลิตหลากหลายประเภท ตั้งแต่การหยิบจับชิ้นงาน งานเชื่อม งานพ่นสี ไปจนถึงงานบรรจุภัณฑ์และจัดเรียงสินค้า",
      },
      points: [
        { en: "Handling Robot", th: "Handling Robot" },
        { en: "Collaborative Robot (Cobot)", th: "Collaborative Robot (Cobot)" },
        { en: "Arc & Spot Welding Robot", th: "Arc & Spot Welding Robot" },
        { en: "SCARA Robot", th: "SCARA Robot" },
        { en: "Packaging & Palletizing Robot", th: "Packaging & Palletizing Robot" },
        { en: "Painting Robot", th: "Painting Robot" },
      ],
      groups: [
        {
          label: { en: "Handling Robot · Picking and moving", th: "Handling Robot · หุ่นยนต์หยิบจับและขนย้าย" },
          items: [
            rb("GP Series", "GP4, GP7, GP8, GP10, GP12", "Picking and assembly", "หยิบจับและประกอบชิ้นงาน"),
            rb("GP Series", "GP25, GP50, GP88", "Moving medium-weight parts", "ขนย้ายชิ้นงานน้ำหนักปานกลาง"),
            rb("GP Series", "GP110, GP180, GP215, GP225, GP250", "Heavy handling", "งาน Handling น้ำหนักมาก"),
            rb("MotoMINI", "MotoMINI", "Picking small parts", "งานหยิบจับชิ้นงานขนาดเล็ก"),
          ],
          note: {
            en: "Many payload and reach options, for machine tending, material handling and assembly",
            th: "มีตัวเลือก Payload และ Reach หลายระดับ รองรับงาน Machine Tending, Material Handling และ Assembly",
          },
        },
        {
          label: { en: "Collaborative Robot · Cobot", th: "Collaborative Robot · COBOT" },
          items: [
            rb("HC Series", "HC10DTP, HC10DTFP", "Assembly and machine tending", "งานประกอบและ Machine Tending"),
            rb("HC Series", "HC20DTP, HC20SDTP", "Handling and moving", "งาน Handling และขนย้าย"),
            rb("HC Series", "HC30PL", "Stacking and palletizing", "งานจัดเรียงสินค้าและ Palletizing"),
          ],
          note: {
            en: "Works beside people in flexible production areas; system safety must be assessed on site",
            th: "รองรับการทำงานร่วมกับพนักงานและการประยุกต์ใช้ในพื้นที่ผลิตที่ต้องการความยืดหยุ่น โดยต้องประเมินความปลอดภัยของระบบตามหน้างาน",
          },
        },
        {
          label: { en: "Arc & Spot Welding Robot", th: "Arc & Spot Welding Robot · หุ่นยนต์งานเชื่อม" },
          items: [
            rb("AR Series", "AR700, AR900", "Arc welding", "Arc Welding"),
            rb("AR Series", "AR1440, AR1730, AR2010", "Industrial welding", "งานเชื่อมอุตสาหกรรม"),
            rb("SP Series", "SP100, SP150R, SP165", "Spot welding", "Spot Welding"),
            rb("SP Series", "SP180H, SP210, SP225H", "Car bodies and automotive parts", "งานเชื่อมตัวถังและชิ้นส่วนยานยนต์"),
          ],
          note: {
            en: "Automated welding with more consistent seams and higher line efficiency",
            th: "รองรับระบบเชื่อมอัตโนมัติ เพิ่มความสม่ำเสมอของแนวเชื่อมและประสิทธิภาพในสายการผลิต",
          },
        },
        {
          label: { en: "SCARA Robot", th: "SCARA Robot" },
          items: [
            rb("SG Series", "SG400", "Pick & place and assembly", "งาน Pick & Place และประกอบชิ้นงาน"),
            rb("SG Series", "SG650", "Pick & place with a longer reach", "งานหยิบวางที่ต้องการระยะทำงานมากขึ้น"),
          ],
          note: {
            en: "For fast, precise assembly and pick & place",
            th: "เหมาะกับงานประกอบและหยิบวางชิ้นงานที่ต้องการความเร็วและความแม่นยำ",
          },
        },
        {
          label: { en: "Packaging & Palletizing Robot", th: "Packaging & Palletizing Robot" },
          items: [
            rb("MPP Series", "MPP3H, MPP3S", "High-speed picking & packaging", "High-speed Picking & Packaging"),
            rb("PL Series", "PL190, PL320", "Palletizing and stacking", "Palletizing และจัดเรียงสินค้า"),
          ],
          note: {
            en: "Picking, packing and stacking goods on pallets",
            th: "รองรับการหยิบจับสินค้า การบรรจุ และการจัดเรียงสินค้าบนพาเลท",
          },
        },
        {
          label: { en: "Painting Robot", th: "Painting Robot" },
          items: [
            rb("MPX Series", "MPX1150, MPX1400", "Painting small parts", "พ่นสีชิ้นงานขนาดเล็ก"),
            rb("MPX Series", "MPX1950, MPX2600", "Painting medium parts", "พ่นสีชิ้นงานขนาดกลาง"),
            rb("MPX Series", "MPX3500", "Painting large parts", "พ่นสีชิ้นงานขนาดใหญ่"),
          ],
          note: {
            en: "Built for automated painting where an even coating matters",
            th: "ออกแบบสำหรับระบบพ่นสีอัตโนมัติ รองรับงานอุตสาหกรรมที่ต้องการความสม่ำเสมอของการเคลือบผิว",
          },
        },
        {
          label: appsLabel("YASKAWA"),
          cards: true,
          items: [
            app("Material Handling", "Picking and moving parts", "หยิบจับและขนย้ายชิ้นงาน", "/images/robot/yaskawa-material-handling.jpg"),
            app("Welding", "Metal and automotive parts", "เชื่อมโลหะและชิ้นส่วนยานยนต์", "/images/robot/yaskawa-welding.jpg"),
            app("Palletizing", "Stacking goods and boxes", "จัดเรียงสินค้าและกล่อง", "/images/robot/yaskawa-palletizing.jpg"),
            app("Painting", "Automated painting", "พ่นสีชิ้นงานอัตโนมัติ", "/images/robot/yaskawa-painting.jpg"),
          ],
        },
      ],
    },
  ],
  pick: {
    title: { en: "Pick a robot for the job", th: "เลือก Robot ให้เหมาะกับลักษณะงาน" },
    text: {
      en: "Find your job, then compare what each brand offers.",
      th: "ดูจากงานที่ต้องการ แล้วเทียบตัวเลือกของแต่ละแบรนด์",
    },
    cols: ["OMRON", "YASKAWA"],
    rows: [
      [{ en: "Automated material transport", th: "ขนส่งวัสดุอัตโนมัติ" }, "LD / OL / MD / HD", "—"],
      [{ en: "Working beside people", th: "ทำงานร่วมกับคน" }, "TM Series", "HC Series"],
      [{ en: "Picking parts", th: "หยิบจับชิ้นงาน" }, "TM Cobot", "GP / MotoMINI"],
      [{ en: "Metal welding", th: "เชื่อมโลหะ" }, "—", "AR / SP"],
      [{ en: "SCARA", th: "SCARA" }, "—", "SG"],
      [{ en: "Packaging / palletizing", th: "Packaging / Palletizing" }, { en: "TM Cobot, by cell design", th: "TM Cobot ตามการออกแบบงาน" }, "MPP / PL"],
      [{ en: "Painting", th: "พ่นสี" }, "—", "MPX"],
    ],
    whyTitle: { en: "Why choose a robot from TRISAK Group?", th: "ทำไมต้องเลือก Robot จาก TRISAK Group?" },
    why: [
      { brand: "omron", text: "Mobile Robot & Collaborative Robot" },
      { brand: "yaskawa", text: "Industrial Robot & MOTOMAN Solutions" },
    ],
  },
  cta: {
    title: { en: "Looking for the right robot solution?", th: "Looking for the Right Robot Solution?" },
    text: {
      en: "Send these details and our team will assess the robot type and model that fit.",
      th: "ส่งรายละเอียดเหล่านี้ ให้ทีมงานช่วยประเมินประเภทหุ่นยนต์และรุ่นที่เหมาะสม",
    },
    bring: [
      { en: "The part", th: "รายละเอียดชิ้นงาน" },
      { en: "Part weight", th: "น้ำหนักชิ้นงาน" },
      { en: "Working reach", th: "ระยะการทำงาน" },
      { en: "Cycle time", th: "Cycle Time" },
      { en: "Photos of the process", th: "รูปภาพกระบวนการผลิต" },
    ],
    button: { en: "Discuss a robot project / get a quote", th: "ปรึกษาโครงการ Robot / ขอใบเสนอราคา" },
  },
};

export const PRODUCT_LANDINGS = { inverter: INVERTER, servo: SERVO };

/** Hand-written content for a product type's page /products/series/:typeSlug (by admin type slug). */
export const TYPE_LANDINGS = { "control-components": RELAY, robotics: ROBOT, ...MORE_TYPE_LANDINGS };

/** A { en, th } text in the page language (a plain string is the same in both). */
export const lt = (v, lang) => (typeof v === "string" ? v : v?.[lang] || v?.en || "");
