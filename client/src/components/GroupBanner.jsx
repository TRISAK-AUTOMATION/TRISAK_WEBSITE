import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Chevron from "./Chevron.jsx";
import useInView from "../hooks/useInView.js";

const AUTOPLAY_MS = 6000;
const SWIPE_PX = 50;

/**
 * Home: "Why TRISAK" banner. A deep-blue band with the TRISAK GROUP title,
 * a short line and "Learn more" on the left; on the right, one white card
 * per group company (logo, n / total, name, text, its distributor
 * certificate), changed with the side arrows, the dots, the arrow keys or a
 * swipe. Cards advance on their own every few seconds (paused while the
 * pointer or focus is on the banner, and off with reduced motion).
 *
 * slides: [{ logo, logoHeight, title, body, certificate, certificateAlt, brands: [{ slug, name }] }]
 *   brands = the brands that company represents: links that scroll to their
 *   cards in the brands section below
 * labels: { eyebrow, title: [line1, line2], sub, learnMore, prev, next, certificate, represents }
 * next: the following section's heading, shown at the bottom of the band
 */
export default function GroupBanner({ slides, labels, moreHref = "/history", photo, next }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [still, setStill] = useState(false); // reduced motion: no autoplay
  const touchX = useRef(null);
  const certRef = useRef(null);
  const rootRef = useRef(null);
  // the first card's contents play in when the band is first seen
  const seen = useInView(rootRef, { threshold: 0.25 });
  const [cert, setCert] = useState(null); // the slide whose certificate is open

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return undefined;
    const update = () => setStill(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (active >= n) setActive(0);
  }, [n, active]);

  // one timer per card, so a manual change restarts the countdown
  useEffect(() => {
    if (paused || still || cert || n < 2) return undefined;
    const id = setTimeout(() => setActive((i) => (i + 1) % n), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [active, paused, still, cert, n]);

  if (!n) return null;
  const go = (step) => setActive((i) => (i + step + n) % n);
  // autoplay stays paused while the certificate is open (cert is set)
  const openCert = (s) => {
    setCert(s);
    certRef.current?.showModal();
  };
  const pad = (v) => String(v).padStart(2, "0");
  const playing = !paused && !still && !cert && n > 1;

  return (
    <section ref={rootRef} className={`group-banner${seen ? " is-seen" : ""}`} aria-labelledby="group-banner-title">
      {photo && (
        <div className="group-banner__photo" aria-hidden="true">
          <img src={photo} alt="" loading="lazy" decoding="async" />
        </div>
      )}

      <div
        className="container group-banner__inner"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
      >
        <div className="group-banner__intro">
          <span className="group-banner__eyebrow">{labels.eyebrow}</span>
          <h2 className="group-banner__title" id="group-banner-title">
            <span>{labels.title[0]}</span> <span>{labels.title[1]}</span>
          </h2>
          <p className="group-banner__sub">{labels.sub}</p>
          <Link to={moreHref} className="group-banner__more">
            {labels.learnMore}
            <span className="group-banner__more-arrow" aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="group-banner__side">
          <div
            className="group-banner__stage"
            role="region"
            aria-roledescription="carousel"
            aria-label={`${labels.title[0]} ${labels.title[1]}`}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") go(1);
              else if (e.key === "ArrowLeft") go(-1);
            }}
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - (touchX.current ?? 0);
              if (Math.abs(dx) > SWIPE_PX) go(dx < 0 ? 1 : -1);
              touchX.current = null;
            }}
          >
            <div className="group-banner__cards">
              {slides.map((s, i) => (
                <article
                  key={i}
                  className={`group-card${i === active ? " is-active" : ""}`}
                  aria-roledescription="slide"
                  aria-label={`${pad(i + 1)} / ${pad(n)}`}
                  aria-hidden={i === active ? undefined : "true"}
                  inert={i === active ? undefined : ""}
                >
                  <div className="group-card__text">
                    {s.logo && (
                      <img
                        className="group-card__logo"
                        src={s.logo}
                        alt=""
                        style={{ height: s.logoHeight ? Math.round(s.logoHeight * 0.78) : undefined }}
                        draggable="false"
                      />
                    )}
                    <span className="group-card__count">
                      {pad(i + 1)} / {pad(n)}
                    </span>
                    <h3 className="group-card__title">{s.title}</h3>
                    {s.body && <p className="group-card__body">{s.body}</p>}
                    {s.brands?.length > 0 && (
                      <div className="group-card__brands">
                        <span>{labels.represents}</span>
                        {s.brands.map((b) => (
                          <a key={b.slug} href={`#brand-${b.slug}`} className="group-card__brand" onClick={(e) => focusBrand(e, b.slug)}>
                            {b.name}
                            <span aria-hidden="true">↓</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                  <figure className="group-card__cert">
                    {s.certificate ? (
                      <button
                        type="button"
                        className="group-card__cert-btn"
                        onClick={() => openCert(s)}
                        aria-haspopup="dialog"
                        aria-label={`${labels.zoom || "View full size"}: ${s.title}`}
                      >
                        <img src={s.certificate} alt={s.certificateAlt || s.title} loading="lazy" decoding="async" draggable="false" />
                        <span className="group-card__cert-zoom" aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                            <circle cx="11" cy="11" r="7" />
                            <path d="M16.5 16.5 21 21M11 8v6M8 11h6" />
                          </svg>
                        </span>
                      </button>
                    ) : (
                      <span className="group-card__cert-empty">{labels.certificate}</span>
                    )}
                  </figure>
                </article>
              ))}
            </div>
  
            {n > 1 && (
              <>
                <button type="button" className="group-banner__arrow group-banner__arrow--prev" onClick={() => go(-1)} aria-label={labels.prev}>
                  <Chevron dir="left" />
                </button>
                <button type="button" className="group-banner__arrow group-banner__arrow--next" onClick={() => go(1)} aria-label={labels.next}>
                  <Chevron dir="right" />
                </button>
              </>
            )}
          </div>

          {/* under the card it changes: dots + time until the next card */}
          {n > 1 && (
            <div className="group-banner__nav">
              <div className="group-banner__dots">
                {slides.map((s, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`group-banner__dot${i === active ? " is-active" : ""}`}
                    onClick={() => setActive(i)}
                    aria-label={s.title}
                    aria-current={i === active ? "true" : undefined}
                  />
                ))}
              </div>
              <span className="group-banner__progress" aria-hidden="true">
                <i key={active} className={playing ? "is-running" : ""} style={{ animationDuration: `${AUTOPLAY_MS}ms` }} />
              </span>
            </div>
          )}
        </div>
      </div>

      {/* the next section's heading, in the band; its cards straddle the edge */}
      {next && <div className="container group-banner__next">{next}</div>}

      {/* certificate full size (Esc / backdrop / close button) */}
      <dialog
        ref={certRef}
        className="cert-dialog"
        aria-label={cert?.title || labels.certificate}
        onClick={(e) => e.target === certRef.current && certRef.current.close()}
        onClose={() => setCert(null)}
      >
        {cert && (
          <div className="cert-dialog__card">
            <button type="button" className="cert-dialog__close" onClick={() => certRef.current?.close()} aria-label={labels.close || "Close"}>
              <span aria-hidden="true">×</span>
            </button>
            <img src={cert.certificate} alt={cert.certificateAlt || cert.title} />
            <p className="cert-dialog__title">{cert.title}</p>
          </div>
        )}
      </dialog>
    </section>
  );
}

/** Scrolls to a brand's card below (BrandShowcase, id="brand-<slug>") and makes it glow briefly. */
function focusBrand(e, slug) {
  const card = document.getElementById(`brand-${slug}`);
  if (!card) return;
  e.preventDefault();
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  card.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  card.querySelector(".brand-card__main")?.focus({ preventScroll: true });
  // on the card's own ring element: React re-renders the card's class as it comes into view
  const ring = card.querySelector(".brand-card__ring");
  if (!ring) return;
  ring.classList.remove("is-flash");
  void ring.offsetWidth; // restart the glow when clicked again
  ring.classList.add("is-flash");
  clearTimeout(ring.flashTimer);
  ring.flashTimer = setTimeout(() => ring.classList.remove("is-flash"), 2200);
}
