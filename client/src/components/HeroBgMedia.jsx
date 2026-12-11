import { useEffect, useRef } from "react";
import { cleanPosition } from "../utils/imagePosition.js";

export const isVideoUrl = (url) => /\.mp4$/i.test(url || "");

/**
 * Hero background layer: a muted looping MP4 or a cover image, by file extension.
 * `position` ("X% Y%") picks which part of the image (or video) stays in view.
 */
export default function HeroBgMedia({ src, position }) {
  const pos = cleanPosition(position);
  if (isVideoUrl(src)) return <HeroVideo src={src} position={pos} />;
  return (
    <div
      className="hero__bg-image"
      style={{ backgroundImage: `url(${src})`, ...(pos ? { backgroundPosition: pos } : {}) }}
      aria-hidden="true"
    />
  );
}

function HeroVideo({ src, position }) {
  const ref = useRef(null);
  // A removed <video> can keep downloading in the background (the hero
  // file is several MB), starving the next page's images. Leaving the page
  // empties the element so the browser drops that download at once.
  // The effect (re)attaches the source itself: React won't put `src` back
  // after a cleanup that ran while the element stayed mounted (StrictMode's
  // dev re-run, or a src change).
  useEffect(() => {
    const video = ref.current;
    if (video.getAttribute("src") !== src) {
      video.src = src;
      video.play().catch(() => {});
    }
    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
    };
  }, [src]);
  return (
    <video
      ref={ref}
      className="hero__bg-image hero__bg-video"
      src={src}
      style={position ? { objectPosition: position } : undefined}
      autoPlay
      muted
      loop
      playsInline
      aria-hidden="true"
    />
  );
}
