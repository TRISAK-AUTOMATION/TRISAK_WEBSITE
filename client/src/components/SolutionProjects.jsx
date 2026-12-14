import { objectPositionStyle } from "../utils/imagePosition.js";

// all past projects of every solution on one page (pages/OurWork.jsx)
export const WORK_URL = "/projects";

/** Past work as cards: photo, client, title, details and the result in one line. */
export default function ProjectCards({ projects }) {
  return (
    <ul className="sol-work__grid">
      {projects.map((p) => (
        <li key={`${p.slug}-${p.id}`} className="sol-work__card">
          <div className="sol-work__link">
            <div className="sol-work__media">
              {p.image && <img src={p.image} alt="" loading="lazy" decoding="async" style={objectPositionStyle(p.imagePosition)} />}
            </div>
            <div className="sol-work__copy">
              {p.client && <span className="sol-work__client">{p.client}</span>}
              <h3 className="sol-work__title">{p.title}</h3>
              {p.body && <p className="sol-work__body">{p.body}</p>}
              {p.result && <p className="sol-work__result">{p.result}</p>}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
