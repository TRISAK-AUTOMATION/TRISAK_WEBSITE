import { Link } from "react-router-dom";
import { objectPositionStyle } from "../utils/imagePosition.js";

export const projectHref = (slug, id) => `/automation-solution/${slug}/projects/${id}`;
// all past projects of every solution on one page (pages/OurWork.jsx)
export const WORK_URL = "/projects";

/**
 * Past work for one automation solution, as cards: photo, client, title and
 * the result in one line. A project with its own write-up (`body`) opens its
 * page (pages/SolutionProject.jsx); one without is a plain card. A project
 * carrying its own `slug` (the all-work page) links under that solution.
 */
export default function ProjectCards({ projects, slug, readLabel }) {
  return (
    <ul className="sol-work__grid">
      {projects.map((p) => {
        const inner = (
          <>
            <div className="sol-work__media">
              {p.image && <img src={p.image} alt="" loading="lazy" decoding="async" style={objectPositionStyle(p.imagePosition)} />}
            </div>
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
          <li key={`${p.slug || slug}-${p.id}`} className="sol-work__card">
            {p.body ? (
              <Link to={projectHref(p.slug || slug, p.id)} className="sol-work__link">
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
