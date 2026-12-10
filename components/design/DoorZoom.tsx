"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { cleanup, door, reverseToHome } from "@/lib/door-zoom";

/**
 * Mounted once in the site layout. Holds the full-screen overlay the door zoom draws into,
 * the polite toast used by Sky, and plays the zoom in reverse when the visitor comes back.
 */
export function DoorZoom() {
  const pathname = usePathname();

  // Back button: if we are leaving a collection we reached through a door, play the reverse.
  useEffect(() => {
    const onPop = () => {
      if (door.key) door.reversePending = true;
    };
    const onHide = () => cleanup();
    addEventListener("popstate", onPop);
    addEventListener("pagehide", onHide);
    return () => {
      removeEventListener("popstate", onPop);
      removeEventListener("pagehide", onHide);
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (pathname === "/" && door.reversePending) {
      void reverseToHome();
    } else if (pathname !== "/" && pathname !== "/activities") {
      door.key = null; // moved on elsewhere: nothing to reverse into
      door.reversePending = false;
    }
  }, [pathname]);

  return (
    <>
      <div id="door-zoom" aria-hidden="true" />
      <div id="door-toast" className="door-toast" aria-live="polite" />
    </>
  );
}
