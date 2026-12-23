import { useEffect, useRef, useState } from "react";
import { objectPositionStyle } from "../utils/imagePosition.js";
import { Link } from "react-router-dom";
import Reveal from "./Reveal.jsx";
import HomeClosing from "./HomeClosing.jsx";
import { Icon } from "./WhyTrisak.jsx";

/** Counts up to `to` the first time it scrolls into view (instant with reduced motion). */
function CountUp({ to, duration = 1400, delay = 0, group = false }) {
  const ref = useRef(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!el || still || !("IntersectionObserver" in window)) return undefined;
    setValue(0);
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const start = performance.now() + delay;
        const tick = (now) => {
          const p = Math.max(0, Math.min(1, (now - start) / duration));
          setValue(Math.round(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -15% 0px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration, delay]);

  // `group`: thousands separated ("1000+" reads "1,000+")
  return <span ref={ref}>{group ? value.toLocaleString("en-US") : value}</span>;
}

/**
 * "Today": closes the scroll story — years in automation as one large
 * number, the intro paragraph, and the key statistics in a single row.
 */
// `renderStat` lets Admin > About Us swap a statistic's label + number for edit boxes.
/**
 * A statistic's value: the number counts up (after the years have), anything
 * after it ("+", "%", the unit) stays put, the plus sign in the accent colour.
 */
function StatValue({ num, unit, unitSep, delay }) {
  const text = `${num ?? ""}`;
  const m = text.match(/^(\d[\d,]*)(.*)$/);
  const value = m ? Number(m[1].replace(/,/g, "")) : NaN;
  const tail = (m ? m[2] : "") + (unit ? unitSep(unit) + unit : "");
  const parts = tail.split(/(\+)/).map((p, i) => (p === "+" ? <span key={i} className="today__plus">+</span> : p));
  if (!m || !Number.isSafeInteger(value)) return <>{text}{parts}</>;
  return (
    <>
      <CountUp to={value} duration={1300} delay={delay} group={m[1].includes(",") || tail.trim().startsWith("+")} />
      {parts}
    </>
  );
}

// `since`: the founding year, as the start of the line under the years
// ({ label, year, today }); left out when the timeline has none.
export function TodaySection({ eyebrow, years, yearsLabel, body, stats, unitSep, renderStat, since }) {
  return (
    <section className="today">
      <Reveal className="container today__inner">
        <div className="today__lead">
          <span className="story__eyebrow">{eyebrow}</span>
          {years ? (
            <p className="today__years">
              <span className="today__num">
                <CountUp to={years} />
              </span>
              <span className="today__unit">{yearsLabel}</span>
            </p>
          ) : null}
          {since && (
            <p className="today__since">
              <span>
                {since.label} {since.year}
              </span>
              <span className="today__since-line" aria-hidden="true" />
              <span className="today__since-now">{since.today}</span>
            </p>
          )}
        </div>
        <div className="today__copy">
          <p className="today__body">{body}</p>
          {stats.length > 0 && (
            <dl className="today__stats" style={{ "--n": stats.length }}>
              {stats.map((s, i) => (
                <div key={s.id}>
                  {renderStat ? (
                    renderStat(s)
                  ) : (
                    <>
                      <dt>{s.label}</dt>
                      <dd>
                        <StatValue num={s.num} unit={s.unit} unitSep={unitSep} delay={900 + i * 180} />
                      </dd>
                    </>
                  )}
                </div>
              ))}
            </dl>
          )}
        </div>
      </Reveal>
    </section>
  );
}

/**
 * "Our Experience": one slide at a time (copy on the left, photo fading in
 * on the right). Advances on its own every AUTOPLAY_MS (paused while hovered
 * or focused, and off with reduced motion); also the arrows, dots, a swipe or ←/→.
 * A slide without its own photo takes the i-th Experience photo (cycling
 * when there are fewer photos than slides). `logos` shows on a slide with `brands: true`.
 */
const AUTOPLAY_MS = 6000;

/**
 * The admin-edited slides (about_content.exp_slides, see migration 063) in the
 * shape WorkSection takes, for one language — each text falls back to the
 * other language. With nothing saved, `fallback` (the built-in slides) is used.
 */
export function localizeExpSlides(text, lang, fallback) {
  let list;
  try {
    list = JSON.parse(text || "[]");
  } catch {
    list = [];
  }
  if (!Array.isArray(list) || !list.length) return fallback;
  const other = lang === "th" ? "en" : "th";
  const tr = (o, key) => o?.[`${key}_${lang}`] || o?.[`${key}_${other}`] || "";
  return list.map((s) => ({
    title: [tr(s, "title1"), tr(s, "title2")],
    tagline: tr(s, "tagline"),
    body: tr(s, "body"),
    features: (s.features || []).map((f) => ({ icon: f.icon, label: tr(f, "label") })),
    cta: s.cta_to && tr(s, "cta_label") ? { label: tr(s, "cta_label"), to: s.cta_to } : null,
    brands: !!s.brands,
    image: s.image || "",
    imagePosition: s.image_position || null,
  }));
}

export function WorkSection({ label, slides, photos, labels, logos }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef(null);
  const count = slides.length;

  // one timer per slide, so a manual change restarts the countdown
  useEffect(() => {
    if (paused || count < 2 || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [index, paused, count]);

  const go = (step) => setIndex((i) => (i + step + count) % count);
  const slideLabel = (i) => labels.slide.replace("{n}", i + 1).replace("{total}", count);

  return (
    <section className="work">
      <div
        className="xp"
        role="region"
        aria-roledescription="carousel"
        aria-label={labels.region}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          else if (e.key === "ArrowLeft") go(-1);
        }}
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchX.current = null;
        }}
      >
        <div className="xp__viewport">
          <div className="xp__track" style={{ transform: `translateX(${-index * 100}%)` }}>
            {slides.map((s, i) => (
              <article
                key={i}
                className={`xp__slide${i === index ? " is-active" : ""}`}
                aria-roledescription="slide"
                aria-label={slideLabel(i)}
                aria-hidden={i === index ? undefined : "true"}
                inert={i === index ? undefined : ""}
              >
                {(s.image || photos.length > 0) && (
                  <img
                    className="xp__photo"
                    src={s.image || photos[i % photos.length]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    style={s.image ? objectPositionStyle(s.imagePosition) : undefined}
                  />
                )}
                <div className="container xp__copy">
                  <span className="xp__eyebrow">{label}</span>
                  <h2 className="xp__title">
                    {s.title[0]}
                    <em>{s.title[1]}</em>
                  </h2>
                  <p className="xp__tagline">{s.tagline}</p>
                  <p className="xp__body">{s.body}</p>
                  {s.features?.length > 0 && (
                    <ul className="xp__features">
                      {s.features.map((f, k) => (
                        <li key={k}>
                          <Icon name={f.icon} />
                          <span>{f.label}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {s.brands && logos && <div className="xp__logos">{logos}</div>}
                  {s.cta &&
                    (/^https?:\/\//i.test(s.cta.to) ? (
                      <a href={s.cta.to} className="xp__cta" target="_blank" rel="noopener noreferrer">
                        {s.cta.label} <span className="btn-arrow" aria-hidden="true">→</span>
                      </a>
                    ) : (
                      <Link to={s.cta.to} className="xp__cta">
                        {s.cta.label} <span className="btn-arrow" aria-hidden="true">→</span>
                      </Link>
                    ))}
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="xp__nav">
          <button type="button" className="xp__arrow" onClick={() => go(-1)} aria-label={labels.prev}>
            <Chevron dir="left" />
          </button>
          {slides.map((_, i) => (
            <button
              type="button"
              key={i}
              className={`xp__dot${i === index ? " is-active" : ""}`}
              onClick={() => setIndex(i)}
              aria-label={slideLabel(i)}
              aria-current={i === index ? "true" : undefined}
            />
          ))}
          <button type="button" className="xp__arrow" onClick={() => go(1)} aria-label={labels.next}>
            <Chevron dir="right" />
          </button>
        </div>
      </div>
    </section>
  );
}

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** Partners + call to action as one closing band. */
// The same blue closing card as Home and Automation Solution, with the
// partner brands as white marks under the text.
export function ClosingSection({ eyebrow, title, sub, logos, contactLabel, productsLabel }) {
  return (
    <HomeClosing
      id="history-closing-title"
      eyebrow={eyebrow}
      title={title}
      labels={{ sub }}
      actions={[
        { to: "/contacts", label: contactLabel, primary: true },
        { to: "/products", label: productsLabel },
      ]}
    >
      <div className="home-closing__logos">{logos}</div>
    </HomeClosing>
  );
}
