import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { objectPositionStyle } from "../utils/imagePosition.js";

// The pinned, scroll-driven version runs only on a large screen where motion
// is welcome; elsewhere the same content is a plain vertical story.
const PIN_QUERY = "(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";

// Scroll length of each phase, in sticky-viewport heights.
const CHAPTER_LEN = 0.5; // one company / year

// After the wheel / trackpad stops inside the timeline, the page eases to a
// year's resting point. A push past NUDGE (in chapters) from the current year
// moves to the next one in that direction, so one wheel step = one year; a
// smaller one settles back. At the first / last year, the same push outwards
// lets the page leave the timeline (back up / on down the page).
const SETTLE_DELAY = 140; // ms of quiet before settling
const NUDGE = 0.12;

/**
 * About Us opening as one scroll story: each timeline entry is a chapter —
 * the year rolls to the next one (odometer), its text fades in on the left,
 * over its photo filling the screen. The page continues normally after the
 * last chapter. Small screens get a plain vertical list.
 */
// `preview` (Admin > About Us): the same chapter view, standing still — the
// years below it switch chapters instead of scrolling the page.
export default function AboutUsStory({ photo, title, entries, labels, preview = false }) {
  const outerRef = useRef(null);
  const stickyRef = useRef(null);
  const geo = useRef({ h: 0 });
  // decided on the first render, so the entrance plays once, in the right layout
  const [mode, setMode] = useState(() =>
    typeof window !== "undefined" && window.matchMedia?.(PIN_QUERY).matches ? "pinned" : "flow"
  );
  const [chapter, setChapter] = useState(0);
  // past the last year's resting point: the story is about to scroll away
  const [past, setPast] = useState(false);
  const count = entries.length;
  const ready = photo != null; // null while the page data loads
  // opening: once the data is in, the copy rises in and the year rolls up
  // from 0000 (pinned view only; the admin preview just shows it)
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (entered || !ready || !count) return undefined;
    let f2 = 0;
    const f1 = requestAnimationFrame(() => {
      f2 = requestAnimationFrame(() => setEntered(true));
    });
    return () => {
      cancelAnimationFrame(f1);
      cancelAnimationFrame(f2);
    };
  }, [entered, ready, count]);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mq = window.matchMedia(PIN_QUERY);
    const update = () => setMode(mq.matches ? "pinned" : "flow");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (preview || mode !== "pinned" || !count) return undefined;
    const outer = outerRef.current;
    const sticky = stickyRef.current;
    let frame = 0;
    let settleTimer = 0;
    let rest = null; // the year the timeline last settled on

    // where the timeline is, in chapters: 0 = first year's resting point
    const position = () => {
      const { h } = geo.current;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const scrolled = Math.max(0, top - outer.getBoundingClientRect().top);
      return { x: scrolled / (CHAPTER_LEN * h) - 0.5, top };
    };
    const settle = () => {
      const { x, top } = position();
      // above or past the timeline: leave it alone
      if (x < -0.5 || x > count - 0.5) {
        rest = null;
        return;
      }
      if (rest === null) rest = Math.min(count - 1, Math.max(0, Math.round(x)));
      // a push outwards at either end leaves the timeline
      if ((rest === 0 && x < -NUDGE) || (rest === count - 1 && x > count - 1 + NUDGE)) {
        rest = null;
        return;
      }
      let target = rest;
      if (x > rest + NUDGE) target = Math.ceil(x - NUDGE);
      else if (x < rest - NUDGE) target = Math.floor(x + NUDGE);
      target = Math.min(count - 1, Math.max(0, target));
      rest = target;
      if (Math.abs(x - target) < 0.02) return;
      const { h } = geo.current;
      const outerTop = outer.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: outerTop - top + (target + 0.5) * CHAPTER_LEN * h, behavior: "smooth" });
    };
    const onScroll = () => {
      schedule();
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settle, SETTLE_DELAY);
    };

    const render = () => {
      frame = 0;
      const { h } = geo.current;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const scrolled = Math.max(0, top - outer.getBoundingClientRect().top);
      const into = scrolled / (CHAPTER_LEN * h);
      setChapter(Math.min(count - 1, Math.max(0, Math.floor(into))));
      setPast(into > count - 0.3);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    const measure = () => {
      geo.current.h = sticky.offsetHeight;
      outer.style.height = `${geo.current.h * (1 + count * CHAPTER_LEN)}px`;
      schedule();
    };

    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(settleTimer);
      outer.style.height = "";
    };
  }, [preview, mode, count]);

  const goTo = (i) => {
    if (preview) {
      setChapter(i);
      return;
    }
    const sticky = stickyRef.current;
    const top = parseFloat(getComputedStyle(sticky).top) || 0;
    const outerTop = outerRef.current.getBoundingClientRect().top + window.scrollY;
    const at = (i + 0.5) * CHAPTER_LEN * geo.current.h; // the year's resting point
    window.scrollTo({ top: outerTop - top + at, behavior: "smooth" });
  };

  const numeric = count > 0 && entries.every((m) => /^\d{4}$/.test(String(m.year).trim()));
  const current = entries[Math.min(chapter, count - 1)];

  // flow on small screens, and when the loaded timeline turns out empty
  if (!preview && (mode === "flow" || (ready && !count))) {
    return (
      <section className="story story--flow" aria-label={typeof title === "string" ? title : undefined} aria-busy={!ready}>
        <h1 className="story__page-title">{title}</h1>
        <ol className="container story__flow-list">
          {entries.map((m) => (
            <li key={m.id} className="story__flow-item">
              <span className="story__flow-year">{m.year}</span>
              <ChapterText m={m} />
              {m.products?.length ? (
                <ProductMarquee className="story__flow-image story__flow-image--product" products={m.products} />
              ) : (
                m.image && (
                  <img
                    className={`story__flow-image${m.archive ? " is-archive" : ""}`}
                    src={m.image}
                    alt=""
                    loading="lazy"
                    style={objectPositionStyle(m.imagePosition)}
                  />
                )
              )}
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section className={`story story--pinned${preview ? " story--preview" : entered ? " is-entered" : " is-entering"}`} ref={outerRef}
      aria-label={title}
      aria-busy={!ready}
      data-header-over={preview ? undefined : "dark"}
    >
      <div className="story__sticky" ref={stickyRef}>
        <h1 className="story__page-title">{title}</h1>

        {/* the chapter photo fills the screen behind the text, darkened like
            the home hero (scrim + faint grid) */}
        <div className="story__media" aria-hidden="true">
          {entries.map((m, i) => (
            <figure
              key={m.id}
              className={`story__shot${i === chapter ? " is-active" : ""}${m.products?.length ? " story__shot--product" : ""}${m.archive ? " is-archive" : ""}`}
            >
              {m.products?.length ? (
                // navy stage; the products themselves sit beside the text (.story__showcase)
                ready && m.image && <img className="story__shot-backdrop" src={m.image} alt="" decoding="async" />
              ) : m.image ? (
                ready && <img src={m.image} alt="" decoding="async" style={objectPositionStyle(m.imagePosition)} />
              ) : (
                <span className="story__shot-plate">
                  {m.logo ? <img src={m.logo} alt="" /> : <b>TRISAK</b>}
                </span>
              )}
            </figure>
          ))}
        </div>
        <div className="story__scrim" aria-hidden="true" />
        <div className="hero__grid-overlay story__grid" aria-hidden="true" />

        {/* year + text on the left */}
        <div className="container story__stage">
          <div className="story__copy">
            <div className="story__year" aria-live="polite" aria-label={current?.year}>
              {numeric ? (
                <Odometer value={preview || entered ? String(current.year).trim() : "0".repeat(String(current.year).trim().length)} />
              ) : (
                <span>{current?.year}</span>
              )}
            </div>
            <div className="story__chapters">
              {entries.map((m, i) => (
                <div
                  key={m.id}
                  className={`story__chapter${i === chapter ? " is-active" : ""}`}
                  aria-hidden={i === chapter ? undefined : "true"}
                >
                  <ChapterText m={m} short />
                </div>
              ))}
            </div>
            <nav className="story__years" aria-label={labels.chapters}>
              {entries.map((m, i) => (
                <button
                  type="button"
                  key={m.id}
                  className={`story__years-item${i === chapter ? " is-active" : ""}${i === chapter + 1 ? " is-next" : ""}`}
                  onClick={() => goTo(i)}
                  aria-current={i === chapter ? "step" : undefined}
                >
                  {m.year}
                </button>
              ))}
            </nav>
            {/* right column: brand level with the year, products from the title down to the timeline */}
            <div className="story__showcase" aria-hidden="true">
              {entries.map((m, i) =>
                m.products?.length ? (
                  <div key={m.id} className={`story__showcase-item${i === chapter ? " is-active" : ""}`}>
                    {m.logo && <img className="story__showcase-brand" src={m.logo} alt="" />}
                    {ready && <ProductMarquee className="story__showcase-products" products={m.products} />}
                  </div>
                ) : null
              )}
            </div>
          </div>

        </div>

        {/* mouse cue: stays through every year; fades once the story scrolls away */}
        {!preview && (
          <div className={`story__scroll-cue${past ? " is-hidden" : ""}`} aria-hidden="true">
            <span className="story__scroll-mouse" />
            <span className="story__scroll-label">{labels.scroll}</span>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * Product photos on an endless right-to-left belt. The list is rendered
 * twice (each copy at least the box's width) so the loop (track moves
 * -50%) has no seam; the copy is hidden from screen readers.
 */
function ProductMarquee({ products, className }) {
  const set = (copy) => (
    <div className="product-marquee__set" aria-hidden={copy ? "true" : undefined}>
      {products.map((src, i) => (
        <img key={i} src={src} alt="" decoding="async" />
      ))}
    </div>
  );
  return (
    <div className={`product-marquee ${className}`}>
      <div className="product-marquee__track" style={{ "--marquee-time": `${Math.max(products.length, 2) * 6}s` }}>
        {set(0)}
        {set(1)}
      </div>
    </div>
  );
}

// `short`: the scroll story shows the entry's short line when it has one
// (the full description stays in the plain list on small screens).
function ChapterText({ m, short = false }) {
  const text = short && m.summary ? m.summary : m.body;
  return (
    <>
      {/* the big brand mark sits in the picture when there is a product photo */}
      {m.logo && !(short && m.products?.length) && <img className="story__logo" src={m.logo} alt={m.brand || ""} />}
      <h2 className="story__title">{m.title}</h2>
      {text && <p className="story__body">{text}</p>}
      {m.tags?.length > 0 && (
        <ul className="story__tags">
          {m.tags.map((tag) => (
            <li key={tag}>
              <Link to={`/products?q=${encodeURIComponent(tag)}`}>{tag}</Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Each digit is a 0–9 strip that rolls to its value; later digits roll first. */
function Odometer({ value }) {
  return (
    <span className="odo" aria-hidden="true">
      {[...value].map((d, i) => (
        <span className="odo__col" key={i}>
          <span
            className="odo__strip"
            style={{ transform: `translateY(${-Number(d) * 10}%)`, transitionDelay: `${(value.length - 1 - i) * 60}ms` }}
          >
            {"0123456789".split("").map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}
