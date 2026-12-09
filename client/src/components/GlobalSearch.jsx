import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { productHref } from "../utils/productAvailability.js";
import AvailabilityBadge from "./AvailabilityBadge.jsx";
import { cachedGuide, loadGuide, seriesHref, typeHref, typeName } from "../utils/guide.js";

/**
 * Site-wide product search: a panel over the page, opened from the header's
 * search button, "/" or Ctrl/⌘+K on any page. Results appear while typing,
 * grouped as products (first few, from /products?q=), series and product
 * types (matched here from the products guide, the same pages the Products
 * menu opens: /products/series/...), with
 * "see all" leading to the products page with the query. Before typing it
 * offers recent searches (this browser only) and popular ones (the products
 * page's search examples). Nothing found: a link asking the team about it.
 */

const PRODUCT_LIMIT = 8;
// fetched to count the matches ("12 found"); this many or more shows as "100+"
const COUNT_LIMIT = 100; // the API caps limit at 100
const RECENT_KEY = "trisak-recent-searches";
const RECENT_MAX = 5;

const readRecent = () => {
  try {
    const list = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    return Array.isArray(list) ? list.filter((x) => typeof x === "string").slice(0, RECENT_MAX) : [];
  } catch {
    return [];
  }
};
const writeRecent = (list) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX)));
  } catch {
    /* private mode: recent searches just aren't kept */
  }
};

// "a model, e.g. 3G3MX2" / "รุ่นสินค้า เช่น 3G3MX2" -> "3G3MX2"
const exampleTerm = (s) => {
  const m = String(s).match(/(?:e\.g\.|เช่น)\s*(.+)$/i);
  return (m ? m[1] : s).trim();
};

const norm = (s) => String(s || "").toLowerCase();
const matchAll = (text, words) => words.every((w) => text.includes(w));

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

export function SearchButton({ onClick, className = "" }) {
  const { t } = useLanguage();
  return (
    <button type="button" className={`site-search-btn ${className}`.trim()} onClick={onClick} aria-label={t("search.open")} title={`${t("search.open")} ( / )`}>
      <SearchIcon />
    </button>
  );
}

