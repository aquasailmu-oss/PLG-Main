"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { HERO_SLIDES, heroSrcSet } from "@/lib/hero-slides";

const INTERVAL = 7000;
const N = HERO_SLIDES.length;

/**
 * Full-bleed photo slideshow behind the hero copy, with a pause/play button and one dot per photo.
 * Design only: it does not touch links, forms or data. Only the photo on screen and the next one load.
 * Stops for reduced motion and Save-Data, when off-screen or in a hidden tab, on hover or focus, and once paused.
 */
export function HeroSlideshow() {
  const first = HERO_SLIDES[0];
  preload(`/hero/${first.base}.webp`, {
    as: "image",
    imageSrcSet: heroSrcSet(first),
    imageSizes: "100vw",
    type: "image/webp",
    fetchPriority: "high",
  });

  const [cur, setCur] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [optIn, setOptIn] = useState(false); // reduced motion / Save-Data: the guest chose to play
  const [hold, setHold] = useState(false); // hover or keyboard focus in the controls
  const [visible, setVisible] = useState(true); // hero on screen
  const [tabOn, setTabOn] = useState(true);
  const [still, setStill] = useState(false); // reduced motion or Save-Data: no autoplay
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set([0]));
  const rootRef = useRef<HTMLDivElement>(null);
  const imgs = useRef<Array<HTMLImageElement | null>>([]);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // Static preferences, read once on the client.
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of browser preferences
    if (reduce || saveData) setStill(true);
  }, []);

  // Pause while the hero is off screen or the tab is hidden.
  useEffect(() => {
    const hero = rootRef.current?.closest("section");
    if (!hero) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(hero);
    const onVis = () => setTabOn(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    // Only a real mouse hovering holds the slideshow; a touch tap must not leave it stuck.
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && setHold(true);
    const leave = () => setHold(false);
    hero.addEventListener("pointerenter", enter);
    hero.addEventListener("pointerleave", leave);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      hero.removeEventListener("pointerenter", enter);
      hero.removeEventListener("pointerleave", leave);
    };
  }, []);

  const want = useCallback((i: number) => setLoaded((s) => (s.has(i) ? s : new Set(s).add(i))), []);

  const go = useCallback(
    async (i: number, dir = 1) => {
      let next = (i + N) % N;
      // Only show a photo once it has decoded; skip one that fails.
      for (let tries = 0; tries < N; tries++) {
        want(next);
        const img = imgs.current[next];
        if (!img) break;
        try {
          if (!img.complete || img.naturalWidth === 0) {
            await new Promise<void>((res, rej) => {
              img.addEventListener("load", () => res(), { once: true });
              img.addEventListener("error", () => rej(new Error("load")), { once: true });
            });
          }
          await img.decode();
          break;
        } catch {
          next = (next + dir + N) % N;
        }
      }
      setCur(next);
      want((next + 1) % N);
    },
    [want],
  );

  const paused = still ? !optIn : userPaused;
  const playing = !paused && !hold && visible && tabOn;
  // Rotation: fetch the next photo shortly after this one shows, then switch when the timer fires.
  useEffect(() => {
    if (!playing) return;
    const pre = setTimeout(() => want((cur + 1) % N), 1500);
    const t = setTimeout(() => void go(cur + 1), INTERVAL);
    return () => {
      clearTimeout(pre);
      clearTimeout(t);
    };
  }, [playing, cur, go, want]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      void go(cur + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      void go(cur - 1, -1);
    }
  };

  // Swipe on touch: horizontal moves only, vertical scrolling is left alone.
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType === "touch") swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) void go(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  };

  return (
    <div ref={rootRef} className="dz-show" onPointerDown={onDown} onPointerUp={onUp}>
      <div className="slides">
        {HERO_SLIDES.map((s, i) => {
          const live = loaded.has(i);
          const drift = i % 2 === 0 ? 1 : -1;
          return (
            <div
              key={s.base}
              className={`slide${i === cur ? " on" : ""}`}
              aria-hidden={i === cur ? undefined : true}
              style={{ "--pos": s.pos, "--kx": `${1.5 * drift}%`, "--ky": `${(i % 3 === 0 ? -1 : 1) * 1.2}%` } as React.CSSProperties}
            >
              <picture>
                {live && <source type="image/webp" srcSet={heroSrcSet(s)} sizes="100vw" />}
                <img
                  ref={(el) => {
                    imgs.current[i] = el;
                  }}
                  src={live ? `/hero/${s.base}.jpg` : undefined}
                  alt={s.alt}
                  width={s.width}
                  height={s.height}
                  decoding="async"
                  {...(i === 0 ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
                />
              </picture>
            </div>
          );
        })}
      </div>
      <div className="dz-warm" aria-hidden="true" />
      <div className="dz-controls" role="group" aria-label="Background photos" onKeyDown={onKey} onFocus={(e) => setHold(e.target.matches(":focus-visible"))} onBlur={() => setHold(false)}>
        <button
          type="button"
          className="dz-pp"
          aria-pressed={paused}
          aria-label={paused ? "Play slideshow" : "Pause slideshow"}
          onClick={() => (still ? setOptIn((v) => !v) : setUserPaused((v) => !v))}
        >
          {paused ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 L19 12 L8 19 Z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5 V19 M16 5 V19" /></svg>
          )}
        </button>
        {HERO_SLIDES.map((s, i) => (
          <button
            key={s.base}
            type="button"
            className="dz-dot"
            aria-pressed={i === cur}
            aria-label={`Photo ${i + 1} of ${N}: ${s.alt}`}
            onClick={() => void go(i)}
          />
        ))}
      </div>
    </div>
  );
}
