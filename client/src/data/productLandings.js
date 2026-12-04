/**
 * Sales page content (pages/products/ProductLanding.jsx):
 *   /products/inverter   OMRON + YASKAWA inverters, one block per brand
 *   /products/servo      OMRON + YASKAWA servo, one block per brand
 *
 * Text is { en, th }. Series lists are examples for the page, not a full
 * catalog; check availability with the brand before changing them.
 * shortcut: content lives in code, not the admin CMS; move it to the database
 * if staff need to edit these pages themselves.
 */

const MOTION_TABS = [
  { to: "/products/inverter", label: { en: "Inverter", th: "Inverter" } },
  { to: "/products/servo", label: { en: "Servo", th: "Servo" } },
];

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

export const PRODUCT_LANDINGS = { inverter: INVERTER, servo: SERVO };

/** A { en, th } text in the page language (a plain string is the same in both). */
export const lt = (v, lang) => (typeof v === "string" ? v : v?.[lang] || v?.en || "");
