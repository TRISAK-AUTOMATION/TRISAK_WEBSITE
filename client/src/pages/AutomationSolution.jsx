import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { api } from "../api/client.js";
import Reveal from "../components/Reveal.jsx";
import ContactIcon from "../components/contactIcons.jsx";
import { Icon as StepIcon } from "../components/WhyTrisak.jsx";

// One icon per engineering-process step, in order (same set as History's
// "How we work").
export const STEP_ICONS = ["consult", "design", "box", "wrench", "check", "headset"];

/**
 * Engineering-process steps: the admin-edited list (process_steps JSON) when
 * there is one, otherwise the built-in steps. Each language falls back to the
 * other, so a step translated only once still shows.
 */
export function parseProcessSteps(text) {
  try {
    const list = JSON.parse(text || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

// Contact page link that pre-selects "Automation Solution" and names the
// solution in the message (read by ContactForm), landing on the form.
export const discussHref = (name) =>
  `/contacts?interest=automation_solution&topic=${encodeURIComponent(name)}#quote`;

const isInternal = (url) => url.startsWith("/") && !url.startsWith("//");

export default function AutomationSolution() {
  const { t, lang } = useLanguage();
  const staticSolutions = t("automationSolution.solutions");
  const builtInProcess = t("automationSolution.process");

  const [heroContent, setHeroContent] = useState(null);
  const [dbSolutions, setDbSolutions] = useState(null);
  const [brands, setBrands] = useState([]);
  const [brokenImages, setBrokenImages] = useState({});
  const [active, setActive] = useState("");

  useEffect(() => {
    api
      .getAutomationSolutionContent()
      .then(setHeroContent)
      .catch(() => setHeroContent(null));
    api
      .getBrands()
      .then((rows) => setBrands(Array.isArray(rows) ? rows : []))
      .catch(() => setBrands([]));
    api
      .getSolutions()
      .then((rows) => setDbSolutions(rows && rows.length ? rows : null))
      .catch(() => setDbSolutions(null));
  }, []);

  // Reads `${field}_${lang}` from the admin-editable
  // automation_solution_page_content row, falling back to the
  // built-in translation if the DB row isn't loaded yet (or unedited).
  const hc = (field, fallback) => {
    if (!heroContent) return fallback;
    const value = heroContent[`${field}_${lang}`];
    return value || fallback;
  };

  // Existing blocks retain their canonical content. When Thai content has
  // been entered in the admin editor, use it for the Thai public view and
  // gracefully fall back to canonical content for legacy blocks.
  const solutions = dbSolutions || staticSolutions;
  const other = lang === "th" ? "en" : "th";
  const dbSteps = parseProcessSteps(heroContent?.process_steps);
  const process = dbSteps.length
    ? dbSteps.map((step) => ({
        icon: step.icon,
        label: step[`label_${lang}`] || step[`label_${other}`] || "",
        desc: step[`desc_${lang}`] || step[`desc_${other}`] || "",
        image: step.image || "",
      }))
    : builtInProcess.map((step, i) => ({ ...step, icon: STEP_ICONS[i] }));
  // the hero photo: the admin's own, else the first solution's photo
  const heroBgImage = heroContent?.hero_bg_image || solutions.find((x) => x.image_url)?.image_url || "";
  const heroIsVideo = /\.mp4($|\?)/i.test(heroBgImage);
  const values = t("automationSolution.heroValues");
  // An empty Thai list ([]) also falls back to the English one.
  const solutionText = (solution, field) => {
    if (lang !== "th") return solution[field];
    const thValue = solution[`${field}_th`];
    return (Array.isArray(thValue) ? thValue.length > 0 : thValue) ? thValue : solution[field];
  };

  // Highlight the jump-nav chip of the solution currently mid-screen.
  const slugs = solutions.map((s) => s.slug).join("|");
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    slugs.split("|").forEach((slug) => {
      const el = document.getElementById(slug);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [slugs]);

  // Reading progress through the solutions list, drawn as a line along the
  // bottom of the jump nav (CSS reads --p, 0–1). One rAF per scroll frame.
  const navRef = useRef(null);
  useEffect(() => {
    const list = document.querySelector(".sol-list");
    const nav = navRef.current;
    if (!list || !nav) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = list.getBoundingClientRect();
      const span = r.height - window.innerHeight * 0.5;
      const p = Math.min(1, Math.max(0, (window.innerHeight * 0.5 - r.top) / Math.max(1, span)));
      nav.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [slugs]);

  // On narrow screens the chip row scrolls sideways: keep the active chip in view.
  useEffect(() => {
    const chip = active && document.querySelector(`.sol-nav__chip[href="#${CSS.escape(active)}"]`);
    const row = chip?.parentElement;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  const jumpTo = (e, slug) => {
    const el = document.getElementById(slug);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${slug}`);
  };

  return (
    <>
      <section className="as-hero">
        {heroBgImage && (
          <div className="as-hero__media" aria-hidden="true">
            {heroIsVideo ? (
              <video src={heroBgImage} autoPlay muted loop playsInline />
            ) : (
              <img src={heroBgImage} alt="" fetchpriority="high" decoding="async" />
            )}
          </div>
        )}
        <span className="as-hero__swoosh as-hero__swoosh--left" aria-hidden="true" />
        <span className="as-hero__swoosh as-hero__swoosh--right" aria-hidden="true" />

        <div className="container as-hero__top">
          <span className="as-hero__meta">{hc("hero_meta", t("automationSolution.heroMeta"))}</span>
          <h1 className="as-hero__title">
            <span className="as-hero__line">{hc("hero_title", t("automationSolution.heroTitle"))}</span>
            <span className="as-hero__line as-hero__accent">{t("automationSolution.heroAccent")}</span>
          </h1>
          <p className="as-hero__sub">{hc("hero_sub", t("automationSolution.heroSub"))}</p>

          {brands.length > 0 && (
            <ul className="as-hero__brands" aria-label={t("automationSolution.heroBrands")}>
              {brands.map((b) => (
                <li key={b.id}>
                  <Link to={`/products/${b.slug}`} className="as-hero__brand">
                    {b.logo_url ? <img src={b.logo_url} alt={b.name} /> : <span>{b.name}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          <ul className="as-hero__values">
            {values.map((v) => (
              <li key={v.label}>
                <StepIcon name={v.icon} />
                <span>{v.label}</span>
              </li>
            ))}
          </ul>
        </div>

        {process.length > 0 && (
          <div className="container as-hero__steps-wrap">
            <ol className="as-hero__steps" aria-label={hc("process_title", t("automationSolution.processTitle"))} style={{ "--n": process.length }}>
              {process.map((step, i) => (
                <li className="as-step" key={i} style={{ "--i": i }}>
                  <div className={`as-step__visual${step.image ? "" : " as-step__visual--icon"}`}>
                    {step.image ? (
                      <img src={step.image} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <StepIcon name={step.icon || "check"} />
                    )}
                  </div>
                  <h3 className="as-step__title">
                    <span className="as-step__num">{i + 1}</span>
                    {step.label}
                  </h3>
                  <p className="as-step__desc">{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <nav className="sol-nav" ref={navRef} aria-label={t("automationSolution.navLabel")}>
        <span className="sol-nav__progress" aria-hidden="true" />
        <div className="container sol-nav__inner">
          {solutions.map((s) => (
            <a
              key={s.slug}
              href={`#${s.slug}`}
              className={`sol-nav__chip ${active === s.slug ? "is-active" : ""}`}
              aria-current={active === s.slug ? "location" : undefined}
              onClick={(e) => jumpTo(e, s.slug)}
            >
              {solutionText(s, "name")}
            </a>
          ))}
        </div>
      </nav>

      <section className="section sol-list">
        <div className="container">
          {solutions.map((s, i) => {
            const name = solutionText(s, "name");
            const relatedLabel = (lang === "th" && s.related_label_th) || s.related_label || t("automationSolution.relatedProducts");
            return (
              <Reveal as="article" className={`solution-block ${i % 2 ? "solution-block--flip" : ""}`} key={s.slug} id={s.slug}>
                <div className="solution-block__visual" aria-hidden="true">
                  {s.image_url && !brokenImages[s.slug] ? (
                    <img
                      src={s.image_url}
                      alt=""
                      className="solution-block__image"
                      loading="lazy"
                      decoding="async"
                      style={{
                        objectPosition: `${s.image_position_x ?? 50}% ${s.image_position_y ?? 50}%`,
                      }}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [s.slug]: true }))}
                    />
                  ) : (
                    <span className="solution-block__glyph">{name.charAt(0)}</span>
                  )}
                </div>
                <div className="solution-block__content">
                  <h2>{name}</h2>
                  <p className="solution-block__summary">{solutionText(s, "summary")}</p>

                  <div className="solution-block__lists">
                    <div>
                      <h3 className="solution-block__list-title">{t("automationSolution.servicesLabel")}</h3>
                      <ul className="solution-block__services">
                        {(solutionText(s, "services") || []).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="solution-block__benefits">
                      <h3 className="solution-block__list-title">{t("automationSolution.benefitsLabel")}</h3>
                      <ul>
                        {(solutionText(s, "benefits") || []).map((item, bi) => (
                          <li key={item} style={{ "--i": bi }}>
                            <span className="solution-block__tick" aria-hidden="true">
                              <ContactIcon name="check" size={14} />
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="solution-block__actions">
                    <Link to={discussHref(name)} className="btn btn-primary">
                      {t("automationSolution.discuss")} <span className="btn-arrow">→</span>
                    </Link>
                    <Link to={`/automation-solution/${s.slug}`} className="btn">
                      {t("automationSolution.more")}
                    </Link>
                    {s.related_url &&
                      (isInternal(s.related_url) ? (
                        <Link to={s.related_url} className="solution-block__link">
                          {relatedLabel}
                          <ContactIcon name="arrow" size={16} />
                        </Link>
                      ) : (
                        <a href={s.related_url} className="solution-block__link" target="_blank" rel="noopener noreferrer">
                          {relatedLabel}
                          <ContactIcon name="external" size={16} />
                        </a>
                      ))}
                    {s.brochure_url && (
                      <a href={s.brochure_url} className="solution-block__link" target="_blank" rel="noopener noreferrer">
                        <ContactIcon name="download" size={16} />
                        {t("automationSolution.brochure")}
                      </a>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="cta-band history-cta">
        <Reveal className="container cta-band__wrap">
          <h2>{t("automationSolution.ctaTitle")}</h2>
          <p className="history-cta__sub">{t("automationSolution.ctaSub")}</p>
          <div className="history-cta__actions">
            <Link to={discussHref(t("automationSolution.heroTitle"))} className="btn btn-primary">
              {t("common.contactUs")} <span className="btn-arrow">→</span>
            </Link>
            <Link to="/products" className="btn">
              {t("common.viewProducts")}
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
