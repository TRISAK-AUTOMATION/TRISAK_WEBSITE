import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import HeroBgMedia from "../components/HeroBgMedia.jsx";
import HomeClosing from "../components/HomeClosing.jsx";
import SectionLabel from "../components/SectionLabel.jsx";
import ContactIcon from "../components/contactIcons.jsx";
import { Icon } from "../components/WhyTrisak.jsx";
import { discussHref, parseProcessSteps, STEP_ICONS } from "./AutomationSolution.jsx";
import { api } from "../api/client.js";
import { builtInSolutionDetail, localizeSolutionDetail } from "../utils/solutionDetail.js";
import ProjectCards from "../components/SolutionProjects.jsx";

const SOLUTIONS_URL = "/automation-solution";

// The service being read: the last one whose top has passed the upper third
// of the screen (the first one until any has).
function useServiceInView(count, slug) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    setActive(0);
    if (!count) return undefined;
    const els = [...Array(count)].map((_, i) => document.getElementById(`svc-${i}`)).filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight / 3;
      let i = 0;
      els.forEach((el, n) => {
        if (el.getBoundingClientRect().top <= line) i = n;
      });
      setActive(i);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [count, slug]);
  return active;
}

// One automation solution's own page (/automation-solution/:slug).
// Solutions and their page content come from the admin DB (solutions.detail);
// until it loads, or where a solution has no saved page, the built-in text
// (translations.js) is used. A solution with neither shows the hero only.
export default function SolutionPage() {
  const { slug } = useParams();
  const { t, lang } = useLanguage();
  // undefined = still loading, null = none / failed (use the built-in list)
  const [dbSolutions, setDbSolutions] = useState(undefined);
  useEffect(() => {
    api
      .getSolutions()
      .then((rows) => setDbSolutions(rows && rows.length ? rows : null))
      .catch(() => setDbSolutions(null));
    // the way of working, as on the Automation Solution page
    api
      .getAutomationSolutionContent()
      .then(setAsContent)
      .catch(() => setAsContent(null));
  }, []);
  const [asContent, setAsContent] = useState(null);
  const solutions = dbSolutions
    ? dbSolutions.map((r) => ({
        slug: r.slug,
        name: (lang === "th" && r.name_th) || r.name,
        summary: (lang === "th" && r.summary_th) || r.summary,
        detail: r.detail,
        image: r.image_url,
        imagePos: r.image_position_x != null ? `${r.image_position_x}% ${r.image_position_y ?? 50}%` : null,
      }))
    : t("automationSolution.solutions");
  const solution = solutions.find((s) => s.slug === slug);
  const detail = solution ? localizeSolutionDetail(solution.detail || builtInSolutionDetail(slug), lang) : null;
  const services = detail?.services || [];
  const projects = detail?.projects || [];
  const active = useServiceInView(services.length, slug);
  // on phones the tab row scrolls sideways: bring this solution's tab into view
  const tabsRef = useRef(null);
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector(".is-active");
    if (tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [slug, dbSolutions]);
  // a slug only the DB knows is not in the built-in list: wait for the DB
  if (!solution) return dbSolutions === undefined ? null : <Navigate to={SOLUTIONS_URL} replace />;
  // the page's own photo, else the solution's card photo (as on the overview)
  const heroImage = detail?.image || solution.image || "";
  const pad = (v) => String(v).padStart(2, "0");
  const otherLang = lang === "th" ? "en" : "th";
  const dbSteps = parseProcessSteps(asContent?.process_steps);
  const process = dbSteps.length
    ? dbSteps.map((step) => ({
        icon: step.icon,
        label: step[`label_${lang}`] || step[`label_${otherLang}`] || "",
        desc: step[`desc_${lang}`] || step[`desc_${otherLang}`] || "",
        image: step.image || "",
      }))
    : t("automationSolution.process").map((step, i) => ({ ...step, icon: STEP_ICONS[i] }));
  const asText = (field, fallback) => asContent?.[`${field}_${lang}`] || fallback;

  return (
    <>
      <section className={`hero hero--compact hero--brand sol-hero${heroImage ? " hero--has-bg" : ""}`}>
        {heroImage && (
          <>
            <HeroBgMedia src={heroImage} position={detail?.image ? detail.imagePosition : solution.imagePos} />
            <div className="hero__bg-scrim" aria-hidden="true" />
          </>
        )}
        <div className="hero__grid-overlay" aria-hidden="true" />
        <div className="container hero__content hero-brand">
          <div className="hero-brand__text">
            <Link to={SOLUTIONS_URL} className="hero__meta">
              {t("automationSolution.heroTitle")}
            </Link>
            <h1>
              <span className="hero-brand__title">{solution.name}</span>
            </h1>
            <p className="hero__sub">{detail?.tagline || solution.summary}</p>
            <div className="hero__actions">
              <Link to={discussHref(solution.name)} className="btn btn-primary">
                {t("automationSolution.discuss")} <span className="btn-arrow">→</span>
              </Link>
              {services.length > 0 && (
                <Link to="#svc-0" className="btn btn-light">
                  {t("automationSolution.detailServices")} <span className="btn-arrow">↓</span>
                </Link>
              )}
            </div>
          </div>
          {/* switch between the solutions without going back to the overview */}
          <nav className="hero-brand__row sol-hero__tabs" aria-label={t("automationSolution.navLabel")}>
            <div className="sol-hero__tabs-inner" ref={tabsRef}>
              {solutions.map((s) => (
                <Link
                  key={s.slug}
                  to={`${SOLUTIONS_URL}/${s.slug}`}
                  className={`sol-hero__tab${s.slug === slug ? " is-active" : ""}`}
                  aria-current={s.slug === slug ? "page" : undefined}
                >
                  {s.name}
                </Link>
              ))}
            </div>
          </nav>
        </div>
      </section>

      {detail && (
        <>
          <section className="section sol-scope">
            <div className="container sol-scope__grid">
              {/* status panel: one lamp per service, lit for the one on screen */}
              <aside className="sol-panel">
                <p className="sol-panel__title">{t("automationSolution.detailServices")}</p>
                <ol className="sol-panel__list">
                  {services.map((svc, i) => (
                    <li key={i}>
                      <Link
                        to={`#svc-${i}`}
                        className={`sol-panel__row${i === active ? " is-on" : ""}`}
                        aria-current={i === active ? "true" : undefined}
                      >
                        <span className="sol-panel__lamp" aria-hidden="true" />
                        {svc.title}
                      </Link>
                    </li>
                  ))}
                </ol>
                {projects.length > 0 ? (
                  <>
                    <Link to="#projects" className="btn btn-primary sol-panel__cta">
                      {t("automationSolution.seeWork")}
                    </Link>
                    <Link to={discussHref(solution.name)} className="sol-panel__link">
                      {t("automationSolution.discuss")} <span aria-hidden="true">→</span>
                    </Link>
                  </>
                ) : (
                  <Link to={discussHref(solution.name)} className="btn btn-primary sol-panel__cta">
                    {t("automationSolution.discuss")}
                  </Link>
                )}
              </aside>

              <div className="sol-scope__body">
                {services.map((svc, i) => (
                  <article className="sol-svc" id={`svc-${i}`} key={i}>
                    <header className="sol-svc__head">
                      <span className="sol-svc__icon">
                        <Icon name={svc.icon} />
                      </span>
                      <span className="sol-svc__titles">
                        <span className="sol-svc__num">
                          {pad(i + 1)} / {pad(services.length)}
                        </span>
                        <h3>{svc.title}</h3>
                      </span>
                    </header>
                    <ul className={`sol-svc__list${svc.items.length > 3 ? " sol-svc__list--2col" : ""}`}>
                      {svc.items.map((item, n) => (
                        <li key={n}>
                          <span className="sol-svc__tick" aria-hidden="true">
                            <ContactIcon name="check" size={14} />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* how a project runs, start to finish */}
          {process.length > 0 && (
            <section className="section sol-process">
              <div className="container">
                <SectionLabel
                  eyebrow={asText("process_eyebrow", t("automationSolution.processEyebrow"))}
                  title={asText("process_title", t("automationSolution.processTitle"))}
                />
                <ol className="as-hero__steps" style={{ "--n": process.length }}>
                  {process.map((step, i) => (
                    <li className="as-step" key={i} style={{ "--i": i }}>
                      <div className={`as-step__visual${step.image ? "" : " as-step__visual--icon"}`}>
                        {step.image ? (
                          <img src={step.image} alt="" loading="lazy" decoding="async" />
                        ) : (
                          <Icon name={step.icon || "check"} />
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
            </section>
          )}

          {projects.length > 0 && (
            <section className="section sol-work" id="projects">
              <div className="container">
                <SectionLabel title={t("automationSolution.detailProjects")} />
                <ProjectCards projects={projects} slug={slug} readLabel={t("automationSolution.readProject")} />
              </div>
            </section>
          )}

          <section className="section sol-gains">
            <div className="container sol-gains__grid">
              <SectionLabel title={t("automationSolution.detailBenefits")} lede={t("automationSolution.detailBenefitsLede")} />
              <ul className="sol-gains__list">
                {detail.benefits.map((b, i) => (
                  <li key={i}>
                    <span className="sol-gains__icon">
                      <Icon name={b.icon} />
                    </span>
                    <span className="sol-gains__text">
                      {b.text}
                      {b.desc && <small>{b.desc}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      <HomeClosing
        id="sol-closing-title"
        title={t("automationSolution.ctaTitle")}
        labels={{ sub: t("automationSolution.ctaSub") }}
        actions={[
          { to: discussHref(solution.name), label: t("automationSolution.discuss"), primary: true },
          { to: projects.length ? "#projects" : SOLUTIONS_URL, label: projects.length ? t("automationSolution.ctaWork") : t("automationSolution.heroTitle") },
        ]}
      />
    </>
  );
}
