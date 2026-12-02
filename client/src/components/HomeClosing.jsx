import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import ContactIcon from "./contactIcons.jsx";
import { DEFAULT_LINE_ID, lineHref, telHref } from "../utils/contactDefaults.js";

/**
 * Home: the closing section. A blue card (the same world as the "Why TRISAK"
 * band at the top of the page) in its own section above the footer:
 * the closing title and a line on the left, "Request a quotation" and
 * "Contact us" on the right, and quick channels underneath — call, LINE and
 * email, from the same Contacts content the footer and Contacts page use.
 *
 * title: [line1, line2] (admin-editable on Home); labels: home.closing
 */
export default function HomeClosing({ title, labels, photo }) {
  const [contacts, setContacts] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .getContactsPageContent()
      .then((c) => alive && setContacts(c))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const plain = (field, fallback = "") => (contacts && contacts[field]) || fallback;
  const phone = plain("head_office_phone");
  const email = plain("head_office_email");
  const lineId = plain("line_id", DEFAULT_LINE_ID);
  const lineUrl = plain("line_url") || (lineId ? lineHref(lineId) : "");

  const channels = [
    phone && { key: "phone", icon: "phone", label: labels.call, value: phone, href: telHref(phone) },
    lineUrl && { key: "line", icon: "chat", label: "LINE", value: lineId, href: lineUrl, external: true },
    email && { key: "mail", icon: "mail", label: labels.email, value: email, href: `mailto:${email}` },
  ].filter(Boolean);

  return (
    <section className="home-closing" aria-labelledby="home-closing-title">
      <div className="container">
        <div className="home-closing__card">
          {photo && (
            <div className="home-closing__photo" aria-hidden="true">
              <img src={photo} alt="" loading="lazy" decoding="async" />
            </div>
          )}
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

          {channels.length > 0 && (
            <ul className="home-closing__channels" aria-label={labels.channelsLabel}>
              {channels.map((c) => (
                <li key={c.key}>
                  <a
                    href={c.href}
                    className="home-closing__channel"
                    {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    <span className="home-closing__channel-icon">
                      <ContactIcon name={c.icon} size={18} />
                    </span>
                    <span className="home-closing__channel-text">
                      <span className="home-closing__channel-label">{c.label}</span>
                      <span className="home-closing__channel-value">{c.value}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
