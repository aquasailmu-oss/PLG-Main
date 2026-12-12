"use client";

import { useEffect, useState } from "react";
import type { ScenePhoto } from "@/lib/collection-scenes";

const EVERY = 6000;

/**
 * A quiet crossfading slideshow for a collection banner. Decorative, so it is hidden from screen readers.
 * It rests on the first photo under reduced motion and while the tab is hidden.
 */
export function SceneSlides({ photos }: { photos: ScenePhoto[] }) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setNow((i) => (i + 1) % photos.length);
    }, EVERY);
    return () => window.clearInterval(timer);
  }, [photos.length]);

  return (
    <div className="dz-scene" aria-hidden="true">
      {photos.map((p, i) => (
        // eslint-disable-next-line @next/next/no-img-element -- plain files, shared with the door-zoom overlay
        <img
          key={p.src}
          className={`dz-slide${i === now ? " on" : ""}`}
          src={p.src}
          srcSet={`${p.small} 1200w, ${p.src} 2400w`}
          sizes="100vw"
          alt=""
          width={2400}
          height={1600}
          fetchPriority={i === 0 ? "high" : "auto"}
          style={{ objectPosition: p.pos }}
        />
      ))}
    </div>
  );
}
