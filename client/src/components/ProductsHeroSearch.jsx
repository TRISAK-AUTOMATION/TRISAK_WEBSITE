import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client.js";
import ProductImage from "./ProductImage.jsx";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { productHref } from "../utils/productAvailability.js";
import { seriesHref, typeName } from "../utils/guide.js";

/**
 * Products page hero search: a large field with suggestions while typing
 * (series from the products guide, then matching models). Picking a
 * suggestion opens it; Enter / the Search button hands the text to the
 * page (`onSearch`), which fills the finder table below and scrolls to it.
 * Popular searches sit under the field, with a way to ask the team.
 */

const PRODUCT_LIMIT = 5;
const SERIES_LIMIT = 3;
const norm = (s) => String(s || "").toLowerCase();

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

export default function ProductsHeroSearch({ guide, examples = [], onSearch }) {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const listId = useId();
  const boxRef = useRef(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const query = q.trim();

  // models, a short pause after typing
  useEffect(() => {
    if (query.length < 2) {
      setProducts([]);
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    let live = true;
    const id = setTimeout(() => {
      api
        .getProducts({ q: query, limit: PRODUCT_LIMIT })
        .then((r) => live && setProducts(Array.isArray(r) ? r : []))
        .catch(() => live && setProducts([]))
        .finally(() => live && setLoading(false));
    }, 220);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [query]);

  const series = useMemo(
    () =>
      (guide?.types || []).flatMap((ty) =>
        (ty.series || []).map((s) => ({ ...s, type_slug: s.type_slug || ty.slug, typeLabel: typeName(ty, lang) }))
      ),
    [guide, lang]
  );
  const words = norm(query).split(/\s+/).filter(Boolean);
  const seriesHits =
    query.length < 2
      ? []
      : series
          .filter((s) => {
            const text = norm(`${s.name} ${s.slug} ${s.brand} ${s.typeLabel}`);
            return words.every((w) => text.includes(w));
          })
          .slice(0, SERIES_LIMIT);

  // a model with its own page opens it; otherwise its series page, else the finder
  const productLink = (p) => {
    if (p.has_page) return productHref(p);
    const s = p.series_slug && series.find((x) => x.slug === p.series_slug && (!p.brand_slug || x.brand_slug === p.brand_slug));
    return s ? seriesHref(s) : null;
  };

  const rows = [
    ...seriesHits.map((s) => ({ key: `s${s.id}`, href: seriesHref(s), kind: "series", item: s })),
    ...products.map((p) => ({ key: `p${p.id}`, href: productLink(p), kind: "product", item: p })),
  ];
  useEffect(() => setActive(-1), [query, products.length, seriesHits.length]);

  // close when clicking anywhere else
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!boxRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const submit = (term) => {
    const v = String(term ?? query).trim();
    if (!v) return;
    setOpen(false);
    onSearch(v);
  };
  const openRow = (row) => {
    setOpen(false);
    if (row.href) navigate(row.href);
    else submit(row.item.item_no || row.item.name);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "ArrowDown" && rows.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % rows.length);
    } else if (e.key === "ArrowUp" && rows.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? rows.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && active >= 0 && rows[active]) openRow(rows[active]);
      else submit();
    }
  };

  const showPanel = open && query.length >= 2;
  const nothing = !loading && rows.length === 0;

  return (
    <div className="phs" ref={boxRef}>
      <form
        className={`phs__field${showPanel ? " is-open" : ""}`}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <SearchIcon />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={t("products.heroSearchPlaceholder")}
          aria-label={t("products.heroSearchPlaceholder")}
          autoComplete="off"
          spellCheck="false"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-activedescendant={active >= 0 && rows[active] ? `${listId}-${rows[active].key}` : undefined}
        />
        {loading && <span className="phs__spinner" aria-hidden="true" />}
        <button type="submit" className="phs__submit">
          {t("products.heroSearchButton")}
        </button>
      </form>

      {showPanel && (
        <div className="phs__panel">
          {nothing ? (
            <div className="phs__empty">
              <p>{t("search.noResult").replace("{q}", query)}</p>
              <Link to={`/contacts?interest=products&topic=${encodeURIComponent(query)}#quote`} className="phs__ask">
                {t("search.ask")} <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            <>
              <ul className="phs__list" id={listId} role="listbox">
                {rows.map((row, i) => {
                  const it = row.item;
                  const isSeries = row.kind === "series";
                  return (
                    <li
                      key={row.key}
                      id={`${listId}-${row.key}`}
                      role="option"
                      aria-selected={i === active}
                      className={`phs__row${i === active ? " is-active" : ""}`}
                      onPointerMove={() => i !== active && setActive(i)}
                      onClick={() => openRow(row)}
                    >
                      <span className="phs__thumb">
                        <ProductImage src={it.image_url} />
                      </span>
                      <span className="phs__text">
                        <strong>{isSeries ? it.name : it.model || it.name}</strong>
                        <small>
                          {isSeries
                            ? `${t("search.series")} · ${it.brand} · ${it.typeLabel}`
                            : [it.brand, it.category].filter(Boolean).join(" · ")}
                        </small>
                      </span>
                      <span className="phs__kind">{isSeries ? t("search.series") : t("search.products")}</span>
                    </li>
                  );
                })}
              </ul>
              <button type="button" className="phs__all" onClick={() => submit()}>
                {t("search.seeAll").replace("{q}", query)} <span aria-hidden="true">→</span>
              </button>
            </>
          )}
        </div>
      )}

      <div className="phs__below">
        {examples.length > 0 && (
          <div className="phs__chips">
            <span>{t("search.popular")}</span>
            {examples.map((term) => (
              <button type="button" key={term} onClick={() => submit(term)}>
                {term}
              </button>
            ))}
          </div>
        )}
        <p className="phs__help">
          {t("products.heroHelp")}{" "}
          <Link to="/contacts?interest=products#quote">
            {t("products.heroHelpLink")} <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </div>
  );
}
