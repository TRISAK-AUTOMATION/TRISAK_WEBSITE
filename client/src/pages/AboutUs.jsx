import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { cachedAboutUsData, loadAboutUsData } from "../api/aboutUsData.js";
import WhyTrisak, { localizeIconList } from "../components/WhyTrisak.jsx";
import BusinessFields from "../components/BusinessFields.jsx";
import { expPhotos } from "../components/ExpGallery.jsx";
import AboutUsStory from "../components/AboutUsStory.jsx";
import SectionNav from "../components/SectionNav.jsx";
import { TodaySection, WorkSection, ClosingSection, localizeExpSlides } from "../components/AboutUsSections.jsx";

export const BRANDS = ["OMRON", "YASKAWA", "NITTO"];

// Company Introduction photo when none is uploaded in Admin > About Us.
export const INTRO_IMAGE_DEFAULT = "/images/solutions/smart-factory.webp";

// A stat's unit/suffix attaches directly to symbols ("30+"), but gets a
// space when it's a word ("30 years").
export const unitSep = (unit) => (/^\p{L}/u.test(unit) ? " " : "");

// Partners & Brands: the BRANDS from Admin > Brands (for their logos), in
// BRANDS order. A brand missing from the DB still shows as its name.
const brandRows = (brands) =>
  BRANDS.map(
    (name) =>
      (brands || []).find((b) => b.name?.trim().toUpperCase() === name) || {
        slug: name.toLowerCase(),
        name,
        logo_url: null,
      }
  );

// Logos evenly spaced, normalised to one optical height (see .partner-logos).
// YASKAWA is a flatter wordmark than OMRON, so at the same width it looks smaller.
const LOGO_SCALE = { YASKAWA: 1.16 };

function Cell({ linked, slug, name, children }) {
  return linked ? (
    <Link to={`/products/${slug}`} className="partner-logos__cell" title={name}>
      {children}
    </Link>
  ) : (
    <span className="partner-logos__cell">{children}</span>
  );
}

// `linked={false}`: logos only, not links to the brand pages.
export function PartnerBrands({ brands, linked = true }) {
  return (
    <ul className="partner-logos">
      {brandRows(brands).map((b) => (
        <li key={b.slug}>
          <Cell linked={linked} slug={b.slug} name={b.name}>
            {b.logo_url ? (
              <img
                className="partner-logos__img"
                src={b.logo_url}
                alt={b.name}
                loading="lazy"
                style={LOGO_SCALE[b.name.trim().toUpperCase()] ? { "--logo-scale": LOGO_SCALE[b.name.trim().toUpperCase()] } : undefined}
              />
            ) : (
              <span className="partner-logos__name">{b.name}</span>
            )}
          </Cell>
        </li>
      ))}
    </ul>
  );
}

// shortcut: an entry's brand is guessed from the BRANDS name in its title/description;
// add a brand field to Admin > Timeline if entries ever get misplaced.
const brandOf = (m) => {
  const text = `${m.title} ${m.body || ""}`.toUpperCase();
  const hits = BRANDS.filter((b) => text.includes(b));
  return hits.length === 1 ? hits[0] : null;
};

const yearNum = (y) => {
  const n = parseInt(y, 10);
  return Number.isNaN(n) ? Infinity : n;
};

// Founding year = the earliest numeric year on the timeline (e.g. 1978), or
// null when the timeline has none.
export const foundedYear = (timeline) => {
  const first = Math.min(...timeline.map((m) => yearNum(m.year)));
  return Number.isFinite(first) && first > 1800 ? first : null;
};

// Timeline entries for the scroll story: oldest first, with the brand guessed
// from the text and that brand's logo (shown as a white mark).
export const storyEntries = (items, brands) => {
  const logos = brandRows(brands);
  return items
    .map((m) => {
      const brand = brandOf(m);
      const row = brand && logos.find((l) => l.name.trim().toUpperCase() === brand);
      return { ...m, brand, logo: row?.logo_url || null };
    })
    .sort((a, b) => yearNum(a.year) - yearNum(b.year));
};

