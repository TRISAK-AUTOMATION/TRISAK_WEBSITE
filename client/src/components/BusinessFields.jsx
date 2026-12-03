import { useEffect, useRef, useState } from "react";
import { Icon } from "./WhyTrisak.jsx";

// Built-in photo per field, used when Admin > History has none for it.
export const FIELD_IMAGES = [
  "/images/solutions/hmi-plc.webp",
  "/images/solutions/robotics.webp",
  "/images/solutions/drive-motion.webp",
  "/images/solutions/smart-factory.webp",
];

// while the list and stage are on screen, the next field shows after this long
const AUTOPLAY_MS = 5000;

const pad = (n) => String(n).padStart(2, "0");
const photo = (f, i) => f.image || FIELD_IMAGES[i % FIELD_IMAGES.length];

/**
 * History page: "Our Business Fields" on a navy band. Desktop: the four
 * fields as a numbered list (tabs) beside one large photo stage that shows
 * the chosen field — hover, focus, click or ↑/↓ picks one. Once on screen it
 * moves to the next field every AUTOPLAY_MS (paused while the list is
 * pointed at or anything is focused; off with reduced motion and on small screens). Small screens:
 * each field opens out under its own row instead. Copy comes from
 * translations (history.biz*);
 * `logos` shows with the first field.
 */
export default function BusinessFields({ title, lede, fields, logos }) {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const bodyRef = useRef(null);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);
  const count = fields.length;

  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // one timer per field, so picking one by hand restarts the countdown
  useEffect(() => {
    if (!inView || paused || count < 2) return undefined;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce), (max-width: 860px)").matches;
    if (still) return undefined;
    const id = setTimeout(() => setActive((a) => (a + 1) % count), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [active, inView, paused, count]);

  const pick = (i) => {
    setActive(i);
    tabs.current[i]?.focus();
  };

  const detail = (f, i) => (
    <>
      <span className="bf__stage-icon">
        <Icon name={f.icon} />
      </span>
      <h3 className="bf__stage-title">{f.title}</h3>
      <p className="bf__stage-body">{f.body}</p>
    </>
  );

  return (
    <section className="bf">
      <div className="container">
        <header className="bf__head">
          <h2 className="bf__title">{title}</h2>
          {lede && <p className="bf__lede">{lede}</p>}
        </header>

        <div
          className="bf__body"
          ref={bodyRef}
          onFocus={() => setPaused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
        >
          <ol
            className="bf__list"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            role="tablist"
            aria-orientation="vertical"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") pick((active + 1) % count);
              else if (e.key === "ArrowUp") pick((active - 1 + count) % count);
              else return;
              e.preventDefault();
            }}
          >
            {fields.map((f, i) => (
              <li key={i} className={`bf__item${i === active ? " is-active" : ""}`}>
                <button
                  type="button"
                  ref={(el) => (tabs.current[i] = el)}
                  className="bf__tab"
                  role="tab"
                  id={`bf-tab-${i}`}
                  aria-selected={i === active}
                  aria-controls="bf-stage"
                  tabIndex={i === active ? 0 : -1}
                  onClick={() => setActive(i)}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                >
                  <span className="bf__num">{pad(i + 1)}</span>
                  <span className="bf__tab-title">{f.title}</span>
                  <span className="bf__tab-icon">
                    <Icon name={f.icon} />
                  </span>
                </button>
                {/* small screens: the field opens out right here */}
                <div className="bf__inline">
                  {photo(f, i) && <img className="bf__inline-photo" src={photo(f, i)} alt="" loading="lazy" />}
                  <p className="bf__stage-body">{f.body}</p>
                  {i === 0 && logos && <div className="bf__logos">{logos}</div>}
                </div>
              </li>
            ))}
          </ol>

          <div className="bf__stage" id="bf-stage" role="tabpanel" aria-labelledby={`bf-tab-${active}`}>
            {fields.map((f, i) => (
              <div key={i} className={`bf__slide${i === active ? " is-active" : ""}`} aria-hidden={i === active ? undefined : "true"} inert={i === active ? undefined : ""}>
                {photo(f, i) && <img className="bf__photo" src={photo(f, i)} alt="" loading="lazy" decoding="async" />}
                {i === 0 && logos && <div className="bf__logos bf__logos--corner">{logos}</div>}
                <div className="bf__stage-copy">
                  {detail(f, i)}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
