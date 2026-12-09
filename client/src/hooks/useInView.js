import { useEffect, useRef, useState } from "react";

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

/**
 * Page-level scroll entrance: every element matching `selector` on the page
 * rises in once when it scrolls into view; elements arriving together
 * cascade (--stagger 0, 1, 2 …). The hidden state is only applied to
 * elements this hook is watching (data-rise="wait"), so anything rendered
 * later, or missed, simply shows as normal. Runs after every render, so
 * content that loads later (jobs, offices) is picked up too.
 */
export function useRiseIn(selector) {
  // one observer for the page's life: renders only add newly rendered elements
  const ioRef = useRef(null);
  const watched = useRef(new Set());
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (!ioRef.current) {
      ioRef.current = new IntersectionObserver(
        (entries) => {
          let k = 0;
          entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
            .forEach((e) => {
              e.target.style.setProperty("--stagger", k++);
              e.target.setAttribute("data-rise", "in");
              ioRef.current?.unobserve(e.target);
              watched.current.delete(e.target);
            });
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
      );
    }
    document.querySelectorAll(selector).forEach((el) => {
      if (el.hasAttribute("data-rise")) return;
      el.setAttribute("data-rise", "wait");
      watched.current.add(el);
      ioRef.current.observe(el);
    });
  });
  // leaving the page: stop watching, and never leave anything hidden
  useEffect(
    () => () => {
      ioRef.current?.disconnect();
      ioRef.current = null;
      watched.current.forEach((el) => el.setAttribute("data-rise", "in"));
      watched.current.clear();
    },
    []
  );
}
