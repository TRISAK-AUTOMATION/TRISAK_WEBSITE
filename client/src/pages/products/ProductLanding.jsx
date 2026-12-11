import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client.js";
import ContactIcon from "../../components/contactIcons.jsx";
import Breadcrumb from "../../components/Breadcrumb.jsx";
import HeroSlideshow from "../../components/HeroSlideshow.jsx";
import Reveal from "../../components/Reveal.jsx";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { PRODUCT_LANDINGS, lt } from "../../data/productLandings.js";

// UI labels of these pages (the page content itself is in data/productLandings.js)
const UI = {
  quote: { en: "Request a quote", th: "ขอใบเสนอราคา" },
  askPrice: { en: "Ask for a price", th: "ดูสินค้าและสอบถามราคา" },
  seriesLabel: { en: "Series", th: "Series แนะนำ" },
  managedBy: { en: "Handled by", th: "ดูแลโดย" },
  askBrand: { en: "Ask about", th: "สอบถาม" },
  apps: { en: "Applications", th: "Applications" },
  appsTitle: { en: "Relays across industry", th: "ใช้งาน Relay ในอุตสาหกรรม" },
  pickEyebrow: { en: "Quick selection", th: "Quick selection" },
  need: { en: "What you need", th: "ความต้องการ" },
  suggested: { en: "Suggested series", th: "Series แนะนำ" },
  note: {
    en: "Series shown are examples. Models and availability can change, so please check with our team before ordering.",
    th: "Series ที่แสดงเป็นตัวอย่าง รุ่นและสถานะจำหน่ายอาจเปลี่ยนแปลง กรุณาสอบถามทีมงานก่อนสั่งซื้อ",
  },
};

const quoteHref = (topic) => `/contacts?interest=products&topic=${encodeURIComponent(topic)}`;

/**
 * Sales page for one product type: /products/inverter | servo (by `page`).
 */
