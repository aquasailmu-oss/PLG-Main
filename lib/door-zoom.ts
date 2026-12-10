"use client";

import { DOOR_FOCUS, DOOR_TIMING as T, SKY_MESSAGE } from "./door-config";

/**
 * "Walk through the door": a clone-and-scale overlay on the Web Animations API.
 * A tiny module-level store lives here (one overlay, one transition at a time); the overlay
 * element itself is mounted in the site layout by <DoorZoom>.
 */
const EASE_OUT = "cubic-bezier(.22,.61,.36,1)";
const EASE_ZOOM = "cubic-bezier(.7,0,.2,1)";

type Push = (href: string) => void;

export const door = {
  busy: false,
  viaDoor: false, // the current page was reached through a door (set on land, read by the destination)
  key: null as string | null, // the door last used
  scrollY: 0,
  reversePending: false,
  landed: null as null | (() => void),
};

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const overlay = () => document.getElementById("door-zoom");
const canAnimate = () => typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
const done = (a: Animation) => a.finished.then(() => undefined, () => undefined);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function arch(link: HTMLElement) {
  return link.querySelector<SVGSVGElement>(".plate-arch svg");
}

/** Everything on the home screen except the chosen arch itself. */
function extras(link: HTMLElement): HTMLElement[] {
  const section = link.closest<HTMLElement>("[data-door-section]");
  if (!section) return [];
  const items = [...section.querySelectorAll<HTMLElement>("[data-door-fade], .floats")];
  const others = [...section.querySelectorAll<HTMLElement>("[data-door-item]")].filter((li) => !li.contains(link));
  const own = [...link.children].filter((c) => !c.classList.contains("plate-arch")) as HTMLElement[];
  return [...items, ...others, ...own];
}

function geometry(link: HTMLElement) {
  const key = link.dataset.door ?? "";
  const art = arch(link)!;
  const F = DOOR_FOCUS[key];
  const r = art.getBoundingClientRect();
  const u = r.width / 180;
  const vw = innerWidth;
  const vh = innerHeight;
  // Scale so the arch opening (x 20..160, straight sides from y 112 to 254) covers the viewport around the focus.
  const need = [vw / 2 / ((F[0] - 20) * u), vw / 2 / ((160 - F[0]) * u), vh / 2 / ((F[1] - 112) * u), vh / 2 / ((254 - F[1]) * u)];
  const s = 1.15 * Math.max(...need);
  const W = r.width * s;
  const H = r.height * s;
  const left = vw / 2 - (F[0] / 180) * W;
  const top = vh / 2 - (F[1] / 270) * H;
  const fx = r.left + F[0] * u;
  const fy = r.top + F[1] * u;
  const fl = (F[0] / 180) * W;
  const ft = (F[1] / 270) * H;
  const at = (sc: number, X: number, Y: number) => `translate(${(X - left - fl * sc).toFixed(2)}px,${(Y - top - ft * sc).toFixed(2)}px) scale(${sc.toFixed(5)})`;

  // The clone is built at its final (large) size so it stays sharp, then scaled down onto the door.
  const clone = art.cloneNode(true) as SVGSVGElement;
  clone.querySelectorAll("[id]").forEach((n) => {
    const id = n.id;
    n.id = `${id}-z`;
    clone.querySelectorAll(`[clip-path="url(#${id})"]`).forEach((m) => m.setAttribute("clip-path", `url(#${id}-z)`));
  });
  clone.removeAttribute("role");
  clone.removeAttribute("aria-label");
  clone.setAttribute("aria-hidden", "true");
  clone.removeAttribute("class");
  Object.assign(clone.style, { position: "absolute", maxWidth: "none", width: `${W}px`, height: `${H}px`, left: `${left}px`, top: `${top}px`, transformOrigin: "0 0", overflow: "visible", willChange: "transform" });
  const frames: Keyframe[] = [
    { transform: at(1 / s, fx, fy), offset: 0, easing: EASE_OUT },
    { transform: at(1.08 / s, fx, fy - 8), offset: 0.22, easing: EASE_ZOOM }, // the door steps forward
    { transform: at(1, vw / 2, vh / 2), offset: 1 }, // and we walk through it
  ];
  return { art, clone, frames, inView: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw };
}

