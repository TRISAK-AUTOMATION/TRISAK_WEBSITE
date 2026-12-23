-- TRISAK GROUP — database schema
-- Run: psql -d trisak -f schema.sql
--
-- Product catalog hierarchy: BRAND -> CATEGORY -> SERIES -> PRODUCT
-- Each PRODUCT can have many images, specs, documents, and related products.

DROP TABLE IF EXISTS admin_users CASCADE;
DROP TABLE IF EXISTS activity_log CASCADE;
DROP TABLE IF EXISTS popup_settings CASCADE;
DROP TABLE IF EXISTS history_org_nodes CASCADE;
DROP TABLE IF EXISTS history_stats CASCADE;
DROP TABLE IF EXISTS history_timeline CASCADE;
DROP TABLE IF EXISTS about_content CASCADE;
DROP TABLE IF EXISTS products_page_content CASCADE;
DROP TABLE IF EXISTS contacts_page_content CASCADE;
DROP TABLE IF EXISTS career_page_content CASCADE;
DROP TABLE IF EXISTS career_applications CASCADE;
DROP TABLE IF EXISTS career_jobs CASCADE;
DROP TABLE IF EXISTS footer_content CASCADE;
DROP TABLE IF EXISTS automation_solution_page_content CASCADE;
DROP TABLE IF EXISTS contact_requests CASCADE;
DROP TABLE IF EXISTS related_products CASCADE;
DROP TABLE IF EXISTS product_documents CASCADE;
DROP TABLE IF EXISTS product_specs CASCADE;
DROP TABLE IF EXISTS product_images CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS series CASCADE;
DROP TABLE IF EXISTS brands CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS solutions CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS industries CASCADE;
DROP TABLE IF EXISTS automation_pillars CASCADE;

