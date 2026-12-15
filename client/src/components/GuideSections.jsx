import Reveal from "./Reveal.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { tk } from "../utils/guide.js";

// Sections shared by the series page (SeriesGuide.jsx) and the product page
// (ProductDetail.jsx). Each renders nothing when it has no data.

/**
 * Key figures band: [{ value, label_en, label_th, note_en?, note_th? }].
 * At most 4 boxes, and only boxes that have both a value and a label.
 */
export function GuideFigures({ keySpecs }) {
  const { t, lang } = useLanguage();
  const items = (keySpecs || []).filter((k) => k.value?.trim() && tk(k, "label", lang)).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="guide-figures" aria-label={t("guide.keySpecs")}>
      <div className="container">
        <dl className="guide-figures__list" style={{ "--n": items.length }}>
          {items.map((k, i) => (
            <Reveal key={i} className="guide-figures__item" style={{ transitionDelay: `${i * 60}ms` }}>
              {/* label first for valid <dl>; CSS shows the figure on top */}
              <dt>{tk(k, "label", lang)}</dt>
              <dd className="guide-figures__value">{k.value}</dd>
              {tk(k, "note", lang) && <dd className="guide-figures__note">{tk(k, "note", lang)}</dd>}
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
