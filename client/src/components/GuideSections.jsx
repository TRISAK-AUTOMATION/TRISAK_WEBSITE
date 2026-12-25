import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import KeepHyphens from "./KeepHyphens.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { fill, tk } from "../utils/guide.js";
import { productHref } from "../utils/productAvailability.js";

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
              <dt><KeepHyphens text={tk(k, "label", lang)} /></dt>
              <dd className="guide-figures__value"><KeepHyphens text={k.value} /></dd>
              {tk(k, "note", lang) && <dd className="guide-figures__note"><KeepHyphens text={tk(k, "note", lang)} /></dd>}
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Overview text: heading on the left, text on the right. A blank line starts a new paragraph. */
export function GuideAbout({ name, text }) {
  const { t } = useLanguage();
  if (!text) return null;
  return (
    <section className="guide-about" aria-labelledby="guide-about-title">
      <Reveal className="container guide-about__grid">
        <h2 className="guide-section-title" id="guide-about-title">
          <KeepHyphens text={fill(t("guide.about"), { name })} />
        </h2>
        <div className="guide-about__text">
          {text.split(/\n{2,}/).map((p, i) => (
            <p key={i}><KeepHyphens text={p} /></p>
          ))}
        </div>
      </Reveal>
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

// a number or a range of numbers: "0.5", "20–30", "±0.04", "10,000"
const NUMERIC = /^[±+\-–]?\d[\d.,]*(\s?[–-]\s?\d[\d.,]*)?$/;
const cell = (v) => (v == null || String(v).trim() === "" ? "–" : String(v));
// a column worth filtering on: 2-6 different values ("Line" / "Spot")
const FILTER_MAX = 6;
// common specs past this many items: two label–value column pairs on desktop
const COMMON_TWO_COLUMNS = 8;

/**
 * Specifications of a series with several models (server/seeds/series/SPECS.md):
 * A common specifications, B model comparison (one row per model, variants grouped
 * by base_model, units in the header, tabs instead of horizontal scrolling on
 * desktop, filters past 10 models), C compatible units.
 */
export function GuideComparison({ comparison }) {
  const { t, lang } = useLanguage();
  const { common = [], columns = [], models = [], accessories = [] } = comparison || {};
  const tabs = [...new Set(columns.map((c) => c.tab || ""))];
  const [tab, setTab] = useState(tabs[0]);
  const [filters, setFilters] = useState({});
  const shown = columns.filter((c) => (c.tab || "") === tab);
  // align from the data when the column does not say: every value a number (or "–") → right
  const right = new Set(
    columns
      .filter((c) =>
        c.align
          ? c.align === "right"
          : models.every((m) => cell(m.specs[c.key]) === "–" || NUMERIC.test(cell(m.specs[c.key])))
      )
      .map((c) => c.key)
  );
  // past 10 models: filter on text columns (Beam) and the first numeric one (distance), each with 2-6 values
  const few = (c) => {
    const n = new Set(models.map((m) => cell(m.specs[c.key]))).size;
    return n > 1 && n <= FILTER_MAX;
  };
  const filterable =
    models.length > 10
      ? columns.filter((c) => few(c) && (!right.has(c.key) || c === columns.find((x) => right.has(x.key) && few(x))))
      : [];
  const rows = models.filter((m) => Object.entries(filters).every(([k, v]) => !v || cell(m.specs[k]) === v));
  // variants of one base_model share a band colour; a thicker line starts each group
  // when no base_model holds 2+ rows, every row is its own "group": fall back to plain alternating rows
  const grouped = rows.some((m, i) => i > 0 && m.base_model && m.base_model === rows[i - 1].base_model);
  let group = -1;
  const banded = rows.map((m, i) => {
    const starts = i === 0 || !m.base_model || m.base_model !== rows[i - 1].base_model;
    if (!grouped) return { m, starts: false, odd: i % 2 === 1 };
    if (starts) group++;
    return { m, starts: starts && i > 0, odd: group % 2 === 1 };
  });
  const full = (c) => `${tk(c, "label", lang)}${c.unit ? ` (${c.unit})` : ""}`;
  // no cross-language fallback: a Thai short label must not show on the EN page
  const head = (c) => c[`short_label_${lang}`] || full(c);

  return (
    <section className="guide-specs guide-compare" aria-labelledby="guide-specs-title">
      <div className="container">
        <h2 className="guide-section-title" id="guide-specs-title">
          {t("guide.specs")}
        </h2>

        {common.length > 0 && (
          <div className="guide-compare__part">
            <h3 className="guide-compare__title">{t("guide.commonSpecs")}</h3>
            <dl className={`guide-compare__common${common.length > COMMON_TWO_COLUMNS ? " is-two" : ""}`}>
              {common.map((r, i) => (
                <div className="guide-compare__pair" key={i}>
                  <dt>{tk(r, "label", lang)}</dt>
                  <dd>{cell(r.value)}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {models.length > 0 && (
          <div className="guide-compare__part">
            <h3 className="guide-compare__title">{t("guide.modelComparison")}</h3>
            {tabs.length > 1 && (
              <div className="guide-compare__tabs" role="tablist">
                {tabs.map((name) => (
                  <button
                    key={name}
                    type="button"
                    role="tab"
                    aria-selected={name === tab}
                    className={`guide-compare__tab${name === tab ? " is-active" : ""}`}
                    onClick={() => setTab(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {filterable.length > 0 && (
              <div className="guide-compare__filters">
                {filterable.map((c) => (
                  <label key={c.key} className="guide-compare__filter">
                    <span>{head(c)}</span>
                    <select value={filters[c.key] || ""} onChange={(e) => setFilters((f) => ({ ...f, [c.key]: e.target.value }))}>
                      <option value="">{t("guide.filterAll")}</option>
                      {[...new Set(models.map((m) => cell(m.specs[c.key])))].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
            <ScrollTable label={t("guide.modelComparison")} deps={`${tab}|${rows.length}`}>
              <table className="guide-compare__table guide-compare__table--models">
                <thead>
                  <tr>
                    <th scope="col">{t("guide.colModel")}</th>
                    {shown.map((c) => (
                      <th
                        scope="col"
                        key={c.key}
                        className={right.has(c.key) ? "is-num" : undefined}
                        title={head(c) !== full(c) ? full(c) : undefined}
                      >
                        {head(c)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {banded.map(({ m, starts, odd }) => (
                    <tr key={m.model_code} className={`${starts ? "is-group-start" : ""}${odd ? " is-band" : ""}`.trim() || undefined}>
                      <th scope="row">
                        {m.product ? <Link to={productHref(m.product)}>{m.model_code}</Link> : m.model_code}
                      </th>
                      {shown.map((c) => (
                        <td key={c.key} className={right.has(c.key) ? "is-num" : undefined}>
                          {cell(m.specs[c.key])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollTable>
          </div>
        )}

        {accessories.length > 0 && (
          <div className="guide-compare__part">
            <h3 className="guide-compare__title">{t("guide.accessories")}</h3>
            <ScrollTable label={t("guide.accessories")}>
              <table className="guide-compare__table guide-compare__table--acc">
                <thead>
                  <tr>
                    <th scope="col">{t("guide.colModel")}</th>
                    <th scope="col">{t("guide.colCategory")}</th>
                    <th scope="col">{t("guide.colDescription")}</th>
                  </tr>
                </thead>
                <tbody>
                  {accessories.map((a, i) => (
                    <tr key={i} className={i % 2 ? "is-band" : undefined}>
                      <th scope="row">{a.model_code}</th>
                      <td>{tk(a, "category", lang)}</td>
                      <td>{cell(tk(a, "description", lang))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollTable>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Table box without a scrollbar of its own: the table is as long as its rows and
 * scrolls with the page. Its header sticks under the menu bar (CSS sticky). Only a
 * table wider than the box (is-sideways) becomes a sideways scroll box; sticky
 * cannot follow the page in there, so the header is moved by --head-y instead.
 * A shadow shows on a side that can still scroll.
 */
function ScrollTable({ label, children, deps }) {
  const ref = useRef(null);
  const frame = useRef(null);
  const [edge, setEdge] = useState({ sideways: false, left: false, right: false, col: 0 });
  useEffect(() => {
    const el = ref.current;
    const update = () => {
      if (!el) return;
      const sideways = el.scrollWidth > el.clientWidth + 1;
      // col: width of the sticky Model column, so the left shadow starts after it
      setEdge({
        sideways,
        left: el.scrollLeft > 0,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
        col: el.querySelector("tbody th")?.offsetWidth || 0,
      });
      let y = 0;
      if (sideways) {
        const menu = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 72;
        const box = el.getBoundingClientRect();
        const headH = el.querySelector("thead")?.offsetHeight || 0;
        y = Math.max(0, Math.min(menu - box.top, box.height - headH));
      }
      frame.current?.style.setProperty("--head-y", `${y}px`);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [deps]);
  return (
    <div
      ref={frame}
      className={`guide-compare__frame${edge.sideways ? " is-sideways" : ""}${edge.left ? " more-left" : ""}${edge.right ? " more-right" : ""}`}
      style={{ "--model-col": `${edge.col}px` }}
    >
      <div className="guide-compare__scroll" ref={ref} tabIndex={0} role="region" aria-label={label}>
        {children}
      </div>
    </div>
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
