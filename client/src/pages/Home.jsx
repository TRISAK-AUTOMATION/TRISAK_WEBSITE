import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import SectionLabel from "../components/SectionLabel.jsx";
import BrandShowcase from "../components/BrandShowcase.jsx";
import Reveal from "../components/Reveal.jsx";
import { unitSep } from "./History.jsx";
import SolutionPillars from "../components/SolutionPillars.jsx";
import GroupBanner from "../components/GroupBanner.jsx";
import HomeClosing from "../components/HomeClosing.jsx";
import IndustriesSlider, { buildFallbackIndustries } from "../components/IndustriesSlider.jsx";
import { translations } from "../i18n/translations.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import trisakLogo from "../assets/logos/trisak.png";
import faccoLogo from "../assets/logos/facco.png";
import htcLogo from "../assets/logos/htc.png";
import HeroBgMedia from "../components/HeroBgMedia.jsx";

// Company logos for the three "Our Strength" cards (same order as the cards).
// Heights are tuned per logo so all three have the same visual size (equal
// area) even though their aspect ratios differ.
const GROUP_LOGOS = [
  { src: trisakLogo, height: 45 },
  { src: faccoLogo, height: 48 },
  { src: htcLogo, height: 66 },
];


const BRANDS = ["OMRON", "YASKAWA", "NITTO"];

// soft factory photo behind the "Why TRISAK" banner
const groupPhoto = "/images/solutions/robotics.webp";

// The marquee loops by rendering two back-to-back copies of this list and
// animating exactly -50% — so however many logos there are, the loop is
// seamless. With very few logos that copy would look sparse (a couple of
// logos, then a big gap before they repeat), so pad it out first.
const MIN_MARQUEE_ITEMS = 8;
/**
 * A stat like "1000+" or "40" rolls up from 0 once, when the page opens; the
 * text after the number ("+", "%") stays put. Anything that doesn't start
 * with a number, and reduced motion, shows as is.
 */
