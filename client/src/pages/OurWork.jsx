import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import HeroBgMedia from "../components/HeroBgMedia.jsx";
import HomeClosing from "../components/HomeClosing.jsx";
import ProjectCards from "../components/SolutionProjects.jsx";
import { discussHref } from "./AutomationSolution.jsx";
import { api } from "../api/client.js";
import { localizeSolutionDetail } from "../utils/solutionDetail.js";

const SOLUTIONS_URL = "/automation-solution";

// All past projects of every solution on one page (/projects), in solution
// order, from each solution's solutions.detail.projects (Admin > Automation Solution).
export default function OurWork() {
  const { t, lang } = useLanguage();
  // undefined = still loading, null = failed
  const [rows, setRows] = useState(undefined);
  const [content, setContent] = useState(null);
  useEffect(() => {
    api
      .getAutomationSolutionContent()
      .then(setContent)
      .catch(() => setContent(null));
    api
      .getSolutions()
      .then((r) => setRows(r || []))
      .catch(() => setRows(null));
  }, []);

  const projects = (rows || []).flatMap((r) =>
    (localizeSolutionDetail(r.detail, lang)?.projects || []).map((p) => ({ ...p, slug: r.slug })),
  );

  // the admin's own photo (Admin > Our Work), else the first project's photo
  const heroImage = content?.work_hero_image || projects.find((p) => p.image)?.image || "";
  const heroPos = content?.work_hero_image ? content.work_hero_position : null;

  return (
    <>
      <section className={`hero hero--compact hero--brand sol-hero work-hero${heroImage ? " hero--has-bg" : ""}`}>
        {heroImage && (
          <>
            <HeroBgMedia src={heroImage} position={heroPos} />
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
              <span className="hero-brand__title">{t("automationSolution.detailProjects")}</span>
            </h1>
            <p className="hero__sub">{t("automationSolution.workLede")}</p>
          </div>
        </div>
      </section>

      {rows !== undefined && (
        <section className="section sol-work">
          <div className="container">
            {projects.length > 0 ? (
              <ProjectCards projects={projects} readLabel={t("automationSolution.readProject")} />
            ) : (
              <p className="sol-work__empty">{t("automationSolution.workEmpty")}</p>
            )}
          </div>
        </section>
      )}

      <HomeClosing
        id="work-closing-title"
        title={t("automationSolution.ctaTitle")}
        labels={{ sub: t("automationSolution.ctaSub") }}
        actions={[
          { to: discussHref(t("automationSolution.heroTitle")), label: t("automationSolution.discuss"), primary: true },
          { to: SOLUTIONS_URL, label: t("automationSolution.heroTitle") },
        ]}
      />
    </>
  );
}
