import { useEffect, useState } from "react";
import { useParams, Link, Navigate } from "react-router-dom";
import { api } from "../../api/client.js";
import Breadcrumb from "../../components/Breadcrumb.jsx";
import ProductImage from "../../components/ProductImage.jsx";
import AvailabilityBadge from "../../components/AvailabilityBadge.jsx";
import Reveal from "../../components/Reveal.jsx";
import KeepHyphens from "../../components/KeepHyphens.jsx";
import { SeriesVisual } from "../../components/SeriesCard.jsx";
import GuideHighlights from "../../components/GuideHighlights.jsx";
import { GuideComparison, GuideFigures, GuideSources, GuideSpecs } from "../../components/GuideSections.jsx";
import { productHref } from "../../utils/productAvailability.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { categoryBreadcrumbItems } from "../../utils/categoryBreadcrumb.js";
import { tx } from "../../utils/guide.js";

/**
 * One product page. Uses the same section layout as the series page
 * (SeriesGuide.jsx): hero with picture, about, highlights, specifications,
 * documents, related products and the CTA band.
 */
export default function ProductDetail() {
  const { brandSlug, categorySlug, seriesSlug, productSlug } = useParams();
  const { t, lang } = useLanguage();

  const [product, setProduct] = useState(null);
  const [categoryCrumb, setCategoryCrumb] = useState([]);
  const [activeImage, setActiveImage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [movedTo, setMovedTo] = useState(null); // product URL changed (ITEM NO edited): follow the redirect
  const [tableHref, setTableHref] = useState(null); // no own page: show it in the /products finder table

  // productSlug may be undefined when the route has no series segment —
  // App.jsx registers both patterns and passes whichever slug is present.
  const slug = productSlug || seriesSlug;

  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setMovedTo(null);
    setTableHref(null);
    setActiveImage(0);
    api
      .getProductBySlug(slug)
      .then(async (p) => {
        if (p.redirectTo) {
          setMovedTo(p.redirectTo);
          return;
        }
        if (p.has_page === false) {
          setTableHref(`/products?q=${encodeURIComponent(p.item_no || p.name)}#products-finder`);
          return;
        }
        const crumb = await api.getCategoryBreadcrumb(p.category_id);
        setProduct(p);
        setCategoryCrumb(crumb);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (movedTo) return <Navigate to={productHref(movedTo)} replace />;
  if (tableHref) return <Navigate to={tableHref} replace />;
  if (notFound) return <Navigate to={`/products/${brandSlug}/${categorySlug}`} replace />;
  if (loading || !product) {
    return (
      <section className="section guide-series guide-series--empty">
        <div className="container">
          <p className="empty-state">{t("products.loadingProducts")}</p>
        </div>
      </section>
    );
  }

  const images = product.images?.length ? product.images : [{ image_url: null }];
  const features = (lang === "th" && product.features_th?.length ? product.features_th : product.features) || [];
  const description = tx(product, "description", lang);
  const tagline = tx(product, "short_description", lang);
  // H1 = model code; the rest of the name becomes the subtitle:
  // "VHV5-F AI-Powered Smart Code Reader" and "SYSMAC-DX1 Data Flow Controller" (model DX1) drop their first word
  const heading = product.model || product.name;
  const [firstWord, ...rest] = product.name.split(" ");
  const subtitle = !product.model || product.name === product.model
    ? ""
    : firstWord.endsWith(product.model)
      ? rest.join(" ")
      : product.name;
  const specs = product.specs || [];
  const documents = product.documents || [];
  const related = product.relatedProducts || [];
  // content of the product's series (Products guide), shown like on the series page
  const guide = product.seriesGuide || {};
  const highlights = product.highlights?.length ? product.highlights : guide.highlights || [];
  const catalogUrl = documents[0]?.fileUrl || guide.catalogUrl;
  // this product's own specs first, then the series tables; a series with a model
  // comparison shows only that (each value in one place, server/seeds/series/SPECS.md)
  const specGroups = guide.comparison
    ? []
    : [
        ...(specs.length
          ? [{ title_en: product.model || product.name, rows: specs.map((s) => ({ label_en: s.label, value: s.value })) }]
          : []),
        ...(guide.specGroups || []),
      ];
  // the contact form pre-selects "Products" and starts the message with the product
  const quoteHref = `/contacts?interest=products&topic=${encodeURIComponent(
    `${product.brand} ${product.model || product.name}`
  )}`;

  return (
    <>
      <section className="guide-series">
        <div className="container">
          <Breadcrumb
            items={[
              { label: t("nav.home"), to: "/" },
              { label: t("nav.products"), to: "/products" },
              { label: product.brand, to: `/products/${product.brand_slug}` },
              ...categoryBreadcrumbItems(product.brand_slug, categoryCrumb),
              ...(product.series
                ? [
                    {
                      label: product.series,
                      to: `/products/${product.brand_slug}/${product.category_slug}/${product.series_slug}`,
                    },
                  ]
                : []),
              { label: product.name },
            ]}
          />

          <div className="guide-series__hero">
            <div className="guide-series__intro">
              <div className="guide-series__brand">
                <span>{product.brand}</span>
                {product.is_new && <span className="series-badge series-badge--new">{t("guide.newBadge")}</span>}
              </div>
              <h1>{heading}</h1>
              {subtitle && <p className="product-detail__subtitle"><KeepHyphens text={subtitle} /></p>}
              {tagline && <p className="guide-series__tagline"><KeepHyphens text={tagline} /></p>}

              {/* Active is the normal case: show the status only when it is a warning */}
              {product.availability_status !== "available" && (
                <div className="product-detail__status">
                  <AvailabilityBadge status={product.availability_status} />
                  {product.status_note && <p className="product-detail__status-note">{product.status_note}</p>}
                  {product.replacementProduct && (
                    <p className="product-detail__replacement">
                      {t("products.replacementModel")}:{" "}
                      <Link to={productHref(product.replacementProduct)}>
                        {product.replacementProduct.model || product.replacementProduct.name}
                      </Link>
                    </p>
                  )}
                </div>
              )}

              <div className="guide-series__actions">
                <Link to={quoteHref} className="btn btn-primary">
                  {t("guide.requestQuote")} <span className="btn-arrow">→</span>
                </Link>
                {catalogUrl && (
                  <a href={catalogUrl} className="btn" target="_blank" rel="noopener noreferrer">
                    {t("guide.downloadCatalog")}
                  </a>
                )}
              </div>
            </div>

            <div className="guide-series__gallery">
              <SeriesVisual
                series={{
                  brand: product.brand,
                  name: product.model || product.name,
                  image_url: images[activeImage]?.image_url,
                }}
                className="guide-series__visual"
              />
              {images.length > 1 && (
                <div className="product-detail__thumbs">
                  {images.map((img, i) => (
                    <button
                      key={img.id || i}
                      className={`product-detail__thumb ${i === activeImage ? "is-active" : ""}`}
                      onClick={() => setActiveImage(i)}
                      aria-label={`${product.name} ${i + 1}`}
                    >
                      <ProductImage src={img.image_url} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <GuideFigures keySpecs={guide.keySpecs} />

      {description && (
        <section className="guide-about">
          <div className="container">
            <Reveal className="guide-about__text">
              {description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      <GuideHighlights highlights={highlights} />

      {/* older products: plain features list until highlights are written */}
      {!highlights.length && features.length > 0 && (
        <section className="guide-highlights" aria-labelledby="guide-highlights-title">
          <div className="container">
            <h2 className="guide-section-title" id="guide-highlights-title">
              {t("guide.highlights")}
            </h2>
            <div className="guide-points">
              {features.map((f, i) => (
                <Reveal className="guide-point" key={f} style={{ transitionDelay: `${i * 60}ms` }}>
                  <span className="guide-feature__index">{String(i + 1).padStart(2, "0")}</span>
                  <h3>{f}</h3>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      <GuideSpecs groups={specGroups} />
      {guide.comparison && <GuideComparison comparison={guide.comparison} />}

      {documents.length > 0 && (
        <section className="guide-specs" aria-labelledby="guide-docs-title">
          <div className="container">
            <h2 className="guide-section-title" id="guide-docs-title">
              {t("products.tabs.documents")}
            </h2>
            <div className="document-list">
              {documents.map((d) => (
                <div className="document-row" key={d.id}>
                  <span className="document-row__title">{d.title}</span>
                  <span className="document-row__actions">
                    <a href={d.fileUrl} target="_blank" rel="noopener noreferrer" className="btn">
                      {t("products.viewPdf")}
                    </a>
                    <a href={d.fileUrl} download={d.fileName} className="btn btn-primary">
                      {t("common.download")}
                    </a>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <GuideSources sources={guide.sources} />

      {related.length > 0 && (
        <section className="guide-related" aria-labelledby="guide-related-title">
          <div className="container">
            <h2 className="guide-section-title" id="guide-related-title">
              {t("products.tabs.related")}
            </h2>
            <div className="product-grid">
              {related.map((rp) => (
                <Link
                  key={rp.id}
                  to={`/products/${rp.brand_slug}/${rp.category_slug}${
                    rp.series_slug ? `/${rp.series_slug}` : ""
                  }/${rp.slug}`}
                  className="grid-cell product-card"
                >
                  <div className="product-card__image" aria-hidden="true">
                    <ProductImage src={rp.image_url} />
                  </div>
                  <h3>{rp.name}</h3>
                  {rp.model && <span className="product-card__model">{rp.model}</span>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="cta-band products-cta">
        <div className="products-cta__light" aria-hidden="true" />
        <Reveal className="container cta-band__wrap guide-cta">
          <div>
            <h2>{t("guide.ctaTitle")}</h2>
            <p>{t("guide.ctaSub")}</p>
          </div>
          <Link to={quoteHref} className="btn btn-primary">
            {t("guide.askEngineer")} <span className="btn-arrow">→</span>
          </Link>
        </Reveal>
      </section>
    </>
  );
}