export default function AboutUs() {
  const { t, lang } = useLanguage();
  // Timeline / statistics come from the database
  // (Admin → About Us). The built-in translations below are only a safety
  // net for when that request fails, so the page never renders empty.
  // A previous visit (or the header's hover prefetch) may already hold the
  // data; it is shown at once and refreshed in the background.
  const [data, setData] = useState(cachedAboutUsData);
  const pageRef = useRef(null);
  const loaded = data !== null;
  const aboutContent = data?.about ?? null;
  const aboutUsContent = data?.history ?? null;
  const aboutUsFailed = data?.aboutUsFailed ?? false;
  const brands = data?.brands ?? null;

  useEffect(() => {
    let alive = true;
    loadAboutUsData().then((fresh) => {
      if (!alive) return;
      // a failed refresh never replaces good data already on screen
      setData((prev) => (prev && fresh.aboutUsFailed ? prev : fresh));
    });
    return () => {
      alive = false;
    };
  }, []);

  // `${base}_${lang}` with English as the fallback for a blank translation.
  const pick = (row, base) => row[`${base}_${lang}`] || row[`${base}_en`] || "";

  let timeline = [];
  let stats = [];
  if (aboutUsContent) {
    timeline = aboutUsContent.timeline.map((m) => ({
      id: m.id,
      year: pick(m, "year"),
      title: pick(m, "title"),
      body: pick(m, "description"),
      image: m.image_url,
      imagePosition: m.image_position || null,
      products: Array.isArray(m.product_images) ? m.product_images : [],
      archive: m.photo_style === "archive",
      summary: pick(m, "summary"),
      tags: pick(m, "product_tags")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    }));
    stats = aboutUsContent.stats.map((s) => ({
      id: s.id,
      num: s.value,
      unit: pick(s, "unit"),
      label: pick(s, "label"),
      icon: s.icon,
    }));
  } else if (aboutUsFailed) {
    timeline = t("aboutUs.milestones").map((m) => ({ id: m.title, ...m, body: m.body, image: null }));
    stats = t("aboutUs.stats").map((s) => ({ id: s.label, num: s.num, unit: "", label: s.label }));
  }

  // Reads `${field}_${lang}` from the admin-editable about_content
  // row, falling back to the built-in translation if the DB row
  // isn't loaded yet (or hasn't been edited from its default).
  const ac = (field, fallback) => {
    if (!aboutContent) return fallback;
    const value = aboutContent[`${field}_${lang}`];
    return value || fallback;
  };

  // the intro facts only show when the timeline actually has a founding year
  const founded = foundedYear(timeline);
  const yearsActive = founded ? new Date().getFullYear() - founded : null;

  return (
    <div className="history-page" ref={pageRef}>
      <SectionNav rootRef={pageRef} labels={t("aboutUs.sectionNav")} />
      <AboutUsStory
        photo={loaded ? aboutContent?.intro_image || INTRO_IMAGE_DEFAULT : null}
        title={ac("intro_title", t("aboutUs.introTitle"))}
        entries={storyEntries(timeline, brands)}
        labels={t("aboutUs.story")}
      />

      {/* The rest waits for the data: no built-in placeholder copy or default
          photos flashing in, and nothing below competes with the opening
          photo while it loads (the story already fills the screen). */}
      {loaded && (
        <>
          <TodaySection
            eyebrow={t("aboutUs.todayEyebrow")}
            years={yearsActive}
            yearsLabel={t("aboutUs.factYears")}
            body={ac("intro_body", t("aboutUs.introBody"))}
            stats={stats}
            unitSep={unitSep}
            since={
              founded
                ? { label: t("aboutUs.todaySince"), year: lang === "th" ? founded + 543 : founded, today: t("aboutUs.todayEyebrow") }
                : undefined
            }
          />

          <BusinessFields
            title={ac("biz_title", t("aboutUs.bizTitle"))}
            lede={ac("biz_lede", t("aboutUs.bizLede"))}
            fields={localizeIconList(aboutContent?.biz_fields, lang, t("aboutUs.bizFields"))}
            logos={<PartnerBrands brands={brands} linked={false} />}
          />

          <WhyTrisak
            title={ac("why_title", t("aboutUs.whyTitle"))}
            lede={ac("why_lede", t("aboutUs.whyLede"))}
            reasons={localizeIconList(aboutContent?.why_reasons, lang, t("aboutUs.whyReasons"))}
            processTitle={ac("why_process_title", t("aboutUs.whyProcessTitle"))}
            steps={localizeIconList(aboutContent?.why_steps, lang, t("aboutUs.whySteps"))}
            bgImage={aboutContent?.why_bg_image}
            bgPosition={aboutContent?.why_bg_position}
            ctaLabel={t("aboutUs.whyCta")}
          />

          <WorkSection
            label={ac("exp_title", t("aboutUs.experienceTitle"))}
            slides={localizeExpSlides(aboutContent?.exp_slides, lang, t("aboutUs.expSlides"))}
            photos={expPhotos(aboutContent)}
            labels={t("aboutUs.expSlider")}
            logos={<PartnerBrands brands={brands} />}
          />

          <ClosingSection
            eyebrow={ac("partners_eyebrow", t("aboutUs.partnersEyebrow"))}
            title={t("aboutUs.ctaTitle")}
            sub={t("aboutUs.ctaSub")}
            logos={<PartnerBrands brands={brands} linked={false} />}
            contactLabel={t("common.contactUs")}
            productsLabel={t("common.viewProducts")}
          />
        </>
      )}
    </div>
  );
}
