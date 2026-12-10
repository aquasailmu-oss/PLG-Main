"use client";

import { useEffect } from "react";
import { DOOR_TIMING as T } from "@/lib/door-config";
import { door, landed } from "@/lib/door-zoom";

/**
 * Placed on a collection page. When the page was reached through a door it tells the overlay it can
 * fade, fades the page's blocks up in a stagger, and moves focus to the page heading.
 */
export function DoorLanding() {
  useEffect(() => {
    const via = door.viaDoor;
    const h1 = document.getElementById("page-title");
    if (via) {
      h1?.focus({ preventScroll: true });
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const blocks = [...document.querySelectorAll<HTMLElement>("[data-door-stagger] > *")];
      if (reduce) document.getElementById("main")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.reducedFade });
      else if (typeof Element.prototype.animate === "function")
        blocks.forEach((el, i) =>
          el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }], {
            duration: T.contentFade,
            delay: 150 + i * T.stagger,
            easing: "cubic-bezier(.22,.61,.36,1)",
            fill: "backwards",
          }),
        );
    }
    landed();
    const t = setTimeout(() => {
      door.viaDoor = false;
    }, 2500);
    return () => clearTimeout(t);
  }, []);
  return null;
}