function clear() {
  const o = overlay();
  o?.getAnimations().forEach((a) => a.cancel());
  o?.replaceChildren();
  document.querySelectorAll<SVGSVGElement>("[data-door] .plate-arch svg").forEach((a) => (a.style.visibility = ""));
  document.querySelectorAll<HTMLElement>("[data-door-section] *").forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
  door.busy = false;
}

export function cleanup() {
  clear();
}

export async function enterDoor(link: HTMLElement, href: string, push: Push) {
  if (door.busy) return;
  const key = link.dataset.door ?? "";
  if (!canAnimate() || !overlay() || !arch(link)) return push(href);
  door.busy = true;
  door.key = key;
  door.scrollY = scrollY;
  try {
    if (reduced()) {
      // Cross-fade the page out, navigate, and let the destination fade in.
      door.viaDoor = true;
      await done(document.getElementById("main")!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.reducedFade, fill: "forwards" }));
      push(href);
      await Promise.race([new Promise<void>((r) => (door.landed = r)), wait(1500)]);
      door.landed = null;
      document.getElementById("main")?.getAnimations().forEach((a) => a.cancel());
      door.busy = false;
      return;
    }
    const { art, clone, frames } = geometry(link);
    const o = overlay()!;
    o.replaceChildren(clone);
    art.style.visibility = "hidden";
    door.viaDoor = true;
    extras(link).forEach((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(10px)" }], { duration: T.fadeOut, easing: EASE_OUT, fill: "forwards" }),
    );
    const landedP = new Promise<void>((r) => (door.landed = r));
    const zoom = clone.animate(frames, { duration: T.zoom, fill: "forwards" });
    setTimeout(() => push(href), T.zoom * T.pushAt);
    await done(zoom);
    await Promise.race([landedP, wait(T.landFallback)]);
    door.landed = null;
    await done(o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.overlayFade, easing: EASE_OUT, fill: "forwards" }));
    clear();
  } catch {
    clear();
  }
}

/** Called by the destination hero once it has mounted. */
export function landed() {
  door.landed?.();
}

export function nudgeSky(link: HTMLElement) {
  const art = arch(link);
  const pill = link.querySelector<HTMLElement>(".badge");
  if (!reduced()) {
    art?.animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(-2deg)" }, { transform: "rotate(1.6deg)" }, { transform: "rotate(-.8deg)" }, { transform: "rotate(0)" }],
      { duration: T.nudge, easing: "ease-in-out" },
    );
    pill?.animate([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: T.nudge, easing: EASE_OUT });
  }
  const toast = document.getElementById("door-toast");
  if (!toast || toast.textContent) return; // announce once per showing
  toast.textContent = SKY_MESSAGE;
  toast.classList.add("on");
  setTimeout(() => {
    toast.classList.remove("on");
    toast.textContent = "";
  }, T.toast);
}

/** Back to the home page after a door: play the zoom in reverse, then bring the page back. */
export async function reverseToHome() {
  door.reversePending = false;
  const key = door.key;
  const link = key ? document.querySelector<HTMLElement>(`[data-door="${key}"]`) : null;
  if (!link || !canAnimate()) return clear();
  door.busy = true;
  document.querySelectorAll(".rv").forEach((el) => el.classList.add("is-in"));
  scrollTo(0, door.scrollY);
  await new Promise((r) => requestAnimationFrame(r));
  const fadeIn = (els: HTMLElement[], ms: number) =>
    els.forEach((el) => el.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: ms, easing: EASE_OUT }));
  try {
    if (reduced()) {
      document.getElementById("main")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: T.reducedFade });
    } else {
      const g = geometry(link);
      if (g.inView) {
        const o = overlay()!;
        o.replaceChildren(g.clone);
        g.art.style.visibility = "hidden";
        const others = extras(link);
        others.forEach((el) => (el.style.opacity = "0"));
        await done(g.clone.animate(g.frames, { duration: T.reverse, direction: "reverse", fill: "forwards" }));
        others.forEach((el) => (el.style.opacity = ""));
        o.replaceChildren();
        g.art.style.visibility = "";
        fadeIn(others, T.reverseFade);
      } else {
        fadeIn(extras(link), T.reverseFade);
      }
    }
    link.focus({ preventScroll: true });
  } finally {
    clear();
    door.viaDoor = false;
  }
}