CREATE TABLE brands (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  slug         VARCHAR(100) NOT NULL UNIQUE,
  logo_url     VARCHAR(255),
  is_active    BOOLEAN NOT NULL DEFAULT true,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  slug         VARCHAR(100) NOT NULL UNIQUE,
  image_url    VARCHAR(255),
  icon_key     VARCHAR(50),
  parent_id    INTEGER REFERENCES categories(id) ON DELETE CASCADE,
  name_th      VARCHAR(100),           -- products guide: Thai name / summary of a product type
  summary_en   VARCHAR(255),
  summary_th   VARCHAR(255),
  hero_bg_image VARCHAR(255),          -- products guide: hero photo of a product type
  hero_bg_position VARCHAR(20),        -- its crop point "X% Y%"; NULL = centred
  is_active    BOOLEAN NOT NULL DEFAULT true,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A series belongs to one brand + one category (e.g. OMRON / PLC & HMI / "NX Series")
CREATE TABLE series (
  id           SERIAL PRIMARY KEY,
  brand_id     INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  category_id  INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  slug         VARCHAR(150) NOT NULL,
  tagline      VARCHAR(255),
  description  TEXT,
  image_url    VARCHAR(255),
  is_new       BOOLEAN NOT NULL DEFAULT false,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- products guide (migration 056): tagline/description above are English
  tagline_th      VARCHAR(255),
  description_th  TEXT,
  key_specs       JSONB NOT NULL DEFAULT '[]'::jsonb,
  highlights      JSONB NOT NULL DEFAULT '[]'::jsonb,
  spec_groups     JSONB NOT NULL DEFAULT '[]'::jsonb,
  applications_en TEXT,
  applications_th TEXT, -- legacy, replaced by application_items (migration 061)
  application_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  catalog_url     VARCHAR(255),
  is_legacy       BOOLEAN NOT NULL DEFAULT false,
  replaced_by_id  INTEGER REFERENCES series(id) ON DELETE SET NULL,
  model_prefixes  TEXT,                  -- products auto-link by these model codes (migration 057)
  sources         JSONB NOT NULL DEFAULT '[]'::jsonb, -- [{ label, url }] where the content comes from (057)
  UNIQUE (brand_id, category_id, slug)
);

CREATE TABLE products (
  id                 SERIAL PRIMARY KEY,
  name               VARCHAR(150) NOT NULL,
  slug               VARCHAR(150) NOT NULL UNIQUE,
  brand_id           INTEGER NOT NULL REFERENCES brands(id),
  category_id        INTEGER REFERENCES categories(id), -- optional: catalog rows imported without one
  series_id          INTEGER REFERENCES series(id),
  model              VARCHAR(100),
  short_description  VARCHAR(255),
  short_description_th VARCHAR(255),
  description        TEXT,
  features           TEXT[],
  description_th     TEXT,
  features_th        TEXT[],
  highlights         JSONB NOT NULL DEFAULT '[]'::jsonb, -- same shape as series.highlights (migration 074)
  image_url          VARCHAR(255),
  is_new             BOOLEAN NOT NULL DEFAULT false,
  has_page           BOOLEAN NOT NULL DEFAULT false, -- own product page (false = finder table only)
  sort_order         INTEGER NOT NULL DEFAULT 0,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE product_images (
  id           SERIAL PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url    VARCHAR(255) NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE product_specs (
  id           SERIAL PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label        VARCHAR(150) NOT NULL,
  value        VARCHAR(255) NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0
);

-- Uploaded PDF documents for a product (datasheets, manuals, catalogs...).
-- The file itself lives on disk under uploads/products/{product_id}/documents/
-- (served at /uploads/products/{id}/documents/{file}); only metadata and
-- that path are stored here -- never the PDF binary. See
-- src/controllers/productDocumentsController.js.
CREATE TABLE product_documents (
  id             SERIAL PRIMARY KEY,
  product_id     INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  title          VARCHAR(150) NOT NULL,
  document_type  VARCHAR(30) NOT NULL DEFAULT 'Other'
                   CHECK (document_type IN (
                     'Datasheet', 'User Manual', 'Installation Manual',
                     'Catalog', 'Technical Document', 'Other'
                   )),
  file_name      VARCHAR(255) NOT NULL,
  file_url       VARCHAR(255) NOT NULL,
  file_size      BIGINT,
  mime_type      VARCHAR(100),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_documents_product_id ON product_documents (product_id);

CREATE TABLE related_products (
  product_id          INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  related_product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, related_product_id)
);

CREATE TABLE solutions (
  id                 SERIAL PRIMARY KEY,
  name               VARCHAR(150) NOT NULL,
  slug               VARCHAR(100) NOT NULL UNIQUE,
  summary            TEXT,
  services           TEXT[],
  benefits           TEXT[],
  image_url          VARCHAR(500),
  -- Object-position-style crop point (percent from left/top, 0–100)
  -- chosen by dragging the image inside the fixed Solution Block
  -- frame in the admin. Applied on the public site with the same
  -- frame + object-fit: cover so admin and site always match.
  image_position_x   SMALLINT NOT NULL DEFAULT 50 CHECK (image_position_x BETWEEN 0 AND 100),
  image_position_y   SMALLINT NOT NULL DEFAULT 50 CHECK (image_position_y BETWEEN 0 AND 100),
  -- Optional "related products" link + PDF brochure (migration 049).
  -- URLs are a site path ("/products/omron") or an http(s) URL.
  related_url        VARCHAR(500),
  related_label      VARCHAR(150),
  related_label_th   VARCHAR(150),
  brochure_url       VARCHAR(500),
  -- Content of the solution's own page (migration 058), NULL = built-in text.
  detail             JSONB,
  sort_order         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE customers (
  -- "Our Customers" logo carousel — image only, by design (the admin
  -- page focuses on logo management, no name/text fields required).
  id           SERIAL PRIMARY KEY,
  image_url    VARCHAR(500) NOT NULL,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Content for the Home page's center-focused Industries slider, managed
-- from Admin > Industries. `description` holds one highlight per line
-- (rendered as a bullet list); `number` is the slider's big display
-- number ("05"), independent of `sort_order`.
-- name/description are English; name_th/description_th are the Thai
-- versions — independently editable, and the slider falls back to the
-- English field for either one when its Thai counterpart is blank.
CREATE TABLE industries (
  id              SERIAL PRIMARY KEY,
  number          VARCHAR(10),
  name            VARCHAR(100) NOT NULL,
  name_th         VARCHAR(100),
  image_url       VARCHAR(255),
  overlay_color   VARCHAR(20) NOT NULL DEFAULT '#0f2f5f',
  description     TEXT,
  description_th  TEXT,
  explore_link    VARCHAR(255),
  is_active       BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- The four "Automation Solutions" cards on the Home page, managed from
-- Admin > Home. `features` is a JSON list (max 3) of
-- { label, labelTh, icon }; `icon` is an icon-library key or an uploaded
-- image URL. *_th columns are the Thai versions (blank falls back to English).
CREATE TABLE automation_pillars (
  id              SERIAL PRIMARY KEY,
  number          VARCHAR(10),
  title           VARCHAR(100) NOT NULL,
  title_th        VARCHAR(100),
  description     TEXT NOT NULL DEFAULT '',
  description_th  TEXT,
  features        JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url       VARCHAR(255),
  image_alt       VARCHAR(200),
  image_alt_th    VARCHAR(200),
  -- which part of the picture stays visible when it is cropped to fit (0–100 %,
  -- like CSS object-position); set by dragging in the admin
  image_position_x SMALLINT NOT NULL DEFAULT 50 CHECK (image_position_x BETWEEN 0 AND 100),
  image_position_y SMALLINT NOT NULL DEFAULT 50 CHECK (image_position_y BETWEEN 0 AND 100),
  link_url        VARCHAR(255) NOT NULL DEFAULT '/automation-solution',
  is_active       BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO automation_pillars
  (number, title, title_th, description, description_th, features, image_url, image_alt, image_alt_th, link_url, sort_order, image_position_x, image_position_y)
VALUES
  ('01', 'HMI & PLC Solutions', 'โซลูชัน HMI และ PLC',
   'Intuitive interfaces and reliable control systems for smarter, more efficient operations.',
   'หน้าจอควบคุมที่ใช้งานง่ายและระบบควบคุมที่เชื่อถือได้ เพื่อการทำงานที่ชาญฉลาดและมีประสิทธิภาพยิ่งขึ้น',
   '[{"label":"HMI","labelTh":"HMI","icon":"monitor"},{"label":"PLC","labelTh":"PLC","icon":"chip"},{"label":"SCADA","labelTh":"SCADA","icon":"dashboard"}]'::jsonb,
   '/images/solutions/hmi-plc.webp',
   'Industrial HMI touchscreen next to PLC controllers',
   'หน้าจอสัมผัส HMI อุตสาหกรรมและตัวควบคุม PLC',
   '/automation-solution', 1, 40, 50),
  ('02', 'Drive & Motion', 'ระบบขับเคลื่อนและมอเตอร์',
   'Precision motion control for higher productivity and optimal performance.',
   'ระบบควบคุมการเคลื่อนที่อย่างแม่นยำ เพื่อผลผลิตที่สูงขึ้นและประสิทธิภาพที่ดีที่สุด',
   '[{"label":"Servo Drive","labelTh":"เซอร์โวไดรฟ์","icon":"servo-drive"},{"label":"Servo Motor","labelTh":"เซอร์โวมอเตอร์","icon":"servo-motor"},{"label":"Motion Control","labelTh":"ระบบควบคุมการเคลื่อนที่","icon":"motion"}]'::jsonb,
   '/images/solutions/drive-motion.webp',
   'Industrial servo drives and a servo motor',
   'เซอร์โวไดรฟ์และเซอร์โวมอเตอร์อุตสาหกรรม',
   '/automation-solution', 2, 58, 50),
  ('03', 'Robotic Solutions', 'โซลูชันหุ่นยนต์อุตสาหกรรม',
   'Flexible and intelligent robots for assembly, handling, and advanced manufacturing.',
   'หุ่นยนต์ที่ยืดหยุ่นและชาญฉลาด สำหรับงานประกอบ งานหยิบจับ และการผลิตขั้นสูง',
   '[{"label":"Industrial Robots","labelTh":"หุ่นยนต์อุตสาหกรรม","icon":"robot-arm"},{"label":"Collaborative Robots","labelTh":"หุ่นยนต์ทำงานร่วมกับคน","icon":"cobot"},{"label":"System Integration","labelTh":"การบูรณาการระบบ","icon":"gear"}]'::jsonb,
   '/images/solutions/robotics.webp',
   'White industrial robot arm in a modern factory',
   'แขนหุ่นยนต์อุตสาหกรรมสีขาวในโรงงานทันสมัย',
   '/automation-solution', 3, 38, 50),
  ('04', 'Smart Factory', 'โรงงานอัจฉริยะ',
   'Connected technologies for real-time data, greater visibility, and a smarter production floor.',
   'เทคโนโลยีที่เชื่อมต่อถึงกัน เพื่อข้อมูลแบบเรียลไทม์ มองเห็นภาพรวมชัดเจน และไลน์ผลิตที่ชาญฉลาดยิ่งขึ้น',
   '[{"label":"IoT & IIoT","labelTh":"IoT และ IIoT","icon":"cloud"},{"label":"Data Analytics","labelTh":"การวิเคราะห์ข้อมูล","icon":"database"},{"label":"MES Integration","labelTh":"การเชื่อมต่อ MES","icon":"network-nodes"}]'::jsonb,
   '/images/solutions/smart-factory.webp',
   'Digital dashboard above a connected production line',
   'แดชบอร์ดดิจิทัลเหนือไลน์การผลิตที่เชื่อมต่อกัน',
   '/automation-solution', 4, 82, 50)
;

-- Singleton table (always exactly one row) holding the editable text on
-- the Home page — Hero, the 3 "Our Strength" blocks, and the closing
-- CTA. Every field has an _en and _th variant so the site's EN/TH
-- toggle keeps working once this is edited from the admin.
CREATE TABLE home_content (
  id                     SERIAL PRIMARY KEY,
  hero_meta_en           VARCHAR(255),
  hero_meta_th           VARCHAR(255),
  hero_title_line1_en    VARCHAR(255),
  hero_title_line1_th    VARCHAR(255),
  hero_title_line2_en    VARCHAR(255),
  hero_title_line2_th    VARCHAR(255),
  hero_sub_en            TEXT,
  hero_sub_th            TEXT,
  hero_bg_image          VARCHAR(255),
  strength_eyebrow_en    VARCHAR(255),
  strength_eyebrow_th    VARCHAR(255),
  strength_title_en      VARCHAR(255),
  strength_title_th      VARCHAR(255),
  strength1_title_en     VARCHAR(255),
  strength1_title_th     VARCHAR(255),
  strength1_body_en      TEXT,
  strength1_body_th      TEXT,
  strength2_title_en     VARCHAR(255),
  strength2_title_th     VARCHAR(255),
  strength2_body_en      TEXT,
  strength2_body_th      TEXT,
  strength3_title_en     VARCHAR(255),
  strength3_title_th     VARCHAR(255),
  strength3_body_en      TEXT,
  strength3_body_th      TEXT,
  strength1_cert_image   VARCHAR(255),
  strength2_cert_image   VARCHAR(255),
  strength3_cert_image   VARCHAR(255),
  strength1_brands       VARCHAR(255),
  strength2_brands       VARCHAR(255),
  strength3_brands       VARCHAR(255),
  cta_title_line1_en     VARCHAR(255),
  cta_title_line1_th     VARCHAR(255),
  cta_title_line2_en     VARCHAR(255),
  cta_title_line2_th     VARCHAR(255),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- history_timeline / history_stats / history_org_nodes — the About Us
-- page's Timeline, Statistics and Organization Structure sections.
-- Managed from Admin > Edit > About Us (tabs). Each row has _en/_th
-- text, an is_active flag and a sort_order; org nodes use parent_id
-- to form the chart (NULL = top level).
-- ============================================================
CREATE TABLE history_timeline (
  id              SERIAL PRIMARY KEY,
  year_en         VARCHAR(100) NOT NULL,
  year_th         VARCHAR(100),
  title_en        VARCHAR(255) NOT NULL,
  title_th        VARCHAR(255),
  description_en  TEXT,
  description_th  TEXT,
  image_url       VARCHAR(255),
  is_active       BOOLEAN NOT NULL DEFAULT true,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE history_stats (
  id          SERIAL PRIMARY KEY,
  label_en    VARCHAR(150) NOT NULL,
  label_th    VARCHAR(150),
  value       VARCHAR(50) NOT NULL,
  unit_en     VARCHAR(30),
  unit_th     VARCHAR(30),
  icon        VARCHAR(255), -- migration 053: built-in icon key or uploaded image path
  is_active   BOOLEAN NOT NULL DEFAULT true,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- parent_id NULL = top-level node. ON DELETE RESTRICT: a node that still
-- has children can't be removed by accident (the admin API also checks).
CREATE TABLE history_org_nodes (
  id          SERIAL PRIMARY KEY,
  parent_id   INTEGER REFERENCES history_org_nodes(id) ON DELETE RESTRICT,
  name_en     VARCHAR(150) NOT NULL,
  name_th     VARCHAR(150),
  person_en   VARCHAR(150),
  person_th   VARCHAR(150),
  image_url   VARCHAR(255),
  is_active   BOOLEAN NOT NULL DEFAULT true,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_history_org_nodes_parent ON history_org_nodes(parent_id);

-- ============================================================
-- about_content / products_page_content / contacts_page_content —
-- same singleton, per-field _en/_th pattern as home_content, for
-- the About Us, Products, and Contact Us pages. Managed from
-- Admin Header > Edit > (About Us / Products / Contact Us).
-- ============================================================
CREATE TABLE about_content (
  id                  SERIAL PRIMARY KEY,
  hero_meta_en        VARCHAR(255),
  hero_meta_th        VARCHAR(255),
  hero_title_en       VARCHAR(255),
  hero_title_th       VARCHAR(255),
  hero_sub_en         TEXT,
  hero_sub_th         TEXT,
  intro_eyebrow_en    VARCHAR(255),
  intro_eyebrow_th    VARCHAR(255),
  intro_title_en      VARCHAR(255),
  intro_title_th      VARCHAR(255),
  intro_lede_en       TEXT,
  intro_lede_th       TEXT,
  intro_body_en       TEXT,
  intro_body_th       TEXT,
  hero_bg_image       VARCHAR(255), -- migration 044
  intro_image         VARCHAR(255), -- migration 045
  -- "Why TRISAK Group" section (migration 051); reasons/steps = JSON
  -- [{icon,title_en,title_th,body_en,body_th}]
  why_title_en         VARCHAR(255),
  why_title_th         VARCHAR(255),
  why_lede_en          TEXT,
  why_lede_th          TEXT,
  why_process_title_en VARCHAR(255),
  why_process_title_th VARCHAR(255),
  why_reasons          TEXT,
  why_steps            TEXT,
  why_bg_image         VARCHAR(255),
  -- "Our Business Fields" section (migration 062); fields = JSON
  -- [{icon,title_en,title_th,body_en,body_th,image}]
  biz_title_en         VARCHAR(255),
  biz_title_th         VARCHAR(255),
  biz_lede_en          TEXT,
  biz_lede_th          TEXT,
  biz_fields           TEXT,
  -- "Our Experience" banner + "Partners & Brands" heading (migration 052)
  exp_eyebrow_en       VARCHAR(255),
  exp_eyebrow_th       VARCHAR(255),
  exp_title_en         VARCHAR(255),
  exp_title_th         VARCHAR(255),
  exp_lede_en          TEXT,
  exp_lede_th          TEXT,
  exp_image            VARCHAR(255),
  exp_images           TEXT,
  exp_slides           TEXT,         -- migration 063: Our Experience slides (JSON)
  partners_eyebrow_en  VARCHAR(255),
  partners_eyebrow_th  VARCHAR(255),
  partners_title_en    VARCHAR(255),
  partners_title_th    VARCHAR(255),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products_page_content (
  id                    SERIAL PRIMARY KEY,
  hero_meta_en          VARCHAR(255),
  hero_meta_th          VARCHAR(255),
  hero_title_en         VARCHAR(255),
  hero_title_th         VARCHAR(255),
  hero_sub_en           TEXT,
  hero_sub_th           TEXT,
  hero_bg_image         VARCHAR(255),
  hero_bg_images        JSONB NOT NULL DEFAULT '[]'::jsonb,
  brands_eyebrow_en     VARCHAR(255),
  brands_eyebrow_th     VARCHAR(255),
  categories_eyebrow_en VARCHAR(255),
  categories_eyebrow_th VARCHAR(255),
  cta_title_en          VARCHAR(255),
  cta_title_th          VARCHAR(255),
  hero_accent_en        VARCHAR(255),
  hero_accent_th        VARCHAR(255),
  hero_product_image    VARCHAR(255),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE contacts_page_content (
  id                      SERIAL PRIMARY KEY,
  hero_meta_en            VARCHAR(255),
  hero_meta_th            VARCHAR(255),
  hero_title_en           VARCHAR(255),
  hero_title_th           VARCHAR(255),
  hero_sub_en             TEXT,
  hero_sub_th             TEXT,
  hero_bg_image           VARCHAR(255),
  info_eyebrow_en         VARCHAR(255),
  info_eyebrow_th         VARCHAR(255),
  info_title_en           VARCHAR(255),
  info_title_th           VARCHAR(255),
  head_office_label_en    VARCHAR(255),
  head_office_label_th    VARCHAR(255),
  head_office_address_en  TEXT,
  head_office_address_th  TEXT,
  head_office_phone       VARCHAR(50),
  head_office_email       VARCHAR(150),
  warehouse_label_en      VARCHAR(255),
  warehouse_label_th      VARCHAR(255),
  warehouse_address_en    TEXT,
  warehouse_address_th    TEXT,
  warehouse_phone         VARCHAR(50),
  warehouse_email         VARCHAR(150),
  map_eyebrow_en          VARCHAR(255),
  map_eyebrow_th          VARCHAR(255),
  map_title_en            VARCHAR(255),
  map_title_th            VARCHAR(255),
  head_office_map         TEXT,
  head_office_map_link    VARCHAR(500),
  warehouse_map           TEXT,
  warehouse_map_link      VARCHAR(500),
  line_id                 VARCHAR(100),
  line_url                VARCHAR(500),
  office_hours_en         TEXT,
  office_hours_th         TEXT,
  line_qr_image           VARCHAR(255),
  support_phone           VARCHAR(50),
  support_email           VARCHAR(150),
  accounting_phone        VARCHAR(50),
  accounting_email        VARCHAR(150),
  company_name_en         VARCHAR(255),
  company_name_th         VARCHAR(255),
  tax_id                  VARCHAR(30),
  vendor_docs             TEXT,
  faq                     TEXT,
  head_office_photo       VARCHAR(255),
  warehouse_photo         VARCHAR(255),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- career_jobs — Career page open positions, managed from Admin >
-- ตำแหน่งงาน (/admin/career). Bilingual columns; lists are JSON { en, th }.
-- ============================================================
CREATE TABLE career_jobs (
  id                SERIAL PRIMARY KEY,
  title_en          VARCHAR(200),
  title_th          VARCHAR(200),
  location_en       VARCHAR(200),
  location_th       VARCHAR(200),
  salary_en         VARCHAR(100),
  salary_th         VARCHAR(100),
  job_type_en       VARCHAR(100),
  job_type_th       VARCHAR(100),
  summary_en        TEXT,
  summary_th        TEXT,
  responsibilities  JSONB NOT NULL DEFAULT '[]'::jsonb,
  requirements      JSONB NOT NULL DEFAULT '[]'::jsonb,
  benefits          JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active         BOOLEAN NOT NULL DEFAULT true,
  sort_order        INTEGER NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO career_jobs
  (title_en, title_th, location_en, location_th, salary_en, salary_th, job_type_en, job_type_th,
   summary_en, summary_th, responsibilities, requirements, benefits, is_active, sort_order)
SELECT * FROM (VALUES
  ('Sales Engineer', 'วิศวกรฝ่ายขาย (Sales Engineer)', 'Bangkok', 'กรุงเทพมหานคร', '25,000 – 40,000 THB', '25,000 – 40,000 บาท', 'Full-time', 'งานประจำ', 'Present automation solutions and industrial equipment to factory customers, look after existing accounts and grow new ones, and work with our engineering team to build proposals that fit each customer''s needs.', 'นำเสนอโซลูชันระบบอัตโนมัติและอุปกรณ์อุตสาหกรรมให้ลูกค้าในกลุ่มโรงงาน ดูแลลูกค้าเดิมและขยายฐานลูกค้าใหม่ ทำงานร่วมกับทีมวิศวกรเพื่อออกแบบข้อเสนอที่ตรงความต้องการ พร้อมติดตามยอดขายตามเป้าหมาย',
   '[{"en":"Present products and solutions to industrial customers","th":"นำเสนอสินค้าและโซลูชันให้ลูกค้ากลุ่มโรงงานอุตสาหกรรม"},{"en":"Manage existing accounts and develop new customers in your territory","th":"ดูแลลูกค้าเดิมและหาลูกค้ารายใหม่ตามพื้นที่ที่รับผิดชอบ"},{"en":"Prepare quotations and follow up orders through to closing","th":"จัดทำใบเสนอราคาและติดตามการสั่งซื้อจนปิดการขาย"},{"en":"Coordinate with engineers on technical proposals","th":"ประสานงานกับทีมวิศวกรเพื่อออกแบบข้อเสนอทางเทคนิค"},{"en":"Report monthly sales and plans to management","th":"รายงานยอดขายและแผนงานประจำเดือนต่อผู้บังคับบัญชา"}]'::jsonb,
   '[{"en":"Bachelor''s degree in Electrical, Mechanical, Industrial Engineering or a related field","th":"ปริญญาตรี วิศวกรรมไฟฟ้า เครื่องกล อุตสาหการ หรือสาขาที่เกี่ยวข้อง"},{"en":"1+ year of technical sales experience (new graduates welcome)","th":"มีประสบการณ์ด้านงานขายเชิงเทคนิค 1 ปีขึ้นไป (ยินดีรับนักศึกษาจบใหม่)"},{"en":"Good communication and presentation skills","th":"มีทักษะการสื่อสารและการนำเสนอที่ดี"},{"en":"Driving license; able to travel to customers upcountry","th":"มีใบขับขี่รถยนต์ และสามารถเดินทางไปพบลูกค้าต่างจังหวัดได้"},{"en":"Working English is a plus","th":"ใช้ภาษาอังกฤษในการสื่อสารได้ จะพิจารณาเป็นพิเศษ"}]'::jsonb,
   '[{"en":"Social security","th":"ประกันสังคม"},{"en":"Group health and accident insurance","th":"ประกันสุขภาพกลุ่มและประกันอุบัติเหตุ"},{"en":"Annual bonus based on company performance","th":"โบนัสประจำปีตามผลประกอบการ"},{"en":"Annual salary review","th":"ปรับเงินเดือนประจำปี"},{"en":"Provident fund","th":"กองทุนสำรองเลี้ยงชีพ"},{"en":"Annual paid leave","th":"วันหยุดพักร้อนประจำปี"},{"en":"Company uniform","th":"ชุดยูนิฟอร์มพนักงาน"},{"en":"Training and skill development","th":"งานอบรมพัฒนาทักษะ"},{"en":"Sales commission","th":"ค่าคอมมิชชัน"},{"en":"Fuel and phone allowance","th":"ค่าน้ำมันและค่าโทรศัพท์"}]'::jsonb,
   true, 1),
  ('Automation Engineer', 'วิศวกรระบบอัตโนมัติ (Automation Engineer)', 'Samut Prakan', 'สมุทรปราการ', '30,000 – 45,000 THB', '30,000 – 45,000 บาท', 'Full-time', 'งานประจำ', 'Design, program and install PLC, HMI and SCADA control systems for customers'' production lines, commission them on site, solve problems and hand over with complete documentation.', 'ออกแบบ เขียนโปรแกรม และติดตั้งระบบควบคุมอัตโนมัติด้วย PLC, HMI และ SCADA สำหรับสายการผลิตของลูกค้า ทดสอบระบบหน้างาน แก้ไขปัญหา และส่งมอบงานพร้อมเอกสารครบถ้วน',
   '[{"en":"Design electrical control and automation systems to customer requirements","th":"ออกแบบระบบควบคุมไฟฟ้าและระบบอัตโนมัติตามความต้องการของลูกค้า"},{"en":"Program PLC, HMI and SCADA","th":"เขียนโปรแกรม PLC, HMI และ SCADA"},{"en":"Install, test and commission systems on site","th":"ติดตั้ง ทดสอบ และ Commissioning ระบบที่หน้างาน"},{"en":"Troubleshoot technical issues and advise customers","th":"แก้ไขปัญหาทางเทคนิคและให้คำแนะนำแก่ลูกค้า"},{"en":"Prepare electrical drawings and user manuals","th":"จัดทำเอกสารแบบไฟฟ้าและคู่มือการใช้งานระบบ"}]'::jsonb,
   '[{"en":"Bachelor''s degree in Electrical, Mechatronics Engineering or a related field","th":"ปริญญาตรี วิศวกรรมไฟฟ้า เมคคาทรอนิกส์ หรือสาขาที่เกี่ยวข้อง"},{"en":"2+ years of PLC programming experience","th":"มีประสบการณ์เขียนโปรแกรม PLC 2 ปีขึ้นไป"},{"en":"Able to read and draw electrical diagrams (AutoCAD or EPLAN)","th":"อ่านและเขียนแบบไฟฟ้าได้ ใช้ AutoCAD หรือ EPLAN ได้"},{"en":"Able to work on customer sites","th":"สามารถเดินทางไปปฏิบัติงานที่หน้างานลูกค้าได้"},{"en":"Professional engineering license is a plus","th":"มีใบอนุญาตประกอบวิชาชีพวิศวกรรม (กว.) จะพิจารณาเป็นพิเศษ"}]'::jsonb,
   '[{"en":"Social security","th":"ประกันสังคม"},{"en":"Group health and accident insurance","th":"ประกันสุขภาพกลุ่มและประกันอุบัติเหตุ"},{"en":"Annual bonus based on company performance","th":"โบนัสประจำปีตามผลประกอบการ"},{"en":"Annual salary review","th":"ปรับเงินเดือนประจำปี"},{"en":"Provident fund","th":"กองทุนสำรองเลี้ยงชีพ"},{"en":"Annual paid leave","th":"วันหยุดพักร้อนประจำปี"},{"en":"Company uniform","th":"ชุดยูนิฟอร์มพนักงาน"},{"en":"Training and skill development","th":"งานอบรมพัฒนาทักษะ"},{"en":"On-site allowance","th":"เบี้ยเลี้ยงออกหน้างาน"}]'::jsonb,
   true, 2),
  ('Service Technician', 'ช่างเทคนิคบริการ (Service Technician)', 'Chonburi', 'ชลบุรี', '18,000 – 25,000 THB', '18,000 – 25,000 บาท', 'Full-time', 'งานประจำ', 'Install, repair and carry out preventive maintenance on machines and equipment at customer sites, finding the root cause of problems quickly so customers'' production lines keep running.', 'ติดตั้ง ซ่อมบำรุง และบำรุงรักษาเชิงป้องกันเครื่องจักรและอุปกรณ์ที่หน้างานลูกค้า ตรวจหาสาเหตุของปัญหาและแก้ไขอย่างรวดเร็ว เพื่อให้สายการผลิตของลูกค้าทำงานต่อเนื่อง',
   '[{"en":"Install and test equipment at customer sites","th":"ติดตั้งและทดสอบอุปกรณ์ที่หน้างานลูกค้า"},{"en":"Repair and troubleshoot machines on request","th":"ซ่อมบำรุงและแก้ไขปัญหาเครื่องจักรตามที่ได้รับแจ้ง"},{"en":"Carry out preventive maintenance plans","th":"ทำแผนบำรุงรักษาเชิงป้องกัน (Preventive Maintenance)"},{"en":"Record service reports and spare parts used","th":"บันทึกรายงานการบริการและอะไหล่ที่ใช้"},{"en":"Give customers basic operating guidance","th":"ให้คำแนะนำการใช้งานอุปกรณ์เบื้องต้นแก่ลูกค้า"}]'::jsonb,
   '[{"en":"Vocational diploma or higher in Electrical, Electronics or Mechanical","th":"ปวส. ขึ้นไป สาขาไฟฟ้า อิเล็กทรอนิกส์ หรือเครื่องกล"},{"en":"1+ year of maintenance experience","th":"มีประสบการณ์ด้านงานซ่อมบำรุง 1 ปีขึ้นไป"},{"en":"Able to read basic electrical diagrams","th":"อ่านแบบไฟฟ้าเบื้องต้นได้"},{"en":"Driving license","th":"มีใบขับขี่รถยนต์"},{"en":"Hard-working, patient and a good team player","th":"ขยัน อดทน และทำงานเป็นทีมได้ดี"}]'::jsonb,
   '[{"en":"Social security","th":"ประกันสังคม"},{"en":"Group health and accident insurance","th":"ประกันสุขภาพกลุ่มและประกันอุบัติเหตุ"},{"en":"Annual bonus based on company performance","th":"โบนัสประจำปีตามผลประกอบการ"},{"en":"Annual salary review","th":"ปรับเงินเดือนประจำปี"},{"en":"Provident fund","th":"กองทุนสำรองเลี้ยงชีพ"},{"en":"Annual paid leave","th":"วันหยุดพักร้อนประจำปี"},{"en":"Company uniform","th":"ชุดยูนิฟอร์มพนักงาน"},{"en":"Training and skill development","th":"งานอบรมพัฒนาทักษะ"},{"en":"Overtime pay","th":"ค่าล่วงเวลา"},{"en":"On-site allowance","th":"เบี้ยเลี้ยงออกหน้างาน"}]'::jsonb,
   true, 3),
  ('Purchasing Officer', 'เจ้าหน้าที่จัดซื้อ (Purchasing Officer)', 'Bangkok', 'กรุงเทพมหานคร', '20,000 – 28,000 THB', '20,000 – 28,000 บาท', 'Full-time', 'งานประจำ', 'Source and purchase goods, equipment and materials from local and overseas suppliers, compare prices and terms, follow up deliveries and keep the supplier database up to date.', 'จัดหาและสั่งซื้อสินค้า อุปกรณ์ และวัตถุดิบจากผู้ขายทั้งในและต่างประเทศ เปรียบเทียบราคาและเงื่อนไข ติดตามการส่งมอบให้ตรงเวลา และดูแลฐานข้อมูลผู้ขายให้เป็นปัจจุบัน',
   '[{"en":"Prepare purchase requisitions and purchase orders","th":"จัดทำใบขอซื้อและใบสั่งซื้อตามความต้องการของฝ่ายต่าง ๆ"},{"en":"Source and compare quotes from multiple suppliers","th":"สรรหาและเปรียบเทียบราคาจากผู้ขายหลายราย"},{"en":"Follow up deliveries and coordinate imports","th":"ติดตามการส่งมอบสินค้าและประสานงานนำเข้า"},{"en":"Maintain the supplier database","th":"ดูแลและปรับปรุงฐานข้อมูลผู้ขาย"},{"en":"Evaluate supplier performance regularly","th":"ประเมินผลการทำงานของผู้ขายเป็นประจำ"}]'::jsonb,
   '[{"en":"Bachelor''s degree in Business Administration, Logistics or a related field","th":"ปริญญาตรี สาขาบริหารธุรกิจ โลจิสติกส์ หรือสาขาที่เกี่ยวข้อง"},{"en":"1+ year of purchasing experience","th":"มีประสบการณ์ด้านงานจัดซื้อ 1 ปีขึ้นไป"},{"en":"Proficient in Microsoft Office and ERP systems","th":"ใช้ Microsoft Office และระบบ ERP ได้"},{"en":"Good English communication","th":"สื่อสารภาษาอังกฤษได้ดี"},{"en":"Strong negotiation skills and attention to detail","th":"มีทักษะการเจรจาต่อรอง ละเอียดรอบคอบ"}]'::jsonb,
   '[{"en":"Social security","th":"ประกันสังคม"},{"en":"Group health and accident insurance","th":"ประกันสุขภาพกลุ่มและประกันอุบัติเหตุ"},{"en":"Annual bonus based on company performance","th":"โบนัสประจำปีตามผลประกอบการ"},{"en":"Annual salary review","th":"ปรับเงินเดือนประจำปี"},{"en":"Provident fund","th":"กองทุนสำรองเลี้ยงชีพ"},{"en":"Annual paid leave","th":"วันหยุดพักร้อนประจำปี"},{"en":"Company uniform","th":"ชุดยูนิฟอร์มพนักงาน"},{"en":"Training and skill development","th":"งานอบรมพัฒนาทักษะ"}]'::jsonb,
   true, 4)
) AS seed
WHERE NOT EXISTS (SELECT 1 FROM career_jobs);

-- ============================================================
-- career_applications — applications from the Career page popup, listed
-- in Admin > ตำแหน่งงาน > คำขอสมัครงาน. Résumés live in server/private/resumes
-- (never publicly served).
-- ============================================================
CREATE TABLE career_applications (
  id            SERIAL PRIMARY KEY,
  job_id        INTEGER REFERENCES career_jobs(id) ON DELETE SET NULL,
  job_title     VARCHAR(200),
  full_name     VARCHAR(150) NOT NULL,
  phone         VARCHAR(50)  NOT NULL,
  email         VARCHAR(150) NOT NULL,
  message       TEXT,
  resume_file   VARCHAR(100),
  resume_name   VARCHAR(200),
  resume_size   INTEGER,
  status        VARCHAR(20)  NOT NULL DEFAULT 'new',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS career_applications_created_idx ON career_applications (created_at DESC);
CREATE INDEX IF NOT EXISTS career_applications_job_idx ON career_applications (job_id);

-- ============================================================
-- career_page_content — Career page "How to Apply" steps (JSON list of
-- { en, th }) and HR contact, managed from Admin > Edit > Career.
-- ============================================================
CREATE TABLE career_page_content (
  id           SERIAL PRIMARY KEY,
  hero_meta_en  VARCHAR(255),
  hero_meta_th  VARCHAR(255),
  hero_title_en VARCHAR(255),
  hero_title_th VARCHAR(255),
  hero_sub_en   TEXT,
  hero_sub_th   TEXT,
  hero_bg_image VARCHAR(255),
  apply_steps  JSONB NOT NULL DEFAULT '[]'::jsonb,
  hr_name_en   VARCHAR(255),
  hr_name_th   VARCHAR(255),
  hr_phone     VARCHAR(50),
  hr_email     VARCHAR(150),
  hr_line_id   VARCHAR(100),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO career_page_content (apply_steps) VALUES ('[
  {"en": "Send your resume by email to Human Resources, stating the position you are applying for.", "th": "ส่งใบสมัครและเรซูเม่ทางอีเมลถึงฝ่ายบุคคล โดยระบุตำแหน่งที่ต้องการสมัคร"},
  {"en": "Attach copies of your education certificates and a recent photo.", "th": "แนบสำเนาวุฒิการศึกษาและรูปถ่ายปัจจุบัน"},
  {"en": "Human Resources will contact shortlisted applicants to arrange an interview.", "th": "ฝ่ายบุคคลจะติดต่อกลับผู้ที่ผ่านการคัดเลือกเพื่อนัดหมายสัมภาษณ์"}
]'::jsonb);

-- ============================================================
-- footer_content — footer-specific copy (tagline, bottom legal
-- lines), managed from Admin Sidebar > Edit > Footer. The footer's
-- head office / warehouse contact block deliberately reuses
-- contacts_page_content instead of duplicating those fields.
-- ============================================================
CREATE TABLE footer_content (
  id                   SERIAL PRIMARY KEY,
  tagline_en           VARCHAR(255),
  tagline_th           VARCHAR(255),
  rights_en            VARCHAR(255),
  rights_th            VARCHAR(255),
  authorized_line_en   VARCHAR(255),
  authorized_line_th   VARCHAR(255),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- automation_solution_page_content — hero-only content for the
-- Automation Solution page (the "solution blocks" underneath the
-- hero live in the `solutions` table above and are managed from
-- the same admin page). Same singleton _en/_th pattern as the
-- other page-content tables.
-- ============================================================
CREATE TABLE automation_solution_page_content (
  id             SERIAL PRIMARY KEY,
  hero_meta_en   VARCHAR(255),
  hero_meta_th   VARCHAR(255),
  hero_title_en  VARCHAR(255),
  hero_title_th  VARCHAR(255),
  hero_sub_en    TEXT,
  hero_sub_th    TEXT,
  hero_bg_image  VARCHAR(255),
  -- "Our Engineering Process" (migration 050); steps = JSON [{icon,label_en,label_th,desc_en,desc_th}]
  process_title_en VARCHAR(255),
  process_title_th VARCHAR(255),
  process_lede_en  TEXT,
  process_lede_th  TEXT,
  process_steps    TEXT,
  -- all-work page (/projects) hero photo (migration 073)
  work_hero_image    VARCHAR(255),
  work_hero_position VARCHAR(20),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- site_settings — sitewide, non-page-specific assets managed from
-- Admin > Settings > Website: header logo, footer logo, favicon.
-- Single row, same pattern as home_content. NULL means "no custom
-- image set" — the frontend falls back to its built-in text mark
-- (Header/Footer) or the browser's default icon (favicon).
-- ============================================================
CREATE TABLE site_settings (
  id                SERIAL PRIMARY KEY,
  header_logo_url   VARCHAR(255),
  footer_logo_url   VARCHAR(255),
  favicon_url       VARCHAR(255),
  header_visible    BOOLEAN NOT NULL DEFAULT TRUE,
  glass_buttons     BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_settings (header_logo_url, footer_logo_url, favicon_url)
VALUES (NULL, NULL, NULL);

-- ============================================================
-- menu_items — Header and Footer navigation, managed from
-- Admin > Menu. "location" separates the two groups; each item has
-- a bilingual label, a URL (internal path or external link),
-- an active/inactive flag, and a sort_order used for both display
-- and the admin's drag-and-drop reordering.
-- ============================================================
CREATE TABLE menu_items (
  id           SERIAL PRIMARY KEY,
  location     VARCHAR(20) NOT NULL CHECK (location IN ('header', 'footer')),
  label_en     VARCHAR(150) NOT NULL,
  label_th     VARCHAR(150) NOT NULL,
  url          VARCHAR(255) NOT NULL,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  sort_order   INTEGER NOT NULL DEFAULT 0,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO menu_items (location, label_en, label_th, url, sort_order) VALUES
  ('header', 'Home', 'หน้าแรก', '/', 1),
  ('header', 'About Us', 'เกี่ยวกับเรา', '/aboutus', 2),
  ('header', 'Products', 'สินค้า', '/products', 3),
  ('header', 'Automation Solution', 'โซลูชันระบบอัตโนมัติ', '/automation-solution', 4),
  ('header', 'Contacts', 'ติดต่อเรา', '/contacts', 5),
  ('footer', 'Home', 'หน้าแรก', '/', 1),
  ('footer', 'About Us', 'เกี่ยวกับเรา', '/aboutus', 2),
  ('footer', 'Products', 'สินค้า', '/products', 3),
  ('footer', 'Automation Solution', 'โซลูชันระบบอัตโนมัติ', '/automation-solution', 4),
  ('footer', 'Contacts', 'ติดต่อเรา', '/contacts', 5);

-- ============================================================
-- popup_settings — the single site-wide welcome pop-up shown on
-- the Home page, managed from Admin > Settings > Pop-up. Image
-- only (no text/buttons/links), one row, toggled on/off.
-- ============================================================
CREATE TABLE popup_settings (
  id          SERIAL PRIMARY KEY,
  image_url   VARCHAR(500),
  is_active   BOOLEAN NOT NULL DEFAULT false,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- contact_requests — submissions from the public Contact Us form,
-- managed from Admin > Contact Requests.
CREATE TABLE contact_requests (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(150) NOT NULL,
  company        VARCHAR(150),
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(50),
  interested_in  VARCHAR(50),
  message        TEXT,
  -- optional attachment (private file; see migration 048)
  attachment_file  VARCHAR(255),
  attachment_name  VARCHAR(255),
  attachment_size  INTEGER,
  status         VARCHAR(20) NOT NULL DEFAULT 'new'
                   CHECK (status IN ('new', 'in_progress', 'completed')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- activity_log — feeds the Admin Dashboard's "Recent Activity" list.
-- Written to from adminController/homeContentController/
-- siteSettingsController whenever an admin makes a change.
-- ============================================================
CREATE TABLE activity_log (
  id           SERIAL PRIMARY KEY,
  action_type  VARCHAR(50) NOT NULL,
  description  VARCHAR(255) NOT NULL,
  actor        VARCHAR(120), -- who made the change (migration 054)
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- admin_users — per-person admin accounts (migration 054).
-- superadmin = can manage users; admin = everything else. Passwords are
-- scrypt hashes (src/utils/password.js). While this table is empty, the
-- first sign-in with ADMIN_PASSWORD creates the first superadmin.
-- ============================================================
CREATE TABLE admin_users (
  id             SERIAL PRIMARY KEY,
  username       VARCHAR(60)  NOT NULL UNIQUE,
  display_name   VARCHAR(120),
  email          VARCHAR(150),
  password_hash  VARCHAR(255) NOT NULL,
  role           VARCHAR(20)  NOT NULL DEFAULT 'admin' CHECK (role IN ('superadmin', 'admin')),
  is_active      BOOLEAN      NOT NULL DEFAULT true,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_admin_users_email ON admin_users (lower(email)) WHERE email IS NOT NULL;

CREATE INDEX idx_activity_log_created_at ON activity_log (created_at DESC);
CREATE INDEX idx_contact_requests_status ON contact_requests (status);
CREATE INDEX idx_contact_requests_created_at ON contact_requests (created_at DESC);

-- ============================================================
-- Seed data
-- ============================================================

INSERT INTO brands (name, slug, sort_order) VALUES
  ('OMRON', 'omron', 1),
  ('YASKAWA', 'yaskawa', 2),
  ('NITTO', 'nitto', 3);

INSERT INTO categories (name, slug, sort_order) VALUES
  ('PLC & HMI', 'plc-hmi', 1),
  ('Inverter', 'inverter', 2),
  ('Servo & Motion', 'servo-motion', 3),
  ('Industrial Robot', 'industrial-robot', 4),
  ('Sensors', 'sensors', 5),
  ('Safety', 'safety', 6),
  ('I/O & Industrial PC', 'io-industrial-pc', 7),
  ('Electrical Components', 'electrical-components', 8),
  ('Enclosures', 'enclosures', 9);

UPDATE categories SET icon_key = slug;

INSERT INTO solutions (name, slug, summary, services, benefits, sort_order) VALUES
(
  'HMI & PLC Solutions', 'hmi-plc-solutions',
  'Control system design and integration built around industrial PLC and HMI platforms.',
  ARRAY['System architecture & panel design', 'PLC / HMI programming', 'SCADA integration', 'Commissioning & on-site support'],
  ARRAY['Faster changeovers', 'Centralised visibility of the line', 'Lower long-term maintenance cost'],
  1
),
(
  'Drive & Motion Control', 'drive-motion-control',
  'Precision drive and motion engineering for demanding production processes.',
  ARRAY['Inverter & servo sizing', 'Motion sequencing & tuning', 'Retrofits of legacy drive systems', 'Preventive maintenance'],
  ARRAY['Higher process accuracy', 'Reduced energy consumption', 'Extended equipment lifespan'],
  2
),
(
  'Robotic Solutions', 'robotic-solutions',
  'Robotic cell design and integration for handling, assembly, and process automation.',
  ARRAY['Cell layout & simulation', 'Robot programming & integration', 'End-of-arm tooling', 'Safety system design'],
  ARRAY['Consistent product quality', 'Reduced labour dependency', 'Scalable production capacity'],
  3
),
(
  'Smart Factory', 'smart-factory',
  'Connected-factory solutions that bring data, control, and visibility onto one platform.',
  ARRAY['IIoT & data acquisition', 'Production monitoring dashboards', 'System integration across lines', 'Digital transformation roadmap'],
  ARRAY['Real-time production insight', 'Data-driven decision making', 'A foundation for future scale-up'],
  4
);

-- image_url is left blank in seed data (no bundled asset) — the slider
-- falls back to a plain overlay color until an image is uploaded per
-- industry from Admin > Industries. Thai name/description are filled in
-- here (matching the site's existing Thai translations) so the slider
-- has real Thai content out of the box, not just the English fallback.
INSERT INTO industries (number, name, name_th, overlay_color, description, description_th, sort_order) VALUES
  ('01', 'Manufacturing', 'อุตสาหกรรมการผลิต', '#0f2f5f',
    'Factory automation' || chr(10) || 'Process control' || chr(10) || 'Robotics integration',
    'ระบบอัตโนมัติในโรงงาน' || chr(10) || 'การควบคุมกระบวนการผลิต' || chr(10) || 'การผสานระบบหุ่นยนต์', 1),
  ('02', 'Automotive', 'ยานยนต์', '#7a1f1f',
    'Assembly lines' || chr(10) || 'Quality inspection' || chr(10) || 'Parts logistics',
    'สายการประกอบ' || chr(10) || 'การตรวจสอบคุณภาพ' || chr(10) || 'โลจิสติกส์ชิ้นส่วน', 2),
  ('03', 'Food & Beverage', 'อาหารและเครื่องดื่ม', '#2f6b3a',
    'Packaging systems' || chr(10) || 'Cold chain monitoring' || chr(10) || 'Hygiene compliance',
    'ระบบบรรจุภัณฑ์' || chr(10) || 'การตรวจสอบห่วงโซ่ความเย็น' || chr(10) || 'มาตรฐานสุขอนามัย', 3),
  ('04', 'Chemical & Petrochemical', 'เคมีและปิโตรเคมี', '#5a3d0f',
    'Process safety' || chr(10) || 'Tank & flow monitoring' || chr(10) || 'Hazardous area equipment',
    'ความปลอดภัยของกระบวนการ' || chr(10) || 'การตรวจสอบถังและการไหล' || chr(10) || 'อุปกรณ์สำหรับพื้นที่อันตราย', 4),
  ('05', 'Pharmaceutical', 'ยาและเวชภัณฑ์', '#1c3f6f',
    'Cleanroom automation' || chr(10) || 'Batch traceability' || chr(10) || 'Regulatory compliance',
    'ระบบอัตโนมัติห้องสะอาด' || chr(10) || 'การตรวจสอบย้อนกลับของแบตช์' || chr(10) || 'การปฏิบัติตามกฎระเบียบ', 5),
  ('06', 'Water & Wastewater', 'ระบบน้ำและบำบัดน้ำเสีย', '#0f5f5a',
    'Treatment plant control' || chr(10) || 'Pump station monitoring' || chr(10) || 'Remote telemetry',
    'การควบคุมโรงบำบัด' || chr(10) || 'การตรวจสอบสถานีสูบน้ำ' || chr(10) || 'ระบบโทรมาตรทางไกล', 6),
  ('07', 'Power & Electrical', 'พลังงานและไฟฟ้า', '#5f4a0f',
    'Substation automation' || chr(10) || 'Energy monitoring' || chr(10) || 'Grid protection',
    'ระบบอัตโนมัติสถานีไฟฟ้าย่อย' || chr(10) || 'การตรวจสอบพลังงาน' || chr(10) || 'การป้องกันโครงข่ายไฟฟ้า', 7),
  ('08', 'Building & Infrastructure', 'อาคารและโครงสร้างพื้นฐาน', '#3f2f5f',
    'HVAC control' || chr(10) || 'Access & security' || chr(10) || 'Facility monitoring',
    'การควบคุมระบบ HVAC' || chr(10) || 'ระบบเข้าออกและความปลอดภัย' || chr(10) || 'การตรวจสอบอาคาร', 8);

INSERT INTO home_content (
  hero_meta_en, hero_meta_th,
  hero_title_line1_en, hero_title_line1_th,
  hero_title_line2_en, hero_title_line2_th,
  hero_sub_en, hero_sub_th,
  strength_eyebrow_en, strength_eyebrow_th, strength_title_en, strength_title_th,
  strength1_title_en, strength1_title_th, strength1_body_en, strength1_body_th,
  strength2_title_en, strength2_title_th, strength2_body_en, strength2_body_th,
  strength3_title_en, strength3_title_th, strength3_body_en, strength3_body_th,
  cta_title_line1_en, cta_title_line1_th,
  cta_title_line2_en, cta_title_line2_th
) VALUES (
  'Authorized Automation Products & Engineering Solutions',
  'ตัวแทนจำหน่ายสินค้าออโตเมชันและผู้ให้บริการโซลูชันวิศวกรรม',
  'Industrial Automation &',
  'ระบบอัตโนมัติทางอุตสาหกรรม &',
  'Engineering Solutions',
  'โซลูชันด้านวิศวกรรม',
  'TRISAK GROUP supplies genuine automation products and delivers engineering solutions built to keep your production running.',
  'TRISAK GROUP จำหน่ายสินค้าออโตเมชันของแท้ พร้อมให้บริการโซลูชันวิศวกรรมที่ออกแบบมาเพื่อให้สายการผลิตของคุณเดินเครื่องได้อย่างต่อเนื่อง',
  'Why TRISAK', 'ทำไมต้อง TRISAK',
  'Our Strength', 'จุดแข็งของเรา',
  'Authorized Distributor', 'ตัวแทนจำหน่ายที่ได้รับการแต่งตั้ง',
  'Genuine automation products sourced directly from OMRON, YASKAWA, and NITTO.',
  'สินค้าออโตเมชันของแท้ นำเข้าโดยตรงจาก OMRON, YASKAWA และ NITTO',
  'Engineering Solution', 'โซลูชันด้านวิศวกรรม',
  'Design, integration, and commissioning built around your process, not off a shelf.',
  'ออกแบบ ติดตั้ง และปรับแต่งระบบให้เหมาะกับกระบวนการผลิตของคุณโดยเฉพาะ ไม่ใช่สินค้าสำเร็จรูป',
  'Technical Support', 'ทีมสนับสนุนด้านเทคนิค',
  'On-site and remote support from engineers who know the equipment first-hand.',
  'ทีมวิศวกรที่รู้จักอุปกรณ์เป็นอย่างดี พร้อมให้บริการทั้งหน้างานและระยะไกล',
  'Ready to Improve', 'พร้อมยกระดับ',
  'Your Automation?', 'ระบบอัตโนมัติของคุณหรือยัง?'
);

-- ---- Demo product catalog: OMRON / PLC & HMI / NX Series ----
INSERT INTO series (brand_id, category_id, name, slug, tagline, description, is_new, sort_order)
SELECT b.id, c.id, 'NX Series', 'nx-series',
       'Next Generation Machine Automation Controller',
       'The NX Series brings machine control, motion, and safety together on a single high-speed backplane.',
       true, 1
FROM brands b, categories c WHERE b.slug = 'omron' AND c.slug = 'plc-hmi';

INSERT INTO products (name, slug, brand_id, category_id, series_id, model, short_description, description, features, is_new, sort_order)
SELECT 'NX1P2', 'omron-nx1p2', b.id, c.id, s.id, 'NX1P2',
       'Machine Automation Controller',
       'NX1P2 is the CPU module of the NX Series, delivering high-performance control with a compact footprint. It integrates motion, I/O, and safety control while supporting EtherCAT for high-speed, deterministic communication across the machine.',
       ARRAY['High Performance', 'Built-in Safety', 'Scalable System', 'Easy Maintenance', 'EtherCAT'],
       true, 1
FROM brands b, categories c, series s
WHERE b.slug = 'omron' AND c.slug = 'plc-hmi' AND s.slug = 'nx-series';

INSERT INTO products (name, slug, brand_id, category_id, series_id, model, short_description, is_new, sort_order)
SELECT 'NX102', 'omron-nx102', b.id, c.id, s.id, 'NX102', 'Machine Automation Controller', false, 2
FROM brands b, categories c, series s WHERE b.slug = 'omron' AND c.slug = 'plc-hmi' AND s.slug = 'nx-series';

INSERT INTO products (name, slug, brand_id, category_id, series_id, model, short_description, is_new, sort_order)
SELECT 'NX701', 'omron-nx701', b.id, c.id, s.id, 'NX701', 'Machine Automation Controller', false, 3
FROM brands b, categories c, series s WHERE b.slug = 'omron' AND c.slug = 'plc-hmi' AND s.slug = 'nx-series';

INSERT INTO products (name, slug, brand_id, category_id, series_id, model, short_description, is_new, sort_order)
SELECT 'NX-ECC201', 'omron-nx-ecc201', b.id, c.id, s.id, 'NX-ECC201', 'EtherCAT Coupler Unit', false, 4
FROM brands b, categories c, series s WHERE b.slug = 'omron' AND c.slug = 'plc-hmi' AND s.slug = 'nx-series';

INSERT INTO products (name, slug, brand_id, category_id, series_id, model, short_description, is_new, sort_order)
SELECT 'NX-AD2203', 'omron-nx-ad2203', b.id, c.id, s.id, 'NX-AD2203', 'Analog Input Unit', false, 5
FROM brands b, categories c, series s WHERE b.slug = 'omron' AND c.slug = 'plc-hmi' AND s.slug = 'nx-series';

-- specs, docs, images, related products for the flagship NX1P2
INSERT INTO product_specs (product_id, label, value, sort_order)
SELECT p.id, spec.label, spec.value, spec.sort_order
FROM products p,
  (VALUES
    ('Program Capacity', '512 KB', 1),
    ('I/O Points', 'Up to 2,048', 2),
    ('Communication', 'EtherCAT, EtherNet/IP', 3),
    ('Motion Control', 'Up to 16 axes', 4),
    ('Operating Temperature', '0 to 55°C', 5),
    ('Safety Rating', 'Category 4, PLe', 6)
  ) AS spec(label, value, sort_order)
WHERE p.slug = 'omron-nx1p2';

-- Seed rows point at file_url '#' (no real upload) purely to demo the
-- product page's Documents tab; the admin document manager only ever
-- creates rows tied to a real uploaded PDF.
INSERT INTO product_documents (product_id, title, document_type, file_name, file_url, mime_type)
SELECT p.id, doc.title, doc.document_type, doc.file_name, doc.file_url, 'application/pdf'
FROM products p,
  (VALUES
    ('Datasheet (PDF)', 'Datasheet', 'datasheet.pdf', '#'),
    ('Catalog (PDF)', 'Catalog', 'catalog.pdf', '#'),
    ('User Manual (PDF)', 'User Manual', 'user-manual.pdf', '#'),
    ('Technical Guide (PDF)', 'Technical Document', 'technical-guide.pdf', '#')
  ) AS doc(title, document_type, file_name, file_url)
WHERE p.slug = 'omron-nx1p2';

INSERT INTO related_products (product_id, related_product_id)
SELECT a.id, b.id
FROM products a, products b
WHERE a.slug = 'omron-nx1p2'
  AND b.slug IN ('omron-nx102', 'omron-nx701', 'omron-nx-ecc201', 'omron-nx-ad2203');

-- About Us page: built-in content, so the public page looks unchanged on a fresh install.
INSERT INTO history_timeline (year_en, year_th, title_en, title_th, description_en, description_th, sort_order)
SELECT * FROM (VALUES
  ('Founding', 'ก่อตั้ง',
   'TRISAK GROUP established', 'ก่อตั้ง TRISAK GROUP',
   'Founded as an authorized distributor of industrial automation products, serving Thailand''s manufacturing sector.',
   'ก่อตั้งขึ้นในฐานะตัวแทนจำหน่ายสินค้าออโตเมชันทางอุตสาหกรรม ให้บริการภาคการผลิตของประเทศไทย', 1),
  ('Expansion', 'ขยายธุรกิจ',
   'Engineering solutions division launched', 'เปิดฝ่ายโซลูชันด้านวิศวกรรม',
   'Grew beyond distribution into system design, integration, and commissioning services.',
   'ขยายธุรกิจจากการจำหน่ายสินค้า สู่บริการออกแบบระบบ ติดตั้ง และทดสอบระบบ', 2),
  ('Partnership', 'พันธมิตร',
   'Authorized partnerships with OMRON, YASKAWA, NITTO', 'ได้รับการแต่งตั้งเป็นตัวแทนจำหน่ายจาก OMRON, YASKAWA, NITTO',
   'Formalized as an authorized distributor for leading global automation brands.',
   'ได้รับการรับรองอย่างเป็นทางการในฐานะตัวแทนจำหน่ายแบรนด์ออโตเมชันชั้นนำระดับโลก', 3),
  ('Today', 'ปัจจุบัน',
   'One-stop automation partner', 'พันธมิตรด้านระบบอัตโนมัติแบบครบวงจร',
   'Combining authorized distribution, engineering solutions, and technical support under one roof.',
   'ผนวกรวมการจำหน่ายสินค้า โซลูชันด้านวิศวกรรม และการสนับสนุนด้านเทคนิคไว้ในที่เดียว', 4)
) AS v(year_en, year_th, title_en, title_th, description_en, description_th, sort_order);

INSERT INTO history_stats (label_en, label_th, value, sort_order)
SELECT * FROM (VALUES
  ('Authorized Brands', 'แบรนด์ที่ได้รับการแต่งตั้ง', '3', 1),
  ('Solution Pillars', 'กลุ่มโซลูชันหลัก', '4', 2),
  ('Industries Served', 'กลุ่มอุตสาหกรรมที่ให้บริการ', '8', 3)
) AS v(label_en, label_th, value, sort_order);

DO $$
DECLARE
  root_id INTEGER;
BEGIN
  IF TRUE THEN
    INSERT INTO history_org_nodes (parent_id, name_en, name_th, sort_order)
    VALUES (NULL, 'TRISAK GROUP', 'TRISAK GROUP', 1)
    RETURNING id INTO root_id;

    INSERT INTO history_org_nodes (parent_id, name_en, name_th, sort_order) VALUES
      (root_id, 'Products Distribution', 'ฝ่ายจำหน่ายสินค้า', 1),
      (root_id, 'Engineering Solutions', 'ฝ่ายโซลูชันวิศวกรรม', 2),
      (root_id, 'Technical Support', 'ฝ่ายสนับสนุนด้านเทคนิค', 3);
  END IF;
END $$;
