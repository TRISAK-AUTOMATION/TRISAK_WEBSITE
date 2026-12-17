# Specifications ของ Series ที่มีหลายรุ่น (`comparison` ในไฟล์ JSON)

ใช้กับ Series ที่มีตั้งแต่ 2 รุ่นขึ้นไป และมีสเปกบางค่าต่างกันในแต่ละรุ่น
Series ที่มีรุ่นเดียว ให้ใช้ `spec_groups` (ชื่อสเปก – ค่า) แบบเดิม
Series ที่มี `comparison` แล้ว หน้าเว็บจะแสดง `comparison` แทน `spec_groups`

## โครงสร้าง (ตาราง migration 075)

```json
"comparison": {
  "common":  [{ "label_en": "Light source", "label_th": "แหล่งกำเนิดแสง", "value": "Red semiconductor laser, 660 nm" }],
  "columns": [{ "key": "resolution", "label_en": "Resolution", "label_th": "ความละเอียด", "unit": "µm", "tab": "Performance",
               "short_label_en": "", "short_label_th": "", "align": "right" }],
  "models":  [{ "model_code": "ZP-LS025L", "base_model": "ZP-LS025", "specs": { "resolution": "0.5" } }],
  "accessories": [{ "model_code": "ZP-L3000", "category_en": "Master amplifier", "category_th": "แอมพลิฟายเออร์ Master",
                    "description_en": "NPN, analog output", "description_th": "NPN, มีเอาต์พุตอนาล็อก" }]
}
```

| ส่วน | เนื้อหา |
|---|---|
| `common` (A) | เฉพาะค่าที่**เหมือนกันทุกรุ่น** ห้ามซ้ำกับคอลัมน์ในตารางรุ่น |
| `columns` + `models` (B) | 1 แถว = 1 รุ่น, 1 คอลัมน์ = 1 สเปก ใส่เฉพาะสเปกที่**ต่างกัน**ระหว่างรุ่น หน่วยอยู่ใน `unit` (หัวคอลัมน์) ในช่องใส่แค่ตัวเลข ไม่เกิน 8 คอลัมน์ต่อ `tab` ถ้ามากกว่านั้นแยก `tab` เช่น Optical / Performance |
| `accessories` (C) | Amplifier, Controller, Communication unit, Cable ห้ามปนกับสเปกของตัวสินค้าหลัก |

## กฎเนื้อหา

1. **1 ช่อง 1 ค่า** ห้ามเขียน `LS025L 0.5 µm, LS050L 0.7 µm` ในช่องเดียว
2. **ไม่ซ้ำ** ข้อมูลหนึ่งอย่างอยู่ส่วนเดียวเท่านั้น
3. **ค่าที่ไม่มี** ใส่ `–` ห้ามเว้นว่าง ห้ามเดา
4. **รุ่นย่อยแยกแถว** L/S หรือรุ่นที่ลงท้าย C ห้ามรวมเป็น `L/S`
5. **ค่าขัดกัน** ระหว่างแหล่งข้อมูล ห้ามเลือกเอง ใส่ `_report.review` พร้อมแหล่งที่มาของแต่ละค่า (agent หลักย้ายลง `review-checklist.csv` ด้วย `add-review.mjs`)
6. **ชื่อเดียวกันทั้ง Series** เช่น `Red semiconductor laser, 660 nm` ทุกที่
7. **เรียงรุ่น** ตามขนาดหรือระยะจากน้อยไปมาก ถ้าไม่มีเกณฑ์ เรียงตามแคตตาล็อก
8. ตัวเลขช่วงใช้ `–` (`20–30`), ค่าบวกลบใช้ `±` (`±0.05`)
9. **หัวคอลัมน์** (label + ` (unit)`) ไม่เกิน 30 ตัวอักษรต่อภาษา ถ้าเกินใส่ `short_label_en` / `short_label_th` (รวมหน่วยในวงเล็บ) หน้าเว็บไม่ใช้ short label ข้ามภาษา
10. **`align`** `right` = ตัวเลข/ช่วงค่า, `left` = ข้อความ ถ้ามีหลาย tab ทุกคอลัมน์ต้องมี `tab` ถ้ามี tab เดียวใส่ `tab: ""`
11. **`base_model`** ใส่เมื่อมีรุ่นย่อย (ZP-LS025L / ZP-LS025LC → ZP-LS025) ใส่ทุกรุ่นหรือไม่ใส่เลย รุ่นที่ base เดียวกันต้องอยู่ติดกัน (หน้าเว็บแบ่งกลุ่มด้วยเส้น 2px เฉพาะเมื่อมี base ซ้ำ)
12. **รุ่นที่ต่างกันแค่ความยาวสาย/ขั้วต่อ/บรรจุภัณฑ์** รวมเป็นแถวเดียว แล้วใส่ตัวเลือกไว้ใน common ตารางไม่ควรเกิน ~60 แถว ถ้าแคตตาล็อกมีมากกว่าให้ใช้รุ่นหลัก แล้วบันทึกใน `_report.inferred`
13. **คอลัมน์ที่ค่าเหมือนกันทุกรุ่น** `apply-comparison.mjs` ย้ายไป common ให้อัตโนมัติ (`–` นับว่าต่าง: คอลัมน์ที่มีค่าเดียวกับ `–` คงเป็นคอลัมน์และขึ้น REVIEW)
14. ดึงค่าจาก datasheet ของแบรนด์ (โดเมนตาม PROCESS.md) ด้วย `pdftotext -layout` ห้ามแตกค่ารายรุ่นจาก `spec_groups` เดิมที่สรุปเป็นช่วงไว้

## ข้ามได้เมื่อ

- มีรุ่นเดียว หรือเอกสารไม่มีค่ารายรุ่น → ไม่ใส่ `comparison` บันทึกเหตุผลใน `_report.comparison_skip`
- โหลดไฟล์ไม่ได้ (403, ใหญ่เกิน 10 MB, หน้า bot-check ของ yaskawa.com) → ใส่ `_report.needs_manual_download` แล้วข้าม **ห้ามเลี่ยง bot-check** (เช่น ปลอม user-agent)

## `_report` ที่ agent ย่อยต้องเขียน

- `comparison_sources: [{ label, url }]` PDF ที่ใช้
- `review: [{ field, text, why, source }]` ค่าที่ต้องตีความ, ค่าขัดกัน (ใส่ทั้งสองค่า + แหล่งที่มา ห้ามเลือกเอง), รุ่นเลิกผลิต, ค่าที่อนุมาน
- agent ย่อยแก้เฉพาะคีย์ `comparison` และ `_report` ห้ามแก้คีย์อื่น ไม่แตะ DB, git, `review-checklist.csv` ไม่รัน `apply-*` / `validate.mjs` ตรวจด้วย `check-comparison.mjs` เท่านั้น

## บันทึก

```
cd server
node seeds/series/check-comparison.mjs <slug>     # ตรวจโดยไม่ใช้ DB (agent ย่อยใช้ตัวนี้)
node seeds/series/validate.mjs <slug>             # ตรวจกฎที่นับได้ (checkComparison)
node seeds/series/apply-comparison.mjs <slug>     # เขียนลง 4 ตาราง (แทนที่ของ series นั้นทั้งชุด)
node seeds/series/add-review.mjs <slug> [...]     # ต่อท้าย _report.review ที่ยังไม่มีใน HEAD ลง review-checklist.csv
node seeds/series/export-sql.mjs > seeds/series/series-data.sql
```

ตัวอย่างครบชุด: `zp-l.json` (20 รุ่น, 2 แท็บ, 13 อุปกรณ์)
