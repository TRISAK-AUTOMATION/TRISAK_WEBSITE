import { api } from "./client.js";

/**
 * Everything the About Us page needs from the API, loaded together and kept
 * for the session, so returning to the page renders instantly from memory
 * (the page still refreshes it in the background). The header calls
 * prefetchAboutUs() when the pointer reaches the About Us link, so the data
 * and the opening photo are usually here before the click lands.
 *
 * Shape: { about, history, aboutUsFailed, brands }.
 */
let cached = null;
let inflight = null;
let fetchedAt = 0;
const FRESH_MS = 60_000; // a prefetch within this window reuses the cache

export const cachedAboutUsData = () => cached;

export function loadAboutUsData() {
  if (!inflight) {
    inflight = Promise.allSettled([api.getAboutContent(), api.getAboutUsContent(), api.getBrands()])
      .then(([about, history, brands]) => {
        const data = {
          about: about.status === "fulfilled" ? about.value : null,
          history: history.status === "fulfilled" ? history.value : null,
          aboutUsFailed: history.status === "rejected",
          brands: brands.status === "fulfilled" ? brands.value : null,
        };
        // keep only a good load; a failed one is retried on the next visit
        if (!data.aboutUsFailed && data.about) {
          cached = data;
          fetchedAt = Date.now();
        }
        return data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

const warmed = new Set();
function warmImage(src) {
  if (!src || warmed.has(src)) return;
  warmed.add(src);
  const img = new Image();
  img.decoding = "async";
  img.fetchPriority = "high";
  img.src = src;
}

export function prefetchAboutUs() {
  const recent = cached && Date.now() - fetchedAt < FRESH_MS;
  (recent ? Promise.resolve(cached) : loadAboutUsData())
    .then((data) => warmImage(data.about?.intro_image))
    .catch(() => {});
}
