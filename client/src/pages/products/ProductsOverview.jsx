import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { api } from "../../api/client.js";
import SectionLabel from "../../components/SectionLabel.jsx";
import LatestProductsCarousel from "../../components/LatestProductsCarousel.jsx";
import BrandLogoGrid from "../../components/BrandLogoGrid.jsx";
import CategoryLineIcon from "../../components/categoryIcons.jsx";
import { isVideoUrl } from "../../components/HeroBgMedia.jsx";
import { iconFor } from "../../components/BrandShowcase.jsx";
import { cachedGuide, loadGuide, typeHref, typeName } from "../../utils/guide.js";
import HeroSlideshow from "../../components/HeroSlideshow.jsx";
import Reveal from "../../components/Reveal.jsx";
import AvailabilityBadge from "../../components/AvailabilityBadge.jsx";
import Pagination from "../../components/Pagination.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import useSyncedQuery from "../../hooks/useSyncedQuery.js";
import { normalizeQuery } from "../../utils/productFilterUrl.js";
import { productHref } from "../../utils/productAvailability.js";

// id of the product finder section: brand logos link here (/products?brand=…#products-finder)
const FINDER_ID = "products-finder";
const STATUSES = ["available", "discontinued"];
// Replacement filter: "yes" = discontinued with a replacement model linked,
// "no" = discontinued with none (active products are in neither)
const REPLACEMENTS = ["yes", "no"];
const matchesReplacement = (p, r) =>
  !r || p.availability_status === (r === "yes" ? "replacement_available" : "discontinued");
const FINDER_PER_PAGE = 5; // short pages: filters, rows and pager fit on one screen

// "discontinued" also covers discontinued products that have a replacement
const matchesStatus = (p, status) =>
  !status || (status === "available") === (p.availability_status === "available");

// "a model, e.g. 3G3MX2" / "รุ่นสินค้า เช่น 3G3MX2" -> "3G3MX2"
const exampleTerm = (s) => {
  const m = String(s).match(/(?:e\.g\.|เช่น)\s*(.+)$/i);
  return (m ? m[1] : s).trim();
};

// Type card picture: the photo uploaded in Admin > Categories, else the line icon
function TypeMedia({ type }) {
  const [broken, setBroken] = useState(false);
  if (type.image_url && !broken) {
    return <img src={type.image_url} alt="" loading="lazy" onError={() => setBroken(true)} />;
  }
  return <CategoryLineIcon iconKey={type.icon_key} className="ptype-card__icon" />;
}

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// a figure that counts up from 0 once it is known
function CountUp({ value, suffix = "" }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!value) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(value);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const k = Math.min(1, (now - start) / 1200);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <>
      {shown.toLocaleString("en-US")}
      {suffix}
    </>
  );
}

// 1437 -> 1400 "+"; small catalogs show the exact number
const roundDown = (n) => (n >= 200 ? { value: Math.floor(n / 100) * 100, suffix: "+" } : { value: n, suffix: "" });

