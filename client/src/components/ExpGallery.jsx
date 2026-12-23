// Built-in photos for the "Our Experience" slides when none are uploaded in Admin > About Us.
export const EXP_PHOTOS_DEFAULT = [
  "/images/solutions/robotics.webp",
  "/images/solutions/smart-factory.webp",
  "/images/solutions/hmi-plc.webp",
  "/images/solutions/drive-motion.webp",
];


/**
 * The photos for the Experience slides: the uploaded list (about_content.exp_images, a
 * JSON array), else the older single photo (exp_image), else the defaults.
 */
export function expPhotos(about) {
  let list = about?.exp_images;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  const urls = Array.isArray(list) ? list.filter((u) => typeof u === "string" && u.trim()) : [];
  if (urls.length) return urls;
  return about?.exp_image ? [about.exp_image] : EXP_PHOTOS_DEFAULT;
}
