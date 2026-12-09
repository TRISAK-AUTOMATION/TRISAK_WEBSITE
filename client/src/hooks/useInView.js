import { useEffect, useState } from "react";

/**
 * True once the element behind `ref` has scrolled into view (then stays true:
 * entrance effects play once). Without IntersectionObserver it is true at once.
 *
 * `deps` re-runs the check, for an element that only renders after data loads.
 */
export default function useInView(ref, { threshold = 0.2, rootMargin = "0px 0px -8% 0px" } = {}, deps = []) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (inView) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setInView(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold, rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, ...deps]);

  return inView;
}

/**
 * Sets a data-in attribute (not a class: React owns className) on each
 * `selector` match inside `ref` as it scrolls into view, one by one: cards that arrive together get --stagger 0, 1, 2 … so CSS can
 * delay each a little more than the last (a row cascades left to right).
 */
export function useStaggerIn(ref, selector, deps = []) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const items = [...root.querySelectorAll(selector)];
    if (!items.length) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      items.forEach((el) => el.setAttribute("data-in", ""));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        let k = 0;
        entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
          .forEach((e) => {
            e.target.style.setProperty("--stagger", k++);
            e.target.setAttribute("data-in", "");
            io.unobserve(e.target);
          });
      },
      { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