export default function GlobalSearch({ open, onClose }) {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [q, setQ] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [guide, setGuide] = useState(() => cachedGuide());
  const [recent, setRecent] = useState(readRecent);
  const [active, setActive] = useState(0);

  // the products guide (types and their series): small, loaded once and shared
  useEffect(() => {
    if (!open || guide) return;
    loadGuide().then(setGuide).catch(() => setGuide({ types: [] }));
  }, [open, guide]);
  const types = guide?.types || [];
  const series = useMemo(
    () => types.flatMap((ty) => (ty.series || []).map((s) => ({ ...s, type_slug: s.type_slug || ty.slug, typeLabel: typeName(ty, lang) }))),
    [guide, lang] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // opening: focus the field, keep the page still behind
  useEffect(() => {
    if (!open) return undefined;
    setRecent(readRecent());
    const id = requestAnimationFrame(() => inputRef.current?.focus());
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(id);
      document.body.style.overflow = overflow;
    };
  }, [open]);

  // products, a short pause after typing
  const query = q.trim();
  useEffect(() => {
    if (!open) return undefined;
    if (query.length < 2) {
      setProducts([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    let live = true;
    const id = setTimeout(() => {
      api
        .getProducts({ q: query, limit: COUNT_LIMIT })
        .then((r) => live && setProducts(Array.isArray(r) ? r : []))
        .catch(() => live && setProducts([]))
        .finally(() => live && setLoading(false));
    }, 220);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [query, open]);

  const words = norm(query).split(/\s+/).filter(Boolean);
  const seriesHits = useMemo(() => {
    if (!words.length) return [];
    return series
      .filter((s) => matchAll(norm(`${s.name} ${s.slug} ${s.brand} ${s.typeLabel}`), words))
      .slice(0, 4);
  }, [series, query]); // eslint-disable-line react-hooks/exhaustive-deps
  const categoryHits = useMemo(() => {
    if (!words.length) return [];
    return types.filter((ty) => matchAll(norm(`${ty.name} ${ty.name_th || ""}`), words)).slice(0, 3);
  }, [guide, query]); // eslint-disable-line react-hooks/exhaustive-deps

  const allHref = `/products?q=${encodeURIComponent(query)}`;
  // a product with its own page opens it; otherwise its series' guide page,
  // else the products list searched for its code
  const productLink = (p) => {
    if (p.has_page) return productHref(p);
    const s = p.series_slug && series.find((x) => x.slug === p.series_slug && (!p.brand_slug || x.brand_slug === p.brand_slug));
    return s ? seriesHref(s) : `/products?q=${encodeURIComponent(p.item_no || p.name)}`;
  };
  // the replacement model, linked as in the Products page table
  const replacementLink = (p) =>
    p.replacement_has_page
      ? productHref({
          brand_slug: p.replacement_brand_slug,
          category_slug: p.replacement_category_slug,
          series_slug: p.replacement_series_slug,
          slug: p.replacement_slug,
        })
      : `/products?q=${encodeURIComponent(p.replacement_item_no || p.replacement_name)}`;
  const found = products.length >= COUNT_LIMIT ? `${COUNT_LIMIT}+` : String(products.length);

  // every row the arrow keys move through, in screen order
  const rows = [];
  if (query.length >= 2) {
    // a product row is a link only when the product has its own page (as in
    // the Products page table); otherwise it would just open its series again
    products
      .slice(0, PRODUCT_LIMIT)
      .filter((p) => p.has_page)
      .forEach((p) => rows.push({ key: `p${p.id}`, href: productLink(p) }));
    seriesHits.forEach((s) => rows.push({ key: `s${s.id}`, href: seriesHref(s) }));
    categoryHits.forEach((c) => rows.push({ key: `c${c.id}`, href: typeHref(c.slug) }));
    if (products.length || seriesHits.length || categoryHits.length) rows.push({ key: "all", href: allHref });
  }
  const indexOf = (key) => rows.findIndex((r) => r.key === key);

  useEffect(() => setActive(0), [query, products.length, seriesHits.length, categoryHits.length]);

  // keep the highlighted row in view
  useEffect(() => {
    listRef.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const remember = (term) => {
    const tv = term.trim();
    if (!tv) return;
    const next = [tv, ...readRecent().filter((x) => norm(x) !== norm(tv))];
    writeRecent(next);
    setRecent(next.slice(0, RECENT_MAX));
  };
  const go = (href) => {
    remember(query);
    onClose();
    setQ("");
    navigate(href);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown" && rows.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % rows.length);
    } else if (e.key === "ArrowUp" && rows.length) {
      e.preventDefault();
      setActive((a) => (a - 1 + rows.length) % rows.length);
    } else if (e.key === "Enter" && query) {
      e.preventDefault();
      go(rows[active]?.href || allHref);
    }
  };

  if (!open) return null;

  const examples = (t("products.searchExamples") || []).map(exampleTerm);
  const nothing = query.length >= 2 && !loading && !products.length && !seriesHits.length && !categoryHits.length;
  const row = (key, children) => {
    const i = indexOf(key);
    return (
      <li key={key}>
        <a
          href={rows[i]?.href}
          className={`gsearch__row${i === active ? " is-active" : ""}`}
          onMouseMove={() => i !== active && setActive(i)}
          onClick={(e) => {
            e.preventDefault();
            go(rows[i].href);
          }}
        >
          {children}
        </a>
      </li>
    );
  };

  return createPortal(
    <div className="gsearch" role="dialog" aria-modal="true" aria-label={t("search.open")} onKeyDown={onKeyDown}>
      <div className="gsearch__backdrop" onClick={onClose} />
      <div className={`gsearch__panel${products.length > 0 && query.length >= 2 ? " gsearch__panel--wide" : ""}`}>
        <div className="gsearch__field">
          <SearchIcon />
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("search.placeholder")}
            aria-label={t("search.placeholder")}
            autoComplete="off"
            spellCheck="false"
          />
          {loading && <span className="gsearch__spinner" aria-hidden="true" />}
          <button type="button" className="gsearch__esc" onClick={onClose}>
            Esc
          </button>
        </div>

        <div className="gsearch__body" ref={listRef}>
          {query.length < 2 && (
            <>
              {recent.length > 0 && (
                <div className="gsearch__group">
                  <div className="gsearch__group-head">
                    <span>{t("search.recent")}</span>
                    <button
                      type="button"
                      onClick={() => {
                        writeRecent([]);
                        setRecent([]);
                      }}
                    >
                      {t("search.clear")}
                    </button>
                  </div>
                  <div className="gsearch__chips">
                    {recent.map((r) => (
                      <button type="button" key={r} className="gsearch__chip" onClick={() => setQ(r)}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {examples.length > 0 && (
                <div className="gsearch__group">
                  <div className="gsearch__group-head">
                    <span>{t("search.popular")}</span>
                  </div>
                  <div className="gsearch__chips">
                    {examples.map((r) => (
                      <button type="button" key={r} className="gsearch__chip" onClick={() => setQ(r)}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {products.length > 0 && query.length >= 2 && (
            <div className="gsearch__group">
              <div className="gsearch__group-head">
                <span>
                  {t("search.products")} · {t("search.found").replace("{n}", found)}
                </span>
              </div>
              {/* the same columns as the Products page table */}
              <div className="gsearch__table-head" aria-hidden="true">
                <span>{t("products.colName")}</span>
                <span>{t("products.colBrand")}</span>
                <span>{t("products.colCategory")}</span>
                <span>{t("products.colStatus")}</span>
                <span>{t("products.colReplacement")}</span>
              </div>
              <ul className="gsearch__list gsearch__list--table">
                {products.slice(0, PRODUCT_LIMIT).map((p) => {
                  const key = `p${p.id}`;
                  const i = indexOf(key); // -1: not a link (no page of its own)
                  const name = (
                    <>
                      {p.image_url && (
                        <span className="gsearch__pthumb">
                          <img src={p.image_url} alt="" loading="lazy" />
                        </span>
                      )}
                      <span className="gsearch__text">
                        <span className="gsearch__title">{p.name}</span>
                        {p.item_no && p.item_no !== p.name && <span className="gsearch__meta">{p.item_no}</span>}
                      </span>
                    </>
                  );
                  return (
                    <li
                      key={key}
                      className={`gsearch__prow${i < 0 ? " is-static" : ""}${i >= 0 && i === active ? " is-active" : ""}`}
                      onMouseMove={i >= 0 ? () => i !== active && setActive(i) : undefined}
                    >
                      {i >= 0 ? (
                        // the whole row opens the product; the replacement link sits above it
                        <a
                          href={rows[i].href}
                          className="gsearch__pname"
                          onClick={(e) => {
                            e.preventDefault();
                            go(rows[i].href);
                          }}
                        >
                          {name}
                        </a>
                      ) : (
                        <span className="gsearch__pname">{name}</span>
                      )}
                      <span className="gsearch__pmeta">{[p.brand, p.category].filter(Boolean).join(" · ")}</span>
                      <span className="gsearch__pcell gsearch__pbrand">{p.brand}</span>
                      <span className="gsearch__pcell gsearch__pcat">{p.category}</span>
                      <span className="gsearch__pcell gsearch__pstatus">
                        <AvailabilityBadge status={p.availability_status} />
                      </span>
                      <span className="gsearch__pcell gsearch__prepl">
                        {p.replacement_name ? (
                          <a
                            href={replacementLink(p)}
                            className="gsearch__replacement"
                            onClick={(e) => {
                              e.preventDefault();
                              go(replacementLink(p));
                            }}
                          >
                            {p.replacement_name} <span aria-hidden="true">→</span>
                          </a>
                        ) : (
                          <span className="gsearch__none" aria-label={t("products.replacementNone")}>
                            —
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {seriesHits.length > 0 && (
            <div className="gsearch__group">
              <div className="gsearch__group-head">
                <span>{t("search.series")}</span>
              </div>
              <ul className="gsearch__list">
                {seriesHits.map((s) =>
                  row(
                    `s${s.id}`,
                    <>
                      <span className="gsearch__thumb">
                        {s.image_url ? <img src={s.image_url} alt="" loading="lazy" /> : <SearchIcon />}
                      </span>
                      <span className="gsearch__text">
                        <span className="gsearch__title">{s.name}</span>
                        <span className="gsearch__meta">{[s.brand, s.typeLabel].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="gsearch__go" aria-hidden="true">
                        ↵
                      </span>
                    </>
                  )
                )}
              </ul>
            </div>
          )}

          {categoryHits.length > 0 && (
            <div className="gsearch__group">
              <div className="gsearch__group-head">
                <span>{t("search.categories")}</span>
              </div>
              <ul className="gsearch__list">
                {categoryHits.map((c) =>
                  row(
                    `c${c.id}`,
                    <>
                      <span className="gsearch__thumb gsearch__thumb--plain">#</span>
                      <span className="gsearch__text">
                        <span className="gsearch__title">{typeName(c, lang)}</span>
                      </span>
                      <span className="gsearch__go" aria-hidden="true">
                        ↵
                      </span>
                    </>
                  )
                )}
              </ul>
            </div>
          )}

          {rows.some((r) => r.key === "all") && (
            <ul className="gsearch__list gsearch__list--all">
              {row(
                "all",
                <span className="gsearch__all">
                  {products.length > PRODUCT_LIMIT
                    ? t("search.seeAllCount").replace("{n}", found)
                    : t("search.seeAll").replace("{q}", query)}{" "}
                  <span aria-hidden="true">→</span>
                </span>
              )}
            </ul>
          )}

          {nothing && (
            <div className="gsearch__empty">
              <p className="gsearch__empty-title">{t("search.noResult").replace("{q}", query)}</p>
              <p>{t("search.noResultHint")}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => go(`/contacts?interest=products&topic=${encodeURIComponent(query)}#quote`)}
              >
                {t("search.ask")} <span className="btn-arrow">→</span>
              </button>
            </div>
          )}
        </div>

        <div className="gsearch__foot" aria-hidden="true">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> {t("search.keyMove")}
          </span>
          <span>
            <kbd>Enter</kbd> {t("search.keyOpen")}
          </span>
          <span>
            <kbd>Esc</kbd> {t("search.keyClose")}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