export default function ProductLanding({ page }) {
  const { t, lang } = useLanguage();
  const p = PRODUCT_LANDINGS[page];
  const L = (v) => lt(v, lang);
  const [heroImages, setHeroImages] = useState([]);
  const [heroPositions, setHeroPositions] = useState(null);
  const [logos, setLogos] = useState({}); // brand slug → logo_url (admin Brands)

  // same hero photos as the other product pages
  useEffect(() => {
    let alive = true;
    api
      .getProductsPageContent()
      .then((c) => {
        if (!alive) return;
        const imgs = Array.isArray(c?.hero_bg_images) && c.hero_bg_images.length ? c.hero_bg_images : c?.hero_bg_image ? [c.hero_bg_image] : [];
        setHeroImages(imgs);
        setHeroPositions(c?.hero_bg_positions || null);
      })
      .catch(() => {});
    if (p.brands)
      api
        .getBrands()
        .then((rows) => alive && Array.isArray(rows) && setLogos(Object.fromEntries(rows.map((r) => [r.slug, r.logo_url]))))
        .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const title = L(p.title);
  // chips under the hero: section jumps (relay categories / brands)
  const jumps = p.categories
    ? p.categories.map((c) => ({ href: `#${c.id}`, label: c.tag }))
    : p.brands.map((b) => ({ href: `#${b.id}`, label: b.name }));

  return (
    <>
      <section className={`hero hero--compact hero--products hero--brand guide-hero${heroImages.length ? " hero--has-bg" : ""}`}>
        {heroImages.length > 0 && (
          <>
            <HeroSlideshow images={heroImages} positions={heroPositions} />
            <div className="hero__bg-scrim" aria-hidden="true" />
          </>
        )}
        <div className="hero__grid-overlay" aria-hidden="true" />
        <div className="container hero__content hero-brand">
          <div className="hero-brand__text">
            <span className="hero__meta">{L(p.meta)}</span>
            <h1>
              <span className="hero-brand__title">{title}</span>
            </h1>
            <p className="hero__sub">{L(p.tagline)}</p>
            {p.intro && <p className="landing-hero__intro">{L(p.intro)}</p>}
            <div className="hero__actions">
              <Link to={quoteHref(p.quoteTopic)} className="btn btn-primary">
                {L(UI.quote)} <span className="btn-arrow">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <nav className="guide-bar" aria-label={title}>
        <div className="container guide-bar__inner">
          {p.tabs && (
            <div className="guide-bar__types">
              {p.tabs.map((tab) => (
                <Link key={tab.to} to={tab.to} className={`guide-chip${tab.to.endsWith(`/${page}`) ? " is-active" : ""}`}>
                  {L(tab.label)}
                </Link>
              ))}
            </div>
          )}
          <div className={p.tabs ? "guide-bar__brands" : "guide-bar__types"}>
            {jumps.map((j) => (
              <a key={j.href} href={j.href} className={`guide-chip${p.tabs ? " guide-chip--brand" : ""}`}>
                {j.label}
              </a>
            ))}
          </div>
        </div>
      </nav>

      <div className="landing">
        <div className="container">
          <Breadcrumb
            items={[
              { label: t("nav.home"), to: "/" },
              { label: t("nav.products"), to: "/products" },
              { label: title },
            ]}
          />

          {p.categories && (
            <section className="landing-block" aria-labelledby="landing-cats-title">
              <LandingHead head={p.categoriesHead} id="landing-cats-title" L={L} />
              <div className="landing-cats">
                {p.categories.map((c, i) => (
                  <Reveal as="article" className="landing-cat" id={c.id} key={c.id} style={{ transitionDelay: `${(i % 3) * 60}ms` }}>
                    <span className="landing-cat__tag">{c.tag}</span>
                    {c.title && <h3>{L(c.title)}</h3>}
                    {c.text && <p>{L(c.text)}</p>}
                    {c.series.length > 0 && (
                      <ul className="landing-series" aria-label={L(UI.seriesLabel)}>
                        {/* a series is a name, or { name, href } when it has its own page */}
                        {c.series.map((s) => (
                          <li key={s.name || s}>{s.href ? <Link to={s.href}>{s.name}</Link> : s}</li>
                        ))}
                      </ul>
                    )}
                    <Link className="landing-cat__link" to={quoteHref(`${p.quoteTopic} ${c.tag}`)}>
                      {L(UI.askPrice)} →
                    </Link>
                  </Reveal>
                ))}
              </div>
            </section>
          )}

          {p.brands && (
            <section className="landing-block" aria-labelledby="landing-brands-title">
              <LandingHead head={p.brandsHead} id="landing-brands-title" L={L} />
              {p.brands.map((b) => (
                <Reveal as="article" className="landing-brand" id={b.id} key={b.id}>
                  <header className="landing-brand__head">
                    <h3 className="landing-brand__name">
                      {logos[b.id] ? <img className="landing-brand__logo" src={logos[b.id]} alt={b.name} /> : b.name}
                    </h3>
                    {b.team && (
                      <span className="landing-brand__team">
                        {L(UI.managedBy)} <b>{b.team}</b>
                      </span>
                    )}
                  </header>
                  <div className="landing-brand__body">
                    <div className="landing-brand__aside">
                      <div className="landing-brand__aside-in">
                        {b.intro && <p>{L(b.intro)}</p>}
                        <ul>
                          {b.points.map((pt, i) => (
                            <li key={i}>{L(pt)}</li>
                          ))}
                        </ul>
                        {p.brandAsk !== false && (
                          <Link to={quoteHref(`${b.name} ${p.quoteTopic}`)} className="btn btn-primary">
                            {L(UI.askBrand)} {b.name} {p.quoteTopic}
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="landing-brand__series">
                      {b.groups.map((g, gi) => (
                        <div key={gi}>
                          {g.label && <p className="landing-brand__group">{L(g.label)}</p>}
                          {g.text && <p className="landing-brand__gtext">{L(g.text)}</p>}
                          {g.cards ? (
                            <ul className="landing-acards">
                              {g.items.map((it) => (
                                <li key={it.name}>
                                  <div className="landing-acards__img">
                                    {it.img && <img src={it.img} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}
                                  </div>
                                  <b>{it.name}</b>
                                  <span>{L(it.use)}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                          <dl className="landing-slist">
                            {g.items.map((it, ii) => (
                              <div key={ii}>
                                <dt>{it.name}</dt>
                                <dd>
                                  {it.models && <span className="landing-slist__models">{it.models}</span>}
                                  {L(it.use)}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          )}
                          {g.note && <p className="landing-brand__note">{L(g.note)}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              ))}
            </section>
          )}
        </div>
      </div>

      {p.apps?.length > 0 && (
      <section className="landing-apps" aria-labelledby="landing-apps-title">
        <div className="container">
          <div className="landing-head">
            <span className="eyebrow">{L(UI.apps)}</span>
            <h2 id="landing-apps-title">{L(p.appsTitle || UI.appsTitle)}</h2>
          </div>
          <ul className={`landing-apps__grid landing-apps__grid--${p.apps.length}`}>
            {p.apps.map((a) => (
              <li key={a.title}>
                <b>{a.title}</b>
                <span>{L(a.text)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      )}

      {p.pick && (
        <section className="landing-block landing-pick" aria-labelledby="landing-pick-title">
          <div className="container landing-pick__grid">
            <div>
              <div className="landing-head">
                <span className="eyebrow">{L(UI.pickEyebrow)}</span>
                <h2 id="landing-pick-title">{L(p.pick.title)}</h2>
                <p>{L(p.pick.text)}</p>
              </div>
              {p.pick.whyTitle ? (
                // brand trust card, same look as the Contacts page "Authorized distributor" box
                <div className="contact-trust landing-trust">
                  <p className="contact-trust__head">
                    <ContactIcon name="badge" size={18} />
                    {L(p.pick.whyTitle)}
                  </p>
                  <ul className="landing-trust__list">
                    {p.pick.why.map((w, i) => (
                      <li key={i}>
                        <span className="landing-trust__logo">
                          {logos[w.brand] ? <img src={logos[w.brand]} alt={w.brand.toUpperCase()} /> : <b>{w.brand?.toUpperCase()}</b>}
                        </span>
                        {w.title && <b>{L(w.title)}</b>}
                        <span>{L(w.text)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <ul className="landing-why">
                  {p.pick.why.map((w, i) => (
                    <li key={i}>
                      <b>{L(w.title)}</b>
                      <span>{L(w.text)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="landing-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{L(UI.need)}</th>
                    {(p.pick.cols || [UI.suggested]).map((c) => (
                      <th scope="col" key={L(c)}>{L(c)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.pick.rows.map(([need, ...series]) => (
                    <tr key={L(need)}>
                      <td>{L(need)}</td>
                      {series.map((s, i) => (
                        <td key={i}>{L(s)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className="cta-band products-cta">
        <div className="products-cta__light" aria-hidden="true" />
        <Reveal className="container cta-band__wrap guide-cta">
          <div>
            <h2>{L(p.cta.title)}</h2>
            <p>{L(p.cta.text)}</p>
            {p.cta.bring && (
              <ul className="landing-bring">
                {p.cta.bring.map((b, i) => (
                  <li key={i}>{L(b)}</li>
                ))}
              </ul>
            )}
          </div>
          <Link to={quoteHref(p.quoteTopic)} className="btn btn-primary">
            {L(p.cta.button)} <span className="btn-arrow">→</span>
          </Link>
        </Reveal>
      </section>

      <div className="container">
        <p className="landing-note">{L(UI.note)}</p>
      </div>
    </>
  );
}

function LandingHead({ head, id, L }) {
  return (
    <div className="landing-head">
      <span className="eyebrow">{L(head.eyebrow)}</span>
      <h2 id={id}>{L(head.title)}</h2>
      {head.text && <p>{L(head.text)}</p>}
    </div>
  );
}
