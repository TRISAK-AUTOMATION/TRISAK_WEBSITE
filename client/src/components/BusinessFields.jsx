import { useEffect, useRef, useState } from "react";
import { Icon } from "./WhyTrisak.jsx";
import { objectPositionStyle } from "../utils/imagePosition.js";

// Built-in photo per field, used when Admin > About Us has none for it.
export const FIELD_IMAGES = [
  "/images/solutions/hmi-plc.webp",
  "/images/solutions/robotics.webp",
  "/images/solutions/drive-motion.webp",
  "/images/solutions/smart-factory.webp",
];

const pad = (n) => String(n).padStart(2, "0");

const AUTO_MS = 3500; // how long each field stays on the stage when it plays by itself
const photo = (f, i) => f.image || FIELD_IMAGES[i % FIELD_IMAGES.length];

/**
 * About Us page: "Our Business Fields" on a navy band. Desktop: the four
 * fields as a numbered list (tabs) beside one large photo stage that shows
 * the chosen field — hover, focus, click or ↑/↓ picks one. Small screens:
 * each field opens out under its own row instead. Copy comes from
 * translations (history.biz*);
 * `logos` shows with the first field.
 *
 * With the stage on screen (desktop) the fields play by themselves, one
 * every AUTO_MS, the active row's underline filling as the timer. Moving the
 * mouse onto a row picks it and holds it there until the mouse leaves the
 * list (a cursor merely resting where the page scrolls to does not count);
 * keyboard focus holds it too. Not on small screens
 * (every field is open there anyway) or with reduced motion.
 */
export default function BusinessFields({ title, lede, fields, logos }) {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const bodyRef = useRef(null);
  const count = fields.length;
  const [canAuto, setCanAuto] = useState(false);
  const [inView, setInView] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = bodyRef.current;
    if (!el || !window.matchMedia || typeof IntersectionObserver === "undefined") return undefined;
    const mq = window.matchMedia("(min-width: 861px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setCanAuto(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => {
      mq.removeEventListener?.("change", sync);
      io.disconnect();
    };
  }, []);

  const playing = canAuto && inView && !paused && count > 1;
  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => setActive((a) => (a + 1) % count), AUTO_MS);
    return () => clearTimeout(id);
  }, [playing, active, count]);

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
          onFocus={(e) => e.target.matches?.(":focus-visible") && setPaused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
        >
          <ol
            className={`bf__list${playing ? " is-playing" : ""}`}
            style={{ "--bf-auto": `${AUTO_MS}ms` }}
            role="tablist"
            aria-orientation="vertical"
            onPointerLeave={() => setPaused(false)}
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
                  onPointerMove={(e) => {
                    if (!(e.pointerType === "mouse" && (e.movementX || e.movementY))) return;
                    setPaused(true);
                    if (i !== active) setActive(i);
                  }}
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
                  {photo(f, i) && <img className="bf__inline-photo" src={photo(f, i)} alt="" loading="lazy" style={f.image ? objectPositionStyle(f.imagePosition) : undefined} />}
                  <p className="bf__stage-body">{f.body}</p>
                  {i === 0 && logos && <div className="bf__logos">{logos}</div>}
                </div>
              </li>
            ))}
          </ol>

          <div className="bf__stage" id="bf-stage" role="tabpanel" aria-labelledby={`bf-tab-${active}`}>
            {fields.map((f, i) => (
              <div key={i} className={`bf__slide${i === active ? " is-active" : ""}`} aria-hidden={i === active ? undefined : "true"} inert={i === active ? undefined : ""}>
                {photo(f, i) && <img className="bf__photo" src={photo(f, i)} alt="" loading="lazy" decoding="async" style={f.image ? objectPositionStyle(f.imagePosition) : undefined} />}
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
