import { Link } from "react-router-dom";

/**
 * Home: the closing section. A blue card (the same world as the "Why TRISAK"
 * band at the top of the page) in its own section above the footer:
 * the closing title and a line on the left, "Request a quotation" and
 * "Contact us" on the right. Phone, LINE and email are not repeated here:
 * the footer right below carries them. Behind the buttons, a faint white
 * line drawing of a control system (HMI, SCADA, PLC, drive, motor on one
 * network), the same technical-drawing language as the rest of Home.
 *
 * title: [line1, line2] (admin-editable on Home); labels: home.closing
 */
export default function HomeClosing({ title, labels }) {
  return (
    <section className="home-closing" aria-labelledby="home-closing-title">
      <div className="container">
        <div className="home-closing__card">
          <span className="home-closing__drawing" aria-hidden="true" />
          <span className="home-closing__sweep" aria-hidden="true" />

          <div className="home-closing__main">
            <div className="home-closing__text">
              <h2 id="home-closing-title">
                {title[0]}
                <br />
                {title[1]}
              </h2>
              <p>{labels.sub}</p>
            </div>
            <div className="home-closing__actions">
              <Link to="/contacts?interest=products" className="home-closing__btn home-closing__btn--primary">
                {labels.quote}
                <span aria-hidden="true">→</span>
              </Link>
              <Link to="/contacts" className="home-closing__btn">
                {labels.contact}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
