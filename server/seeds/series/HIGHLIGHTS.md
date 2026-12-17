# การเขียน Highlights ของแต่ละ Series

## เป้าหมาย
Highlights ต้องอ่านแล้วสบายตา กวาดตาดูแป๊บเดียวก็รู้จุดเด่นของ Series นั้น
ห้ามคัดลอกข้อความจากเว็บผู้ผลิตมาทั้งก้อน ให้สรุปให้สั้นลงตามกฎด้านล่าง

## โครงสร้างของ Highlight แต่ละข้อ (ช่องใน `series.highlights`)

| ช่อง | ความหมาย |
|---|---|
| `icon` | ชื่อไอคอนจาก [Tabler Icons](https://tabler.io/icons) เช่น `scan`, `barcode`, `cpu` ต้องมีอยู่ใน `client/src/components/highlightIcons.jsx` (ถ้าไม่มี ให้เพิ่ม import และชื่อในไฟล์นั้น) |
| `title_en` / `title_th` | หัวข้อสั้น |
| `body_en` / `body_th` | คำอธิบาย 1 ประโยค |
| `note_en` / `note_th` | (ไม่บังคับ) เงื่อนไข เช่น "Depending on model" ถ้าไม่มีให้เป็น `""` |
| `image` | (ไม่บังคับ) รูปประกอบ ถ้าไม่มีให้เป็น `""` |

## กฎการเขียน
1. ห้ามเขียนตัวพิมพ์ใหญ่ทั้งประโยค ให้ใช้ Sentence case (ขึ้นต้นด้วยตัวใหญ่เฉพาะคำแรกกับชื่อเฉพาะ)
2. title ยาวไม่เกิน 3 คำ และต้องเป็นชื่อฟีเจอร์หรือประโยชน์ที่ได้ ไม่ต้องเป็นประโยคเต็ม
3. body ยาวไม่เกิน 10 คำ เขียน 1 ประโยค และไม่ต้องใส่จุดท้ายประโยค
4. ห้ามพูดซ้ำกับ title ให้ body บอกว่าฟีเจอร์นั้นทำอะไร หรือช่วยอะไรได้
5. ย้ายเงื่อนไขหรือข้อความในวงเล็บ เช่น (depending on model/configuration) ไปไว้ใน note
6. ถ้ามีเลขมาตรฐาน (ISO/IEC ฯลฯ) ให้ใส่ใน body ไม่ใช่ใน title
7. ทั้ง Series ให้มี 4–8 ข้อ ถ้ามีมากกว่านั้นให้รวมข้อที่ใกล้เคียงกันเข้าด้วยกัน
8. ห้ามใช้คำโฆษณาลอยๆ เช่น powerful, seamless, best-in-class, innovative
9. แต่ละข้อใน Series เดียวกันต้องใช้ไอคอนไม่ซ้ำกัน
10. ช่อง `_th` เขียนเป็นภาษาไทย แต่ชื่อเฉพาะและชื่อฟีเจอร์ให้คงเป็นภาษาอังกฤษไว้

## ตัวอย่าง
ต้นฉบับ (ไม่ผ่าน):
"SMART 2D TOOL CONSISTENTLY LOCATES 2D SYMBOLS AMONG TEXT, GRAPHICS AND OTHER IMAGE FEATURES"

หลังปรับ (ผ่าน):
```json
{ "icon": "scan", "title_en": "Smart 2D tool", "body_en": "Finds 2D codes among text and graphics", "note_en": "" }
```

ต้นฉบับ (ไม่ผ่าน):
"CODE QUALITY MONITORING AND VERIFICATION TO ISO/IEC 15415, 15416 AND TR 29158 (DEPENDING ON MODEL/CONFIGURATION)"

หลังปรับ (ผ่าน):
```json
{ "icon": "certificate", "title_en": "Code verification", "body_en": "ISO/IEC 15415, 15416 and TR 29158 grading", "note_en": "Depending on model and configuration" }
```

## ตรวจทานก่อนบันทึก
`node seeds/series/validate.mjs <slug>` ตรวจข้อที่นับได้ให้อัตโนมัติ (จำนวนข้อ, จำนวนคำ, จุดท้ายประโยค, ตัวพิมพ์ใหญ่, วงเล็บ, ไอคอน) ส่วนที่เหลือตรวจเอง:
- [ ] ไม่มีข้อไหนเขียนตัวพิมพ์ใหญ่ทั้งประโยค
- [ ] title ทุกข้อยาวไม่เกิน 3 คำ และ body ไม่เกิน 10 คำ
- [ ] เงื่อนไขทั้งหมดย้ายไปอยู่ใน note แล้ว
- [ ] ไอคอนไม่ซ้ำกันและสื่อความหมายถูกต้อง
- [ ] ข้อมูลทางเทคนิค (ชนิดโค้ด, มาตรฐาน, ชื่อฟีเจอร์) ตรงกับต้นฉบับ ไม่ได้แต่งเพิ่ม

# ตัวเลขเด่น (`series.key_specs`) — กล่องใต้หัวหน้า Series/สินค้า

หน้าเว็บแสดง **4 กล่อง** (ข้อมูลมี 3 ก็แสดง 3 ห้ามมีกล่องว่าง) ทุกข้อต้องมีช่องตามนี้

| ช่อง | บังคับ | กฎ | ตัวอย่าง |
|---|---|---|---|
| `value` | ✅ | ตัวเลขหรือคำสั้น **ไม่เกิน 12 ตัวอักษร** ห้ามเป็นประโยค ช่วงตัวเลขใช้ `–` | `55–2,000 mm` |
| `label_en` / `label_th` | ✅ | ชื่อสเปก 1–3 คำ | `Focus range` |
| `note_en` / `note_th` | ❌ | เงื่อนไข/รายละเอียดเสริม ไม่เกิน 40 ตัวอักษร ไม่มีให้เป็น `""` | `Depending on lens` |

ตัวอย่างที่ถูก (VHV5-F)

| value | label | note |
|---|---|---|
| `2.3 / 5 MP` | Resolution | 80 / 40 FPS, global shutter |
| `Liquid lens` | Autofocus | Wide · Medium · Narrow · Long |
| `55–2,000 mm` | Focus range | Depending on lens |
| `4,000 /min` | Reading speed | Parts per minute |

กฎเนื้อหาเพิ่มเติม
- ห้ามใช้รหัสรุ่นหรือรหัสชิ้นส่วนเป็น `value` (เช่น `FH-UMLIC-08`, `FH-5552`) ให้ย้ายไปไว้ใน `note`
- ห้ามมีวงเล็บใน `value` และห้ามตัดข้อความด้วย `…` ถ้าไม่พอดีกล่องให้แก้ที่ข้อมูล (หน้าเว็บไม่ซ่อนข้อความด้วย CSS)

ตัวอย่าง FH-AI

| value | label | note |
|---|---|---|
| `On-device AI` | AI function | Self-learning · AI + rule-based |
| `Perpetual` | License | FH-UMLIC-08 · no subscription |
| `Core i7` | Controller | FH-5552 Series |
| `2, 4 or 8` | Connectable cameras | FH-5552 / -10 / -20 |

ผิด: ใส่ทั้งประโยคใน `value` เช่น `2.3 MP (80 FPS) or 5 MP (40 FPS), global shutter` หรือเว้น label ว่าง
`validate.mjs` ตรวจจำนวนข้อ ความยาว value/note จำนวนคำของ label วงเล็บ รหัสชิ้นส่วน และ `…` ใน value ให้อัตโนมัติ
