import { useRef } from "react";
import { Link } from "react-router-dom";
import useInView from "../hooks/useInView.js";

/**
 * Home: the closing section. A blue card (the same world as the "Why TRISAK"
 * band at the top of the page) in its own section above the footer:
 * the closing title and a line on the left, "Request a quotation" and
 * "Contact us" on the right. Phone, LINE and email are not repeated here:
 * the footer right below carries them. Behind the buttons, a faint white
 * line drawing of a control system (HMI, SCADA, PLC, drive, motor on one
 * network), the same technical-drawing language as the rest of Home.
 *
 * title: [line1, line2] (admin-editable on Home); labels: home.closing.
 * Other pages close with the same card: `actions` replaces the two buttons
 * ([{ to, label, primary }]), `id` names the heading, `eyebrow` is a small
 * line above it and `children` (e.g. brand logos) go under the text.
 */
export default function HomeClosing({ title, labels, actions, id = "home-closing-title", eyebrow, children }) {
  const buttons = actions || [
    { to: "/contacts?interest=products", label: labels.quote, primary: true },
    { to: "/contacts", label: labels.contact },
  ];
  const lines = Array.isArray(title) ? title.filter(Boolean) : [title];
  const cardRef = useRef(null);
  // the drawing traces itself in, then the text and buttons follow
  const inView = useInView(cardRef, { threshold: 0.35 });
  return (
    <section className={`home-closing${inView ? " is-in" : ""}`} aria-labelledby={id}>
      <div className="container">
        <div className="home-closing__card" ref={cardRef}>
          <span className="home-closing__drawing" aria-hidden="true" />
          <span className="home-closing__sweep" aria-hidden="true" />

          <div className="home-closing__main">
            <div className="home-closing__text">
              {eyebrow && <span className="home-closing__eyebrow">{eyebrow}</span>}
              <h2 id={id}>
                {lines.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </h2>
              <p>{labels.sub}</p>
              {children}
            </div>
            <div className="home-closing__actions">
              {buttons.map((b) => {
                const cls = `home-closing__btn${b.primary ? " home-closing__btn--primary" : ""}`;
                const body = (
                  <>
                    {b.label}
                    {b.primary && <span aria-hidden="true">→</span>}
                  </>
                );
                // { onClick } opens something on the page (e.g. a form) instead of a link
                return b.onClick ? (
                  <button key={b.key || b.label} type="button" className={cls} onClick={b.onClick}>
                    {body}
                  </button>
                ) : (
                  <Link key={b.to} to={b.to} className={cls}>
                    {body}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
