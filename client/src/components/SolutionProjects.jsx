import { Link } from "react-router-dom";

export const projectHref = (slug, id) => `/automation-solution/${slug}/projects/${id}`;

/**
 * Past work for one automation solution, as cards: photo, client, title and
 * the result in one line. A project with its own write-up (`body`) opens its
 * page (pages/SolutionProject.jsx); one without is a plain card.
 */
export default function ProjectCards({ projects, slug, readLabel }) {
  return (
    <ul className="sol-work__grid">
      {projects.map((p) => {
        const inner = (
          <>
            <div className="sol-work__media">{p.image && <img src={p.image} alt="" loading="lazy" decoding="async" />}</div>
            <div className="sol-work__copy">
              {p.client && <span className="sol-work__client">{p.client}</span>}
              <h3 className="sol-work__title">{p.title}</h3>
              {p.result && <p className="sol-work__result">{p.result}</p>}
              {p.body && (
                <span className="sol-work__more">
                  {readLabel} <span className="btn-arrow" aria-hidden="true">→</span>
                </span>
              )}
            </div>
          </>
        );
        return (
          <li key={p.id} className="sol-work__card">
            {p.body ? (
              <Link to={projectHref(slug, p.id)} className="sol-work__link">
                {inner}
              </Link>
            ) : (
              <div className="sol-work__link">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
