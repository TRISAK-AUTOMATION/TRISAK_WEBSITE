import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../../api/client.js";
import Breadcrumb from "../../components/Breadcrumb.jsx";
import Reveal from "../../components/Reveal.jsx";
import { SeriesVisual } from "../../components/SeriesCard.jsx";
import GuideHighlights from "../../components/GuideHighlights.jsx";
import { GuideComparison, GuideFigures, GuideSources, GuideSpecs } from "../../components/GuideSections.jsx";
import SeriesRow from "../../components/SeriesRow.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { fill, seriesHref, tx, typeHref } from "../../utils/guide.js";

/**
 * One series in the products guide: overview, key figures, highlights with
 * pictures, specifications, catalog and related series.
 *   /products/series/:typeSlug/:seriesSlug
 */
export default function SeriesGuide() {
  const { typeSlug, seriesSlug } = useParams();
  const { t, lang } = useLanguage();
  const [series, setSeries] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | missing

  useEffect(() => {
    let alive = true;
    setStatus("loading");
    api
      .getGuideSeries(typeSlug, seriesSlug)
      .then((s) => {
        if (!alive) return;
        setSeries(s);
        setStatus("ready");
      })
      .catch(() => alive && setStatus("missing"));
    return () => {
      alive = false;
    };
  }, [typeSlug, seriesSlug]);

  if (status !== "ready") {
    return (
      <section className="section guide-series guide-series--empty">
        <div className="container">
          <p className="empty-state">
            {status === "loading" ? (
              t("guide.loading")
            ) : (
              <>
                {t("guide.notFound")} <Link to="/products">{t("guide.backToGuide")} →</Link>
              </>
            )}
          </p>
        </div>
      </section>
    );
  }

  const s = series;
  const type = lang === "th" ? s.type_name_th || s.type_name : s.type_name;
  const description = tx(s, "description", lang);
  const groups = s.spec_groups || [];
  const keySpecs = s.key_specs || [];
  // the contact form pre-selects "Products" and starts the message with the series
  const quoteHref = `/contacts?interest=products&topic=${encodeURIComponent(`${s.brand} ${s.name}`)}`;

  return (
    <>
      <section className="guide-series">
        <div className="container">
          <Breadcrumb
            items={[
              { label: t("nav.home"), to: "/" },
              { label: t("nav.products"), to: "/products" },
              { label: type, to: typeHref(s.type_slug) },
              { label: s.name },
            ]}
          />

          <div className="guide-series__hero">
            <div className="guide-series__intro">
              <div className="guide-series__brand">
                {s.brand_logo ? <img src={s.brand_logo} alt={s.brand} /> : <span>{s.brand}</span>}
                {s.is_new && <span className="series-badge series-badge--new">{t("guide.newBadge")}</span>}
                {s.is_legacy && <span className="series-badge">{t("guide.legacy")}</span>}
              </div>
              <h1>{s.name}</h1>
              {tx(s, "tagline", lang) && <p className="guide-series__tagline">{tx(s, "tagline", lang)}</p>}

              {s.is_legacy && s.replaced_by && (
                <p className="guide-series__successor">
                  {fill(t("guide.replacedBy"), { name: s.replaced_by.name })}{" "}
                  <Link to={seriesHref(s.replaced_by)}>{fill(t("guide.seeSuccessor"), { name: s.replaced_by.name })} →</Link>
                </p>
              )}

              <div className="guide-series__actions">
                <Link to={quoteHref} className="btn btn-primary">
                  {t("guide.requestQuote")} <span className="btn-arrow">→</span>
                </Link>
                {s.catalog_url && (
                  <a href={s.catalog_url} className="btn" target="_blank" rel="noopener noreferrer">
                    {t("guide.downloadCatalog")}
                  </a>
                )}
              </div>
            </div>
            <SeriesVisual series={s} className="guide-series__visual" />
          </div>
        </div>
      </section>

      <GuideFigures keySpecs={keySpecs} />

      {description && (
        <section className="guide-about">
          <div className="container">
            <Reveal className="guide-about__text">
              {description.split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      <GuideHighlights highlights={s.highlights} />

      {s.comparison ? (
        <GuideComparison comparison={s.comparison} />
      ) : (
        <GuideSpecs groups={groups} note={t("guide.modelsNote")} />
      )}

      <GuideSources sources={s.sources} />

      {s.related?.length > 0 && (
        <section className="guide-related" aria-labelledby="guide-related-title">
          <div className="container">
            <h2 className="guide-section-title" id="guide-related-title">
              {fill(t("guide.related"), { type })}
            </h2>
            <SeriesRow series={s.related} />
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

