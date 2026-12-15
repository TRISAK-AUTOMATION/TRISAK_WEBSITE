import Reveal from "./Reveal.jsx";
import HighlightIcon from "./highlightIcons.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { tk } from "../utils/guide.js";

/**
 * "Highlights" section of a series or product page: pictured highlights as
 * picture/text blocks, the rest as icon cards (server/seeds/series/HIGHLIGHTS.md).
 */
export default function GuideHighlights({ highlights }) {
  const { t, lang } = useLanguage();
  if (!highlights?.length) return null;
  const pictured = highlights.filter((h) => h.image);
  const textOnly = highlights.filter((h) => !h.image);

  return (
    <section className="guide-highlights" aria-labelledby="guide-highlights-title">
      <div className="container">
        <h2 className="guide-section-title" id="guide-highlights-title">
          {t("guide.highlights")}
        </h2>
        {pictured.map((h, i) => (
          <Reveal className={`guide-feature${i % 2 ? " is-flipped" : ""}`} key={`p${i}`}>
            <div className="guide-feature__media">
              <img src={h.image} alt="" loading="lazy" decoding="async" />
            </div>
            <div className="guide-feature__text">
              <HighlightText h={h} n={i + 1} lang={lang} />
            </div>
          </Reveal>
        ))}
        {textOnly.length > 0 && (
          <div className="guide-points">
            {textOnly.map((h, i) => (
              <Reveal className="guide-point" key={`t${i}`} style={{ transitionDelay: `${i * 60}ms` }}>
                <HighlightText h={h} n={pictured.length + i + 1} lang={lang} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/** Icon (or running number when it has none), title, text and note of one highlight. */
function HighlightText({ h, n, lang }) {
  return (
    <>
      {h.icon ? (
        <span className="guide-point__icon">
          <HighlightIcon name={h.icon} />
        </span>
      ) : (
        <span className="guide-feature__index">{String(n).padStart(2, "0")}</span>
      )}
      <h3>{tk(h, "title", lang)}</h3>
      {tk(h, "body", lang) && <p>{tk(h, "body", lang)}</p>}
      {tk(h, "note", lang) && <small className="guide-point__note">{tk(h, "note", lang)}</small>}
    </>
  );
}
