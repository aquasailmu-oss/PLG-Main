"use client";

import { SCENE_PHOTO, sceneMarkup } from "./collection-scenes";
import { DOOR_FOCUS, DOOR_TIMING as T, SKY_MESSAGE } from "./door-config";

/**
 * "Walk through the door": a clone-and-scale overlay on the Web Animations API.
 * A tiny module-level store lives here (one overlay, one transition at a time); the overlay
 * element itself is mounted in the site layout by <DoorZoom>.
 */
const EASE_OUT = "cubic-bezier(.22,.61,.36,1)";

type Push = (href: string) => void;

/** CSS cubic-bezier(x1,y1,x2,y2) as a function of time progress. */
function bezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t;
  const Y = (t: number) => ((ay * t + by) * t + cy) * t;
  const dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = X(t) - x;
      if (Math.abs(e) < 1e-5) return Y(t);
      const d = dX(t);
      if (Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    let lo = 0, hi = 1;
    t = x;
    while (lo < hi && hi - lo > 1e-5) {
      if (X(t) < x) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return Y(t);
  };
}
const easeOut = bezier(0.22, 0.61, 0.36, 1);
const easeZoom = bezier(0.7, 0, 0.2, 1);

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

/** Runs apply(p) every frame over `ms`, forwards or in reverse. Resolves when done. */
function drive(apply: (p: number) => void, ms: number, reverse: boolean) {
  return new Promise<void>((resolve) => {
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      apply(reverse ? 1 - p : p);
      if (p < 1) requestAnimationFrame(tick);
      else resolve();
    };
    requestAnimationFrame(tick);
  });
}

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
  // Only the frame grows: the picture inside is removed, and the larger scene is revealed behind it instead.
  clone.querySelectorAll("g[clip-path]").forEach((g) => g.remove());
  clone.removeAttribute("role");
  clone.removeAttribute("aria-label");
  clone.setAttribute("aria-hidden", "true");
  clone.removeAttribute("class");
  Object.assign(clone.style, { position: "absolute", maxWidth: "none", width: `${W}px`, height: `${H}px`, left: `${left}px`, top: `${top}px`, transformOrigin: "0 0", overflow: "visible", willChange: "transform" });
  // Three stages: on the door, stepped forward (the frame lifts 8px), and through it.
  const stages = [
    { sc: 1 / s, X: fx, Y: fy, op: 0 },
    { sc: 1.08 / s, X: fx, Y: fy - 8, op: 1 },
    { sc: 1, X: vw / 2, Y: vh / 2, op: 1 },
  ];
  const scene = document.createElement("div");
  scene.className = "door-scene";
const photo = SCENE_PHOTO[key];
  scene.innerHTML = photo
    ? `<img src="${photo.src}" srcset="${photo.small} 1200w, ${photo.src} 2400w" sizes="100vw" alt="" style="object-position:${photo.pos}">`
    : `<svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice">${sceneMarkup(key) ?? ""}</svg>`;
  // The opening of the arch (x 20..160, straight sides from y 112 to 254) at each stage, in screen pixels.
  const opening = (unit: number, X: number, Y: number) => {
    const x0 = X + (20 - F[0]) * unit;
    const x1 = X + (160 - F[0]) * unit;
    const yTop = Y + (112 - F[1]) * unit;
    const yBot = Y + (254 - F[1]) * unit;
    const rad = 70 * unit;
    return `path("M ${x0.toFixed(1)} ${yBot.toFixed(1)} V ${yTop.toFixed(1)} A ${rad.toFixed(1)} ${rad.toFixed(1)} 0 0 1 ${x1.toFixed(1)} ${yTop.toFixed(1)} V ${yBot.toFixed(1)} Z")`;
  };
  /** Put frame and window at progress p (0 to 1) of the zoom, in one go so they never drift apart. */
  const apply = (p: number) => {
    const seg = p < 0.22 ? 0 : 1;
    const local = seg === 0 ? p / 0.22 : (p - 0.22) / 0.78;
    const e = (seg === 0 ? easeOut : easeZoom)(Math.min(1, Math.max(0, local)));
    const A = stages[seg];
    const B = stages[seg + 1];
    const mix = (x: number, y: number) => x + (y - x) * e;
    const sc = mix(A.sc, B.sc);
    const X = mix(A.X, B.X);
    const Y = mix(A.Y, B.Y);
    clone.style.transform = at(sc, X, Y);
    scene.style.clipPath = opening(u * s * sc, X, Y);
    scene.style.opacity = String(mix(A.op, B.op));
  };
  apply(0);
  return { art, clone, scene, apply, inView: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw };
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
  if (!canAnimate() || !overlay() || !arch(link) || !CSS.supports("clip-path", 'path("M0 0")')) return push(href);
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
    const { art, clone, scene, apply } = geometry(link);
    const o = overlay()!;
    o.replaceChildren(scene, clone);
    // The original picture stays put while the larger scene fades in behind the frame, then steps aside.
    setTimeout(() => (art.style.visibility = "hidden"), T.stepForward);
    door.viaDoor = true;
    extras(link).forEach((el) =>
      el.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(10px)" }], { duration: T.fadeOut, easing: EASE_OUT, fill: "forwards" }),
    );
    const landedP = new Promise<void>((r) => (door.landed = r));
    const zoom = drive(apply, T.zoom, false);
    setTimeout(() => push(href), T.zoom * T.pushAt);
    await zoom;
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
        o.replaceChildren(g.scene, g.clone);
        const others = extras(link);
        others.forEach((el) => (el.style.opacity = "0"));
        await drive(g.apply, T.reverse, true);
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
