import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import HeroBgMedia from "../components/HeroBgMedia.jsx";
import Reveal from "../components/Reveal.jsx";
import SectionLabel from "../components/SectionLabel.jsx";
import ProjectCards from "../components/SolutionProjects.jsx";
import { discussHref } from "./AutomationSolution.jsx";
import { api } from "../api/client.js";
import { localizeSolutionDetail } from "../utils/solutionDetail.js";

// One past project of a solution (/automation-solution/:slug/projects/:projectId),
// from that solution's solutions.detail.projects. Only projects with a write-up
// (`body`) link here; an unknown one goes back to the solution's work section.
export default function SolutionProject() {
  const { slug, projectId } = useParams();
  const { t, lang } = useLanguage();
  // undefined = still loading, null = failed
  const [rows, setRows] = useState(undefined);
  useEffect(() => {
    api
      .getSolutions()
      .then((r) => setRows(r || []))
      .catch(() => setRows(null));
  }, []);
  if (rows === undefined) return null;

  const row = (rows || []).find((r) => r.slug === slug);
  const detail = row ? localizeSolutionDetail(row.detail, lang) : null;
  const projects = detail?.projects || [];
  const project = projects.find((p) => p.id === projectId);
  const solutionUrl = `/automation-solution/${slug}`;
  if (!project) return <Navigate to={row ? `${solutionUrl}#projects` : "/automation-solution"} replace />;

  const solutionName = (lang === "th" && row.name_th) || row.name;
  const others = projects.filter((p) => p.id !== project.id);

  return (
    <>
      <section className={`hero hero--compact hero--centered${project.image ? " hero--has-bg" : ""}`}>
        {project.image && (
          <>
            <HeroBgMedia src={project.image} />
            <div className="hero__bg-scrim" aria-hidden="true" />
          </>
        )}
        <div className="hero__grid-overlay" aria-hidden="true" />
        <div className="container hero__content">
          <Link to={`${solutionUrl}#projects`} className="hero__meta">
            {solutionName}
          </Link>
          <h1>{project.title}</h1>
          {project.client && <p className="hero__sub">{project.client}</p>}
        </div>
      </section>

      <section className="section sol-case">
        <div className="container sol-case__inner">
          {project.result && <p className="sol-case__result">{project.result}</p>}
          <div className="sol-case__body">
            {project.body
              .split(/\n\s*\n/)
              .filter((para) => para.trim())
              .map((para, i) => (
                <p key={i}>{para.trim()}</p>
              ))}
          </div>
        </div>
      </section>

      {others.length > 0 && (
        <section className="section sol-work">
          <div className="container">
            <SectionLabel title={t("automationSolution.otherProjects")} />
            <ProjectCards projects={others} slug={slug} readLabel={t("automationSolution.readProject")} />
          </div>
        </section>
      )}

      <section className="cta-band history-cta">
        <Reveal className="container cta-band__wrap">
          <h2>{t("automationSolution.ctaTitle")}</h2>
          <p className="history-cta__sub">{t("automationSolution.ctaSub")}</p>
          <div className="history-cta__actions">
            <Link to={discussHref(solutionName)} className="btn btn-primary">
              {t("automationSolution.discuss")} <span className="btn-arrow">→</span>
            </Link>
            <Link to={solutionUrl} className="btn">
              {solutionName}
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}
