import { useRef, useState } from "react";
import { Icon } from "./WhyTrisak.jsx";

// shortcut: stock photos stand in for each field; swap in real ones
// (products, robot, technician, warehouse / truck) when they're available.
const FIELD_IMAGES = [
  "/images/solutions/hmi-plc.webp",
  "/images/solutions/robotics.webp",
  "/images/solutions/drive-motion.webp",
  "/images/solutions/smart-factory.webp",
];

const pad = (n) => String(n).padStart(2, "0");

/**
 * History page: "Our Business Fields" on a navy band. Desktop: the four
 * fields as a numbered list (tabs) beside one large photo stage that shows
 * the chosen field — hover, focus, click or ↑/↓ picks one. Small screens:
 * each field opens out under its own row instead. A strip of advantages
 * closes the section. Copy comes from translations (history.biz*);
 * `logos` shows with the first field.
 */
export default function BusinessFields({ title, lede, fields, badges, logos }) {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const count = fields.length;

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
      {i === 0 && logos && <div className="bf__logos">{logos}</div>}
    </>
  );

  return (
    <section className="bf">
      <div className="container">
        <header className="bf__head">
          <h2 className="bf__title">{title}</h2>
          {lede && <p className="bf__lede">{lede}</p>}
        </header>

        <div className="bf__body">
          <ol
            className="bf__list"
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
                  {FIELD_IMAGES[i] && <img className="bf__inline-photo" src={FIELD_IMAGES[i]} alt="" loading="lazy" />}
                  <p className="bf__stage-body">{f.body}</p>
                  {i === 0 && logos && <div className="bf__logos">{logos}</div>}
                </div>
              </li>
            ))}
          </ol>

          <div className="bf__stage" id="bf-stage" role="tabpanel" aria-labelledby={`bf-tab-${active}`}>
            {fields.map((f, i) => (
              <div key={i} className={`bf__slide${i === active ? " is-active" : ""}`} aria-hidden={i === active ? undefined : "true"} inert={i === active ? undefined : ""}>
                {FIELD_IMAGES[i] && <img className="bf__photo" src={FIELD_IMAGES[i]} alt="" loading="lazy" decoding="async" />}
                <div className="bf__stage-copy">
                  <span className="bf__stage-num">
                    {pad(i + 1)} / {pad(count)}
                  </span>
                  {detail(f, i)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <ul className="bf__badges">
          {badges.map((b, i) => (
            <li key={i}>
              <Icon name={b.icon} />
              <span>
                {b.label}
                {b.sub && <small>{b.sub}</small>}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
