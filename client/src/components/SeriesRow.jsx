import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/LanguageContext.jsx";
import SeriesCard from "./SeriesCard.jsx";

/** Series cards in one scrolling row, with left/right arrows when they overflow. */
export default function SeriesRow({ series }) {
  const { t } = useLanguage();
  const ref = useRef(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  };

  useEffect(() => {
    update();
    const ro = new ResizeObserver(update);
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [series]);

  const go = (dir) => ref.current.scrollBy({ left: dir * ref.current.clientWidth, behavior: "smooth" });

  return (
    <div className="guide-row">
      {!edge.start && (
        <button type="button" className="latest-carousel__arrow guide-row__arrow--prev" aria-label={t("guide.prevSeries")} onClick={() => go(-1)}>
          ‹
        </button>
      )}
      <div className="guide-type__grid" ref={ref} onScroll={update}>
        {series.map((s) => (
          <SeriesCard series={s} key={s.id} />
        ))}
      </div>
      {!edge.end && (
        <button type="button" className="latest-carousel__arrow guide-row__arrow--next" aria-label={t("guide.nextSeries")} onClick={() => go(1)}>
          ›
        </button>
      )}
    </div>
  );
}
