import { useRef } from "react";
import { Link } from "react-router-dom";
import { useStaggerIn } from "../hooks/useInView.js";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import { translations } from "../i18n/translations.js";
import FeatureIcon from "./featureIcons.jsx";

const pick = (lang, en, th) => (lang === "th" ? th || en : en) || "";
const isInternal = (url) => typeof url === "string" && url.startsWith("/");
const SOLUTIONS_PAGE = "/automation-solution";
// "HMI & PLC SOLUTIONS" → "hmi-plc-solutions": the id of that solution's block
// on the Automation Solution page
const slugify = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
/** A card that points at the solutions page (no #) goes straight to its own solution there. */
const cardHref = (pillar) =>
  pillar.linkUrl === SOLUTIONS_PAGE && slugify(pillar.title) ? `${SOLUTIONS_PAGE}#${slugify(pillar.title)}` : pillar.linkUrl;

/**
 * One Automation Solutions card. Used by the Home page (a link) and by the
 * admin's live preview (`preview` → a plain block, so nothing navigates).
 *
 * `pillar` is the API shape: { number, title, titleTh, description,
 * descriptionTh, features: [{ label, labelTh, icon }], imageUrl, imageAlt,
 * imageAltTh, linkUrl }.
 *
 * The picture is the card's full background, on its own layer (so it can zoom on
 * hover), placed by the admin's image position; text, headings and icons sit above
 * it on a soft readability scrim. A feature with no icon chosen uses the
 * solution's built-in set, and a card that links to the solutions page goes to
 * its own solution there (#slug).
 */
export function PillarCard({ pillar, index = 0, lang = "en", preview = false }) {
  const number = pillar.number || String(index + 1).padStart(2, "0");
  const alt = pick(lang, pillar.imageAlt, pillar.imageAltTh);
  // an icon not chosen in admin falls back to this solution's own set
  const fallbackIcons = FALLBACK_ASSETS[index]?.icons || [];
  const features = (pillar.features || []).map((f, j) => ({ ...f, icon: f.icon || fallbackIcons[j] || "" }));
  const hasImage = Boolean(pillar.imageUrl);
  const cardClass = `pillar-card${hasImage ? " pillar-card--bg" : ""}`;
  // JSON.stringify gives a safely quoted/escaped CSS string for the url()
  const photoStyle = hasImage
    ? {
        "--pc-bg": `url(${JSON.stringify(pillar.imageUrl)})`,
        "--pc-pos": `${pillar.imagePositionX ?? 50}% ${pillar.imagePositionY ?? 50}%`,
      }
    : undefined;
  const moreLabel = translations[lang]?.home?.pillarMore || translations.en.home.pillarMore;

  const inner = (
    <>
      {hasImage && <span className="pillar-card__photo" style={photoStyle} aria-hidden="true" />}
    <div className="pillar-card__inner">
      <div className="pillar-card__body">
        <span className="pillar-card__num">{number}</span>
        <h3>{pick(lang, pillar.title, pillar.titleTh)}</h3>
        <p>{pick(lang, pillar.description, pillar.descriptionTh)}</p>
        {features.length > 0 && (
          <ul className="pillar-card__features">
            {features.map((f, i) => (
              <li key={i}>
                <span className="pillar-card__icon">
                  <FeatureIcon icon={f.icon} />
                </span>
                <span className="pillar-card__label">{pick(lang, f.label, f.labelTh)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {!preview && (
        <span className="pillar-card__more">
          {moreLabel}
          <span aria-hidden="true">→</span>
        </span>
      )}
    </div>
    </>
  );

  if (preview)
    return (
      <div className={`${cardClass} pillar-card--preview`} role={hasImage && alt ? "img" : undefined} aria-label={hasImage && alt ? alt : undefined}>
        {inner}
      </div>
    );
  const href = cardHref(pillar);
  if (isInternal(href)) {
    return (
      <Link to={href} className={cardClass} aria-label={alt || undefined}>
        {inner}
      </Link>
    );
  }
  return (
    <a href={href} className={cardClass} aria-label={alt || undefined} rel="noopener">
      {inner}
    </a>
  );
}

// Only used when the cards cannot be loaded from the API at all (server
// down / table missing), so the section never goes blank. Same content and
// pictures as the seeded database rows; the database is the source of truth.
const FALLBACK_ASSETS = [
  { image: "/images/solutions/hmi-plc.webp", icons: ["monitor", "chip", "dashboard"] },
  { image: "/images/solutions/drive-motion.webp", icons: ["servo-drive", "servo-motor", "motion"] },
  { image: "/images/solutions/robotics.webp", icons: ["robot-arm", "cobot", "gear"] },
  { image: "/images/solutions/smart-factory.webp", icons: ["cloud", "database", "network-nodes"] },
];

function buildFallbackPillars() {
  const en = translations.en.home;
  const th = translations.th.home;
  return FALLBACK_ASSETS.map((asset, i) => ({
    id: `fallback-${i}`,
    number: "",
    title: en.pillars[i],
    titleTh: th.pillars[i],
    description: en.pillarItems[i].desc,
    descriptionTh: th.pillarItems[i].desc,
    features: en.pillarItems[i].features.map((label, j) => ({
      label,
      labelTh: th.pillarItems[i].features[j],
      icon: asset.icons[j],
    })),
    imageUrl: asset.image,
    imageAlt: "",
    imageAltTh: "",
    imagePositionX: [40, 58, 38, 82][i],
    imagePositionY: 50,
    linkUrl: "/automation-solution",
  }));
}

/**
 * The Automation Solutions cards on the Home page (2 × 2 on desktop, one
 * column on mobile), straight from the admin-managed database rows.
 *
 * `pillars`: undefined while loading · null if the request failed (built-in
 * fallback) · an array of the active cards otherwise (Home hides the whole
 * section when that array is empty).
 */
export default function SolutionPillars({ pillars }) {
  const { lang } = useLanguage();
  const gridRef = useRef(null);
  // cards rise in one by one as they scroll into view (once the data is in)
  useStaggerIn(gridRef, ".pillar-card", [pillars]);

  if (pillars === undefined) return <div className="pillar-grid-placeholder" aria-hidden="true" />;
  const cards = pillars === null ? buildFallbackPillars() : pillars;

  return (
    <div className="pillar-grid pillar-grid--stagger" ref={gridRef}>
      {cards.map((pillar, i) => (
        <PillarCard key={pillar.id} pillar={pillar} index={i} lang={lang} />
      ))}
    </div>
  );
}
