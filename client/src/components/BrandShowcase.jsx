import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import CategoryLineIcon, { isKnownCategoryIcon } from "./categoryIcons.jsx";
import { cachedGuide, loadGuide, seriesHref, typeHref, typeName } from "../utils/guide.js";

// Each card's glow takes the brand's own colour; anything else gets navy.
const BRAND_TINT = { omron: "#2b3990", yaskawa: "#0058b0", nitto: "#e60012" };
const MAX_TYPES = 2;
const MAX_SHOTS = 3;

// a product type's icon: its own, else a guess from its URL name
const ICON_GUESS = [
  [/enclosure|cabinet/, "enclosures"],
  [/sensor|level/, "sensors"],
  [/plc|hmi|controller/, "plc-hmi"],
  [/servo|motion/, "servo-motion"],
  [/inverter|drive/, "inverter"],
  [/robot/, "industrial-robot"],
  [/safety/, "safety"],
  [/network|iiot|it-/, "network"],
  [/power|energy/, "bolt"],
  [/software/, "cpu"],
];
export const iconFor = (type) =>
  isKnownCategoryIcon(type.icon_key) ? type.icon_key : ICON_GUESS.find(([re]) => re.test(type.slug))?.[1] || "gear";
// Logos are scaled to the same visual area (wide wordmarks shorter, stacked
// marks taller), within these bounds.
const LOGO_AREA = 56 * 190;
const LOGO_MAX_W = 210;
const LOGO_MAX_H = 76;

/**
 * Home: "Our brands". One card per brand: its logo at an even optical size,
 * "authorized distributor", a line on what it makes, the product types we
 * carry from it, and a row of its series (photo, else its type's icon) — all
 * from the series guide. The card is one big link (its catalog); the chips
 * and series tiles sit above it with their own links.
 *
 * Touches: a glow in the brand's colour follows the pointer over a card, the
 * card lifts and its corner arrow turns on hover, the series tiles rise one
 * after another, and cards rise in one after another as they come into view.
 */
export default function BrandShowcase({ brands }) {
  const { t, lang } = useLanguage();
  const labels = t("home.brandShowcase");
  const [guide, setGuide] = useState(cachedGuide);
  const [seen, setSeen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    let alive = true;
    loadGuide()
      .then((g) => alive && setGuide(g))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // per brand: the product types it has series in (most series first), and
  // a few of its series to show (those with a photo first)
  const coverage = useMemo(() => {
    const map = {};
    for (const type of guide?.types || []) {
      for (const s of type.series || []) {
        const entry = (map[s.brand_slug] ||= { types: [], series: [] });
        if (!entry.types.some((x) => x.slug === type.slug)) entry.types.push(type);
        entry.series.push({ ...s, icon: iconFor(type) });
      }
    }
    for (const entry of Object.values(map)) {
      entry.types.sort((a, b) => b.series.length - a.series.length);
      entry.series = entry.series
        .filter((s) => !s.is_legacy)
        .sort((a, b) => Boolean(b.image_url) - Boolean(a.image_url))
        .slice(0, MAX_SHOTS);
    }
    return map;
  }, [guide]);

  if (!brands.length) return null;

  return (
    <div className="brand-showcase" ref={rootRef}>
      {brands.map((b, i) => {
        const cover = coverage[b.slug];
        const shown = cover?.types.slice(0, MAX_TYPES) || [];
        const more = (cover?.types.length || 0) - shown.length;
        const blurb = labels.blurbs?.[b.slug];
        return (
          <article
            key={b.slug}
            id={`brand-${b.slug}`}
            className={`brand-card${seen ? " is-in" : ""}`}
            style={{ "--brand": BRAND_TINT[b.slug] || "#0d2997", "--i": i }}
            onPointerMove={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
              e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
            }}
          >
            <span className="brand-card__glow" aria-hidden="true" />
            {/* lit briefly when a company card above links here (GroupBanner) */}
            <span className="brand-card__ring" aria-hidden="true" />
            {/* says "the card goes somewhere" without a footer link */}
            <span className="brand-card__go" aria-hidden="true">
              <svg viewBox="0 0 20 20">
                <path d="M5 10h10M11 6l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>

            {/* the card's main link (its catalog): the logo, stretched over the whole card */}
            <Link to={`/products/${b.slug}`} className="brand-card__logo brand-card__main" aria-label={`${labels.viewProducts} ${b.name}`}>
              {b.logo_url ? <EvenLogo src={b.logo_url} alt="" /> : <span className="brand-card__wordmark">{b.name}</span>}
            </Link>

            <span className="brand-card__badge">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 1.5 13.5 4v4c0 3.2-2.3 5.6-5.5 6.5C4.8 13.6 2.5 11.2 2.5 8V4L8 1.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
                <path d="m5.6 8 1.7 1.7L10.6 6.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {labels.authorized}
            </span>

            {blurb && <p className="brand-card__blurb">{blurb}</p>}

            {shown.length > 0 && (
              <ul className="brand-card__types" aria-label={labels.typesLabel}>
                {shown.map((type) => (
                  <li key={type.slug}>
                    <Link to={`${typeHref(type.slug)}?brand=${b.slug}`} className="brand-card__chip">
                      {typeName(type, lang) || type.name}
                    </Link>
                  </li>
                ))}
                {more > 0 && <li className="brand-card__chip brand-card__chip--more">+{more}</li>}
              </ul>
            )}

            {cover?.series.length > 0 && (
              <ul className="brand-card__shots" aria-label={labels.seriesLabel}>
                {cover.series.map((s, k) => (
                  <li key={s.id} style={{ "--k": k }}>
                    <Link to={seriesHref(s)} className={`brand-shot${s.image_url ? "" : " brand-shot--icon"}`}>
                      <span className="brand-shot__media">
                        {s.image_url ? (
                          <img src={s.image_url} alt="" loading="lazy" decoding="async" draggable="false" />
                        ) : (
                          <CategoryLineIcon iconKey={s.icon} className="brand-shot__icon" />
                        )}
                      </span>
                      <span className="brand-shot__name">{s.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </article>
        );
      })}
    </div>
  );
}

/** A logo sized to the same visual area as the others, whatever its shape. */
function EvenLogo({ src, alt }) {
  const [size, setSize] = useState(null);
  return (
    <img
      src={src}
      alt={alt}
      draggable="false"
      style={size || undefined}
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (!w || !h) return;
        const ratio = w / h;
        let height = Math.sqrt(LOGO_AREA / ratio);
        height = Math.min(LOGO_MAX_H, height, LOGO_MAX_W / ratio);
        setSize({ height: `${Math.round(height)}px`, width: "auto" });
      }}
    />
  );
}