export default function ProductsOverview() {
  const { t, lang } = useLanguage();
  // product types (the guide): tiles leading to each type's page
  const [guide, setGuide] = useState(() => cachedGuide());
  useEffect(() => {
    loadGuide().then(setGuide).catch(() => {});
  }, []);
  const typeTiles = (guide?.types || []).map((ty) => ({
    slug: ty.slug,
    name: typeName(ty, lang),
    // a photo uploaded for the category (Admin > Categories) shows instead of the icon
    icon_key: iconFor(ty),
    image_url: ty.image_url,
  }));
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [results, setResults] = useState(null); // null = not loaded yet
  const [loading, setLoading] = useState(false);
  const [pageContent, setPageContent] = useState(null);
  // rotating "Try: …" hint inside the empty search box
  const [hintIndex, setHintIndex] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);
  const finderRef = useRef(null);
  const pageChanged = useRef(false);
  const location = useLocation();

  // The finder's filters live in the URL (/products?brand=…&category=…&status=…&q=…&page=…),
  // so a refresh, copied link or Back/Forward reproduces the same table.
  const [searchParams, setSearchParams] = useSearchParams();
  const brandParam = searchParams.get("brand") || "";
  const categoryParam = searchParams.get("category") || "";
  const statusParam = searchParams.get("status") || "";
  const replacementParam = searchParams.get("replacement") || "";
  const urlQuery = normalizeQuery(searchParams.get("q"));
  const urlPage = Number.parseInt(searchParams.get("page"), 10);
  const requestedPage = Number.isInteger(urlPage) && urlPage > 1 ? urlPage : 1;

  const updateParams = (patch, options) =>
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of Object.entries(patch)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, options);

  // typing writes ?q= after a short pause (replacing the entry, so Back skips the keystrokes)
  const [queryDraft, setQueryDraft] = useSyncedQuery(
    urlQuery,
    (q) => updateParams({ q, page: "" }, { replace: true }),
    location.key
  );

  useEffect(() => {
    api.getBrands().then(setBrands).catch(() => setBrands([]));
    api.getCategories().then(setCategories).catch(() => setCategories([]));
    api
      .getProductsPageContent()
      .then(setPageContent)
      .catch(() => setPageContent(null));
  }, []);

  // Reads `${field}_${lang}` from the admin-editable
  // products_page_content row, falling back to the built-in
  // translation if the DB row isn't loaded yet (or unedited).
  const pc = (field, fallback) => {
    if (!pageContent) return fallback;
    const value = pageContent[`${field}_${lang}`];
    return value || fallback;
  };

  const searchExamples = t("products.searchExamples");
  const showHint = !queryDraft && !searchFocused && Array.isArray(searchExamples) && searchExamples.length > 0;
  useEffect(() => {
    if (!showHint || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = setInterval(() => setHintIndex((i) => i + 1), 2800);
    return () => clearInterval(timer);
  }, [showHint]);

  // unknown ?brand= / ?category= / ?status= are ignored rather than treated as "no results"
  const brand = !brands.length || brands.some((b) => b.slug === brandParam) ? brandParam : "";
  const category = !categories.length || categories.some((c) => c.slug === categoryParam) ? categoryParam : "";
  const status = STATUSES.includes(statusParam) ? statusParam : "";
  const replacement = REPLACEMENTS.includes(replacementParam) ? replacementParam : "";
  const hasActiveFilters = Boolean(brand || category || status || replacement || urlQuery);

  // Slideshow images; falls back to the legacy single image if the list is empty.
  const heroBgImages = Array.isArray(pageContent?.hero_bg_images) && pageContent.hero_bg_images.length
    ? pageContent.hero_bg_images
    : pageContent?.hero_bg_image
      ? [pageContent.hero_bg_image]
      : [];
  const hasHeroBg = heroBgImages.length > 0;
  // product cut-out shown on the right of the hero (Admin > Products page)
  const heroProduct = pageContent?.hero_product_image || "";
  const heroAccent = pc("hero_accent", t("products.heroAccent"));
  // the closing band reuses the first hero photo (not a video) behind its right side
  const ctaImage = heroBgImages.find((u) => !isVideoUrl(u)) || "";
  const brandLogos = Object.fromEntries(brands.map((b) => [b.slug, b.logo_url]));

  // brand / category / keywords are filtered by the server (a category includes its
  // subcategories); status is filtered here
  useEffect(() => {
    // no table until the customer searches or picks a filter
    if (!hasActiveFilters) {
      setResults(null);
      setLoading(false);
      return undefined;
    }
    // Ignore a response that arrives after the filters have changed again, so a
    // slow earlier request can't overwrite the results of the current search.
    let cancelled = false;
    setLoading(true);
    api
      .getProducts({ brand, category, q: urlQuery })
      .then((rows) => {
        if (!cancelled) setResults(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [brand, category, urlQuery, hasActiveFilters]);

  // (a filter change drops ?page= from the URL, so it always starts on page 1)
  const rows = (hasActiveFilters && results ? results : []).filter(
    (p) => matchesStatus(p, status) && matchesReplacement(p, replacement)
  );
  const totalPages = Math.max(1, Math.ceil(rows.length / FINDER_PER_PAGE));
  const currentPage = Math.min(requestedPage, totalPages);
  const pageRows = rows.slice((currentPage - 1) * FINDER_PER_PAGE, currentPage * FINDER_PER_PAGE);

  const goToPage = (n) => {
    pageChanged.current = true;
    updateParams({ page: n > 1 ? String(n) : "" });
  };
  useEffect(() => {
    if (!pageChanged.current) return;
    pageChanged.current = false;
    const el = finderRef.current;
    // section top lands just under the fixed header (scroll-margin-top in catalog.css)
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [currentPage]);

  return (
    <>
      <section
        className={`hero hero--compact hero--products hero--parallax${hasHeroBg ? " hero--has-bg" : ""}${
          heroProduct ? " hero--has-product" : ""
        }`}
      >
        <div className="products-hero__bg" aria-hidden="true">
          {hasHeroBg && (
            <>
              <HeroSlideshow images={heroBgImages} positions={pageContent?.hero_bg_positions} />
              <div className="hero__bg-scrim" />
            </>
          )}
          <div className="hero__grid-overlay" />
        </div>
        <div className="container hero__content products-hero">
          <div className="products-hero__text">
            <span className="hero__meta">{pc("hero_meta", t("products.heroMeta"))}</span>
            <h1>
              <span className="products-hero__title">{pc("hero_title", t("products.heroTitle"))}</span>
              {heroAccent && <span className="products-hero__accent">{heroAccent}</span>}
            </h1>
            <p className="hero__sub">{pc("hero_sub", t("products.heroSub"))}</p>
          </div>
          {heroProduct && (
            <div className="products-hero__product">
              <img src={heroProduct} alt="" />
            </div>
          )}
          {(guide?.types?.length || 0) > 0 && (
            <div className="products-hero__stats">
              {(guide.brands || []).some((b) => b.logo_url) && (
                <ul className="products-hero__brands" aria-label={t("products.statBrands")}>
                  {guide.brands
                    .filter((b) => b.logo_url)
                    .map((b) => (
                      <li key={b.slug}>
                        <img src={b.logo_url} alt={b.name} loading="lazy" />
                      </li>
                    ))}
                </ul>
              )}
              <dl className="products-hero__figures">
                {guide.product_count > 0 && (
                  <div>
                    <dt>{t("products.statModels")}</dt>
                    <dd>
                      <CountUp {...roundDown(guide.product_count)} />
                    </dd>
                  </div>
                )}
                <div>
                  <dt>{t("products.statSeries")}</dt>
                  <dd>
                    <CountUp value={guide.types.reduce((n, ty) => n + (ty.series || []).length, 0)} />
                  </dd>
                </div>
                <div>
                  <dt>{t("products.statTypes")}</dt>
                  <dd>
                    <CountUp value={guide.types.length} />
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </section>

      <section className="section products-finder" id={FINDER_ID} ref={finderRef}>
        <div className="container">
          <SectionLabel title={t("products.finderAdvTitle")} lede={t("products.finderAdvSub")} />

          <Reveal className="products-finder__panel">
          {/* labelled filters in one row, like a job board */}
          <div className="products-finder__filters">
            <label className="products-finder__field products-finder__field--search">
              <span className="products-finder__label">{t("products.colSearch")}</span>
              <span className={`catalog-search__field${showHint ? " has-hint" : ""}`}>
                <svg className="catalog-search__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m15.5 15.5 5 5" />
                </svg>
                <input
                  type="text"
                  placeholder={t("products.searchPlaceholder")}
                  value={queryDraft}
                  onChange={(e) => setQueryDraft(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                />
                {showHint && (
                  <span className="catalog-search__hint" aria-hidden="true">
                    {t("products.searchTry")}{" "}
                    <span className="catalog-search__hint-word" key={hintIndex}>
                      {searchExamples[hintIndex % searchExamples.length]}
                    </span>
                  </span>
                )}
              </span>
            </label>
            <label className="products-finder__field">
              <span className="products-finder__label">{t("products.colBrand")}</span>
              <select value={brand} onChange={(e) => updateParams({ brand: e.target.value, page: "" })}>
                <option value="">{t("products.allBrands")}</option>
                {brands.map((b) => (
                  <option key={b.slug} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="products-finder__field">
              <span className="products-finder__label">{t("products.colCategory")}</span>
              <select value={category} onChange={(e) => updateParams({ category: e.target.value, page: "" })}>
                <option value="">{t("products.allCategories")}</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="products-finder__field">
              <span className="products-finder__label">{t("products.colStatus")}</span>
              <select value={status} onChange={(e) => updateParams({ status: e.target.value, page: "" })}>
                <option value="">{t("products.allStatuses")}</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {t(`products.availability.${s}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="products-finder__field">
              <span className="products-finder__label">{t("products.colReplacement")}</span>
              <select value={replacement} onChange={(e) => updateParams({ replacement: e.target.value, page: "" })}>
                <option value="">{t("products.allReplacement")}</option>
                <option value="yes">{t("products.replacementYes")}</option>
                <option value="no">{t("products.replacementNo")}</option>
              </select>
            </label>
            {hasActiveFilters && (
              <button type="button" className="products-finder__reset" onClick={() => setSearchParams({})}>
                {t("products.reset")}
              </button>
            )}
          </div>

          {!hasActiveFilters && (
            <div className="products-finder__start">
              <p className="products-finder__prompt">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 5h18l-7 8v6l-4 2v-8z" />
                </svg>
                {t("products.finderPrompt")}
              </p>
              {/* same popular searches and help as the hero, for whoever starts here */}
              {Array.isArray(searchExamples) && searchExamples.length > 0 && (
                <div className="products-finder__chips">
                  <span className="products-finder__chips-label">{t("search.popular")}</span>
                  {searchExamples.map((ex) => {
                    const term = exampleTerm(ex);
                    return (
                      <button
                        type="button"
                        key={term}
                        className="products-finder__chip"
                        onClick={() => {
                          setQueryDraft(term);
                          updateParams({ q: term, page: "" });
                        }}
                      >
                        {term}
                      </button>
                    );
                  })}
                </div>
              )}
              <p className="products-finder__help">
                {t("products.heroHelp")}{" "}
                <Link to="/contacts?interest=products#quote">
                  {t("products.heroHelpLink")} <span aria-hidden="true">→</span>
                </Link>
              </p>
            </div>
          )}
          {loading && !results &&<p className="empty-state">{t("products.loadingProducts")}</p>}
          {results && rows.length === 0 && !loading && <p className="empty-state">{t("products.emptyState")}</p>}
          {rows.length > 0 && (
            <div className={`products-finder__scroll${loading ? " is-loading" : ""}`}>
              <table className="products-finder__table">
                <thead>
                  <tr>
                    <th scope="col">{t("products.colName")}</th>
                    <th scope="col">{t("products.colBrand")}</th>
                    <th scope="col">{t("products.colCategory")}</th>
                    <th scope="col">{t("products.colStatus")}</th>
                    <th scope="col">{t("products.colReplacement")}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.has_page ? (
                          <Link to={productHref(p)} className="products-finder__name">
                            {p.name}
                          </Link>
                        ) : (
                          <span className="products-finder__name">{p.name}</span>
                        )}
                        {p.item_no && p.item_no !== p.name && <small>{p.item_no}</small>}
                      </td>
                      <td>{p.brand}</td>
                      <td>{p.category}</td>
                      <td>
                        <AvailabilityBadge status={p.availability_status} />
                      </td>
                      <td>
                        {p.replacement_name ? (
                          <Link
                            to={
                              p.replacement_has_page
                                ? productHref({
                                    brand_slug: p.replacement_brand_slug,
                                    category_slug: p.replacement_category_slug,
                                    series_slug: p.replacement_series_slug,
                                    slug: p.replacement_slug,
                                  })
                                : `/products?q=${encodeURIComponent(p.replacement_item_no || p.replacement_name)}`
                            }
                            className="products-finder__replacement"
                          >
                            {p.replacement_name} <span aria-hidden="true">→</span>
                          </Link>
                        ) : (
                          <span className="products-finder__none" aria-label={t("products.replacementNone")}>
                            —
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 0 && <Pagination page={currentPage} totalPages={totalPages} onChange={goToPage} />}
          </Reveal>
        </div>
      </section>

      <LatestProductsCarousel brandLogos={brandLogos} />

      {typeTiles.length > 0 && (
        <section className="section products-types">
          <div className="container pside pside--stack">
            <div className="pside__head">
              <SectionLabel
                eyebrow={t("products.typesEyebrow")}
                title={t("products.typesTitle")}
                lede={t("products.typesSub")}
              />
            </div>
            <Reveal className="ptype-grid">
              {typeTiles.map((ty, i) => (
                <Link key={ty.slug} to={typeHref(ty.slug)} className="ptype-card" style={{ "--i": i }}>
                  <span className="ptype-card__media">
                    <TypeMedia type={ty} />
                  </span>
                  <span className="ptype-card__name">{ty.name}</span>
                  <span className="ptype-card__arrow" aria-hidden="true">
                    <ArrowIcon />
                  </span>
                </Link>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      <section className="section products-brands">
        <Reveal className="container pside">
          <div className="pside__head">
            <SectionLabel
              eyebrow={pc("brands_eyebrow", t("products.brandsEyebrow"))}
              title={t("products.browseByBrand")}
              lede={t("products.brandsSub")}
            />
          </div>
          {/* picking a brand filters the finder table above and scrolls back up to it */}
          <BrandLogoGrid
            brands={brands}
            getHref={(b) => `/products?brand=${b.slug}#${FINDER_ID}`}
            caption={(b) => t("home.brandShowcase")?.blurbs?.[b.slug] || ""}
          />
        </Reveal>
      </section>

      <section className="products-cta" aria-labelledby="products-cta-title">
        <div className="container">
          <Reveal
            className={`products-cta__band${ctaImage ? " has-image" : ""}`}
            style={ctaImage ? { "--cta-img": `url("${encodeURI(ctaImage)}")` } : undefined}
          >
            <div className="products-cta__text">
              <h2 id="products-cta-title">{pc("cta_title", t("products.ctaTitle"))}</h2>
              <p>{t("products.ctaSub")}</p>
            </div>
            <div className="products-cta__actions">
              <Link to="/contacts?interest=products#quote" className="products-cta__btn products-cta__btn--primary">
                {t("products.ctaQuote")} <ArrowIcon />
              </Link>
              <Link to="/contacts?interest=technical_support#quote" className="products-cta__btn">
                {t("products.ctaEngineer")}
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
