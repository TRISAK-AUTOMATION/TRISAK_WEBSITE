import { api } from "./client.js";
import { isVideoUrl } from "../components/HeroBgMedia.jsx";

/**
 * Everything the Home page needs from the API, loaded together and kept for
 * the session (same idea as historyData.js): the hero waits for this once,
 * then shows the admin's real text in one go instead of swapping the
 * built-in defaults for it, and returning to Home renders from memory.
 *
 * Shape: { content, stats, brands, customers, industries, pillars }.
 * A list is null when its request failed or came back empty — except
 * `pillars`, where [] means "admin disabled every card" and null means
 * "failed" (SolutionPillars then shows its built-in cards).
 */
let cached = null;
let inflight = null;

// The hero background URL lives in the API data, so the browser can't start
// downloading it until that answers. Remember the last one and warm it as
// soon as this module loads, so a returning visitor's hero paints at once.
const HERO_BG_KEY = "trisak-home-hero-bg";
try {
  const last = localStorage.getItem(HERO_BG_KEY);
  if (last && !isVideoUrl(last)) {
    const img = new Image();
    img.fetchPriority = "high";
    img.src = last;
  }
} catch {
  // storage blocked — nothing to warm
}

export const cachedHomeData = () => cached;

export function loadHomeData() {
  if (!inflight) {
    inflight = Promise.allSettled([
      api.getHomeContent(),
      api.getHistoryContent(),
      api.getBrands(),
      api.getCustomers(),
      api.getIndustries(),
      api.getAutomationPillars(),
    ])
      .then((results) => {
        const [content, history, brands, customers, industries, pillars] = results.map((r) =>
          r.status === "fulfilled" ? r.value : null
        );
        const list = (v) => (Array.isArray(v) && v.length ? v : null);
        const data = {
          content,
          stats: Array.isArray(history?.stats) ? history.stats : [],
          brands: list(brands),
          customers: list(customers),
          industries: list(industries),
          pillars: Array.isArray(pillars) ? pillars : null,
        };
        // keep only a full load; a partial one is retried on the next visit
        if (results.every((r) => r.status === "fulfilled")) cached = data;
        try {
          if (content?.hero_bg_image) localStorage.setItem(HERO_BG_KEY, content.hero_bg_image);
          else if (content) localStorage.removeItem(HERO_BG_KEY);
        } catch {
          // storage blocked — fine, just no warm start next time
        }
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
