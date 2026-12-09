"use client";

import { useEffect } from "react";

/**
 * Design-only motion, ported from the mockup: scroll reveals, the travelling sun,
 * floating-illustration parallax, card tilt, the cursor ring and the header progress line.
 * It reads and writes CSS only. It never touches forms, links, data or routing.
 * Reduced motion: nothing moves and everything is shown.
 */
export function Motion() {
  useEffect(() => {
    const root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
    root.classList.add("js");
    const cleanups: Array<() => void> = [];

    /* ---- reveal ---- */
    const reveal = (el: Element) => el.classList.add("is-in");
    if (reduce) {
      document.querySelectorAll(".rv,.write,#atlas,.steps").forEach(reveal);
    } else {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              reveal(e.target);
              io.unobserve(e.target);
            }
          }),
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      const watch = () => document.querySelectorAll(".rv:not(.is-in),.write:not(.is-in),.draw-box:not(.is-in)").forEach((el) => io.observe(el));
      watch();
      // Pages stream in client-side; pick up anything added after the first pass.
      const mo = new MutationObserver(watch);
      mo.observe(document.body, { childList: true, subtree: true });
      const t = setTimeout(() => {
        document.querySelectorAll(".rv,.write,.draw-box").forEach((el) => {
          if (el.getBoundingClientRect().top < innerHeight) reveal(el);
        });
      }, 60);
      cleanups.push(() => {
        io.disconnect();
        mo.disconnect();
        clearTimeout(t);
      });
    }

    if (reduce) return () => cleanups.forEach((c) => c());

    /* ---- pointer, parallax, sun, progress ---- */
    const sun = document.getElementById("sun");
    const cur = document.getElementById("cursor");
    const prog = document.querySelector<HTMLElement>(".progress");
    let tx = 0, ty = 0, mx = 0, my = 0, cx = 0, cy = 0, rx = 0, ry = 0;
    let vh = innerHeight, vw = innerWidth;
    const onResize = () => { vh = innerHeight; vw = innerWidth; };
    addEventListener("resize", onResize, { passive: true });

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      cx = e.clientX;
      cy = e.clientY;
      cur?.classList.add("on");
      const target = e.target as Element | null;
      cur?.classList.toggle("big", !!target?.closest?.("a,button,.tilt,input,select,textarea,summary"));
      const t = target?.closest?.<HTMLElement>(".tilt");
      if (!t) return;
      const r = t.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const tgt = t.classList.contains("door") ? (t.querySelector<HTMLElement>(".plate-arch") ?? t) : t;
      tgt.style.setProperty("--ry", ((px - 0.5) * 7).toFixed(2) + "deg");
      tgt.style.setProperty("--rx", ((0.5 - py) * 6).toFixed(2) + "deg");
      tgt.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
      tgt.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
    };
    const onOut = (e: PointerEvent) => {
      const t = (e.target as Element | null)?.closest?.<HTMLElement>(".tilt");
      if (!t) return;
      const tgt = t.classList.contains("door") ? (t.querySelector<HTMLElement>(".plate-arch") ?? t) : t;
      tgt.style.setProperty("--rx", "0deg");
      tgt.style.setProperty("--ry", "0deg");
    };
    if (fine) {
      addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerout", onOut);
      document.addEventListener("pointerleave", () => cur?.classList.remove("on"));
    }

    let raf = 0;
    const frame = () => {
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      rx += (cx - rx) * 0.2;
      ry += (cy - ry) * 0.2;
      const sy = scrollY;
      const max = document.documentElement.scrollHeight - vh;
      const p = max > 0 ? Math.min(1, sy / max) : 0;
      prog?.style.setProperty("--prog", p.toFixed(4));
      if (sun) {
        const sw = sun.offsetWidth;
        const ax = -sw * 0.35 + p * (vw - sw * 0.3);
        const ay = (vw < 700 ? 24 : vh * 0.2) - sw * 0.5 - Math.sin(p * Math.PI) * vh * 0.1;
        sun.style.transform = `translate3d(${ax.toFixed(1)}px,${ay.toFixed(1)}px,0)`;
        sun.style.opacity = ((p > 0.8 ? Math.max(0, 0.38 - (p - 0.8) * 3) : 0.38) * Math.min(1, Math.max(0, (sy - vh * 0.35) / (vh * 0.5)))).toFixed(3);
      }
      const k = fine ? 1 : 0.5;
      document.querySelectorAll<HTMLElement>(".fl").forEach((el) => {
        const box = el.parentElement?.getBoundingClientRect();
        if (!box || box.bottom < -200 || box.top > vh + 200) return;
        const d = Number(el.dataset.d) || 1;
        const c = box.top + box.height / 2 - vh / 2;
        el.style.transform = `translate3d(${(mx * d * 26).toFixed(1)}px,${(my * d * 20 - c * d * 0.12 * k).toFixed(1)}px,0)`;
      });
      if (fine && cur) cur.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`;
      raf = requestAnimationFrame(frame);
    };
    const onVis = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("visibilitychange", onVis);
      cleanups.forEach((c) => c());
    };
  }, []);

  return <div className="cursor" id="cursor" aria-hidden="true" />;
}
