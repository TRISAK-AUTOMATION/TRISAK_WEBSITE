import Reveal from "./Reveal.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { tk } from "../utils/guide.js";

// Sections shared by the series page (SeriesGuide.jsx) and the product page
// (ProductDetail.jsx). Each renders nothing when it has no data.

/** Key figures band: [{ value, label_en, label_th }]. */
export function GuideFigures({ keySpecs }) {
  const { t, lang } = useLanguage();
  if (!keySpecs?.length) return null;
  return (
    <section className="guide-figures" aria-label={t("guide.keySpecs")}>
      <div className="container">
        <dl className="guide-figures__list" style={{ "--n": Math.min(keySpecs.length, 4) }}>
          {keySpecs.map((k, i) => (
            <Reveal key={i} className="guide-figures__item" style={{ transitionDelay: `${i * 60}ms` }}>
              {/* label first for valid <dl>; CSS shows the figure on top */}
              <dt>{tk(k, "label", lang)}</dt>
              <dd>{k.value}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Specification tables: [{ title_en, title_th, rows: [{ label_en, label_th, value }] }]. */
export function GuideSpecs({ groups, note }) {
  const { t, lang } = useLanguage();
  if (!groups?.length) return null;
  return (
    <section className="guide-specs" aria-labelledby="guide-specs-title">
      <div className="container">
        <h2 className="guide-section-title" id="guide-specs-title">
          {t("guide.specs")}
        </h2>
        <div className="guide-specs__groups">
          {groups.map((g, i) => (
            <div className="guide-specs__group" key={i}>
              {tk(g, "title", lang) && <h3>{tk(g, "title", lang)}</h3>}
              <table className="guide-specs__table">
                <tbody>
                  {(g.rows || []).map((r, j) => (
                    <tr key={j}>
                      <th scope="row">{tk(r, "label", lang)}</th>
                      <td>{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        {note && <p className="guide-specs__note">{note}</p>}
      </div>
    </section>
  );
}

/** Applications: [{ image, title_en, title_th }]. */
export function GuideApps({ items }) {
  const { t, lang } = useLanguage();
  if (!items?.length) return null;
  return (
    <section className="guide-apps" aria-labelledby="guide-apps-title">
      <div className="container">
        <h2 className="guide-section-title" id="guide-apps-title">
          {t("guide.applications")}
        </h2>
        <ul className="guide-apps__list">
          {items.map((a, i) => (
            <Reveal as="li" className="guide-apps__item" key={i} style={{ transitionDelay: `${i * 60}ms` }}>
              <div className="guide-apps__media">
                {a.image && <img src={a.image} alt="" loading="lazy" decoding="async" />}
              </div>
              <h3>{tk(a, "title", lang)}</h3>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Source documents: [{ label, url }]. */
export function GuideSources({ sources }) {
  const { t } = useLanguage();
  if (!sources?.length) return null;
  return (
    <section className="guide-sources" aria-labelledby="guide-sources-title">
      <div className="container">
        <h2 className="guide-sources__title" id="guide-sources-title">
          {t("guide.sources")}
        </h2>
        <ul className="guide-sources__list">
          {sources.map((src, i) => (
            <li key={i}>
              <a href={src.url} target="_blank" rel="noopener noreferrer">
                {src.label || src.url}
                <span aria-hidden="true"> ↗</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="guide-sources__note">{t("guide.sourcesNote")}</p>
      </div>
    </section>
  );
}
