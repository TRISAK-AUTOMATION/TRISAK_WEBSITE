import { useEffect, useRef, useState } from "react";

const headerHeight = () => document.querySelector(".site-header")?.offsetHeight || 0;

// a dot's name: the section's aria-label, else its first heading
const sectionName = (el, i) =>
  el.getAttribute("aria-label") || el.querySelector("h1, h2")?.textContent?.trim() || String(i + 1);

/**
 * Fixed on the right: ↑, one dot per <section> directly inside `rootRef`,
 * ↓. The arrows scroll to the previous / next section, a dot to its own.
 * The active dot follows the scroll (the section under the reading line,
 * 40% down the screen). Sections are re-read on every scroll, so ones that
 * render later (after the data loads) are picked up.
 */
// `selector` picks the parts (default: the root's own <section> children).
export default function SectionNav({ rootRef, labels, selector = ":scope > section" }) {
  const [names, setNames] = useState([]);
  const [current, setCurrent] = useState(0);
  const sections = useRef([]);

  useEffect(() => {
    let frame = 0;
    const render = () => {
      frame = 0;
      const list = [...(rootRef.current?.querySelectorAll(selector) || [])];
      sections.current = list;
      const line = window.innerHeight * 0.4;
      let at = 0;
      list.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) at = i;
      });
      setCurrent(at);
      const next = list.map(sectionName);
      setNames((prev) => (prev.join("\n") === next.join("\n") ? prev : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(render);
    };
    render();
    // content below loads after mount; one late pass catches it without a scroll
    const late = setTimeout(render, 1500);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      clearTimeout(late);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [rootRef, selector]);

  const goTo = (i) => {
    const el = sections.current[i];
    if (!el) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    // a part with its own scroll-margin (under a sticky bar) keeps clear of it
    const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || headerHeight();
    const top = el.getBoundingClientRect().top + window.scrollY - margin;
    window.scrollTo({ top, behavior: still ? "auto" : "smooth" });
  };

  if (names.length < 2) return null;
  const last = names.length - 1;

  return (
    <nav className="section-nav" aria-label={labels.label}>
      <button type="button" className="section-nav__arrow" onClick={() => goTo(current - 1)} disabled={current === 0} aria-label={labels.prev}>
        <Arrow up />
      </button>
      <ol className="section-nav__dots">
        {names.map((name, i) => (
          <li key={i}>
            <button
              type="button"
              className={`section-nav__dot${i === current ? " is-active" : ""}`}
              onClick={() => goTo(i)}
              aria-label={name}
              aria-current={i === current ? "true" : undefined}
              title={name}
            />
          </li>
        ))}
      </ol>
      <button type="button" className="section-nav__arrow" onClick={() => goTo(current + 1)} disabled={current === last} aria-label={labels.next}>
        <Arrow />
      </button>
    </nav>
  );
}

function Arrow({ up = false }) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d={up ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"} />
    </svg>
  );
}