function CountUpText({ value }) {
  const text = String(value ?? "");
  const match = text.match(/^(\d[\d,]*)(.*)$/s);
  const target = match ? Number(match[1].replace(/,/g, "")) : NaN;
  const [shown, setShown] = useState(() =>
    Number.isFinite(target) && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : null
  );
  useEffect(() => {
    if (shown === null || !Number.isFinite(target)) return undefined;
    let frame = 0;
    const start = performance.now();
    const duration = 1400;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setShown(null); // done: back to the exact text
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // runs once per value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  if (shown === null || !match) return text;
  const grouped = match[1].includes(",") ? shown.toLocaleString("en-US") : String(shown);
  return (
    <>
      {grouped}
      {match[2]}
    </>
  );
}

function padLogos(logos) {
  if (!logos.length) return logos;
  let padded = logos;
  while (padded.length < MIN_MARQUEE_ITEMS) padded = padded.concat(logos);
  return padded;
}

export default function Home() {
  const { t, lang } = useLanguage();
  const [industries, setIndustries] = useState(null);
  const [homeContent, setHomeContent] = useState(null);
  const [brands, setBrands] = useState(null);
  const [customers, setCustomers] = useState(null);
  // Automation Solutions cards: undefined = loading, null = request failed
  // (SolutionPillars shows its built-in fallback), array = the active cards.
  const [pillars, setPillars] = useState(undefined);
  const [stats, setStats] = useState([]);

  useEffect(() => {
    api
      .getHistoryContent()
      .then((data) => setStats(Array.isArray(data?.stats) ? data.stats : []))
      .catch(() => setStats([]));
    api
      .getAutomationPillars()
      .then((data) => setPillars(Array.isArray(data) ? data : null))
      .catch(() => setPillars(null));
    api
      .getIndustries()
      .then((data) => setIndustries(data?.length ? data : null))
      .catch(() => setIndustries(null));
    api
      .getHomeContent()
      .then(setHomeContent)
      .catch(() => setHomeContent(null));
    api
      .getBrands()
      .then((data) => setBrands(data?.length ? data : null))
      .catch(() => setBrands(null));
    api
      .getCustomers()
      .then((data) => setCustomers(data?.length ? data : null))
      .catch(() => setCustomers(null));
  }, []);

  // Reads `${field}_${lang}` from the admin-editable home_content row,
  // falling back to the built-in translation if the DB row isn't
  // loaded yet (or hasn't been edited from its seeded default).
  // `${base}_${lang}`, English when that translation is blank (as on History).
  const pick = (row, base) => row[`${base}_${lang}`] || row[`${base}_en`] || "";

  const hc = (field, fallback) => {
    if (!homeContent) return fallback;
    const value = homeContent[`${field}_${lang}`];
    return value || fallback;
  };

  const strengthsFallback = t("home.strengths");
  const strengths = strengthsFallback.map((s, i) => ({
    title: hc(`strength${i + 1}_title`, s.title),
    body: hc(`strength${i + 1}_body`, s.body),
  }));
  const fallbackIndustries = t("industries");
  // Both languages' plain-name lists, for the one case where the API has
  // no industries at all — keeps the fallback switching languages
  // correctly too, same as real data would (see buildFallbackIndustries).
  const fallbackIndustriesBothLangs = {
    en: translations.en.industries,
    th: translations.th.industries,
  };

  const brandList = brands || BRANDS.map((name) => ({ slug: name.toLowerCase(), name, logo_url: null }));
  const heroBgImage = homeContent?.hero_bg_image || "";
  const marqueeLogos = customers ? padLogos(customers) : [];

  return (
    <>
      {/* reading progress, under the header (scroll-driven CSS) */}
      <div className="home-progress" aria-hidden="true" />

      {/* 01 — HERO */}
      <section className={`hero hero--home hero--parallax ${heroBgImage ? "hero--has-bg" : ""}`}>
        {heroBgImage && (
          <>
            <HeroBgMedia src={heroBgImage} />
            <div className="hero__bg-scrim" aria-hidden="true" />
          </>
        )}
        <div className="hero__grid-overlay" aria-hidden="true" />
        <div className="container hero__content">
          <span className="hero__meta">{hc("hero_meta", t("home.heroMeta"))}</span>
          <h1>
            <span className="hero__line">{hc("hero_title_line1", t("home.heroTitleLine1"))}</span>
            <br />
            <span className="hero__line hero__title-accent">{hc("hero_title_line2", t("home.heroTitleLine2"))}</span>
          </h1>
          <div className="hero-brands">
            {(brands || BRANDS.map((name) => ({ slug: name.toLowerCase(), name, logo_url: null }))).map((b) => (
              <Link key={b.slug} to={`/products/${b.slug}`} className={`hero-brands__item hero-brands__item--${b.slug}`}>
                {b.logo_url ? <img src={b.logo_url} alt={b.name} /> : <span>{b.name}</span>}
              </Link>
            ))}
          </div>
          <div className="hero__actions">
            <Link to="/products" className="btn btn-primary">
              {t("common.viewProducts")} <span className="btn-arrow">→</span>
            </Link>
            <Link to="/automation-solution" className="btn btn-light">
              {t("common.automationSolution")} <span className="btn-arrow">→</span>
            </Link>
          </div>

          {/* Milestones — same data as History (Admin → History → Statistics) */}
          {stats.length > 0 && (
            <div className="hero-stats">
              <span className="hero-stats__label">{t("home.heroStatsLabel")}</span>
              <div className="hero-stats__row">
                {stats.map((s) => (
                  <div className="hero-stats__cell" key={s.id}>
                    <span className="hero-stats__num">
                      <CountUpText value={s.value} />
                      {pick(s, "unit") ? unitSep(pick(s, "unit")) + pick(s, "unit") : ""}
                    </span>
                    <span className="hero-stats__name">{pick(s, "label")}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        <span className="hero__scroll" aria-hidden="true">Scroll</span>
      </section>

      {/* 02 — OUR CUSTOMERS */}
      {customers && customers.length > 0 && (
        <section className="section customers-section">
          <div className="customers-marquee">
            <div
              className="customers-marquee__track"
              style={{ "--marquee-duration": `${Math.min(30, Math.max(20, marqueeLogos.length * 3))}s` }}
            >
              {[...marqueeLogos, ...marqueeLogos].map((c, i) => (
                <span className="customers-marquee__item" key={`${c.id}-${i}`}>
                  <img src={c.image_url} alt="" className="customers-marquee__logo" loading="lazy" />
                </span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 02 — OUR STRENGTH, then 03 — the brands that appointed us: one
          story. The brands heading sits at the bottom of the blue band and
          the brand cards straddle its edge; each company card links to the
          brands it represents. */}
      <GroupBanner
        labels={t("home.groupBanner")}
        photo={groupPhoto}
        slides={strengths.map((s, i) => ({
          ...s,
          logo: GROUP_LOGOS[i]?.src,
          logoHeight: GROUP_LOGOS[i]?.height,
          certificate: homeContent?.[`strength${i + 1}_cert_image`] || null,
          // the brands named in the company's own text
          brands: brandList.filter((b) => `${s.title} ${s.body}`.toUpperCase().includes(b.name.toUpperCase())),
        }))}
        next={
          <Reveal className="brands-head">
            <div className="brands-head__text">
              <span className="group-banner__eyebrow">{t("home.brandShowcase.eyebrow")}</span>
              <h2 className="brands-head__title">{t("home.productsTitle")}</h2>
              <p>{t("home.productsLede")}</p>
            </div>
            <Link to="/products" className="group-banner__more group-banner__more--solid">
              {t("common.viewProducts")}
              <span className="group-banner__more-arrow" aria-hidden="true">→</span>
            </Link>
          </Reveal>
        }
      />

      {/* brand cards: what we carry from each brand, with its catalog and series */}
      <section className="brands-home" aria-label={t("home.productsTitle")}>
        <div className="container">
          <BrandShowcase brands={brandList} />
        </div>
      </section>

      {/* 04 — AUTOMATION SOLUTIONS */}
      {/* hidden only when an admin has disabled every card */}
      {!(Array.isArray(pillars) && pillars.length === 0) && (
        <section className="section solutions-section">
          <Reveal className="container">
            <SectionLabel
              eyebrow={t("home.solutionsEyebrow")}
              title={t("home.solutionsTitle")}
              lede={t("home.solutionsLede")}
            />
            <SolutionPillars pillars={pillars} />
          </Reveal>
        </section>
      )}

      {/* 05 — INDUSTRIES */}
      <section className="section industries-section">
        <Reveal className="container">
          <SectionLabel eyebrow={t("home.industriesEyebrow")} title={t("home.industriesTitle")} lede={t("home.industriesLede")} />
          <IndustriesSlider
            industries={
              // each slide now carries both languages (name/nameTh,
              // description/descriptionTh) from a single fetch — the
              // slider itself picks the right one via `lang` and falls
              // back to English, so switching languages needs no refetch.
              // The fallback list only kicks in if the API returned
              // nothing at all (e.g. a request failure).
              industries && industries.length
                ? industries
                : buildFallbackIndustries(fallbackIndustriesBothLangs.en, fallbackIndustriesBothLangs.th)
            }
            exploreLabel={t("exploreMore")}
            lang={lang}
          />
        </Reveal>
      </section>

      {/* 06 — CTA */}
      <HomeClosing
        title={[hc("cta_title_line1", t("home.ctaTitleLine1")), hc("cta_title_line2", t("home.ctaTitleLine2"))]}
        labels={t("home.closing")}
      />
    </>
  );
}
