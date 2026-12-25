"use client";

import { useEffect } from "react";

/** How much of the demo window shows on the first screen, in pixels (32 §3.2). */
const PEEK = 96;

/** The JS guard and the `min-width:901px` CSS that consumes `--room` must stay in lockstep. */
const WIDE = "(min-width:901px)";

/**
 * 32 §3 — the first-screen fit. Measures where `#demo` sits with no spare room, then hands the
 * difference back as `--room` on `<html>`, so the demo window peeks `PEEK` pixels above the
 * fold. Without it the stylesheet's `clamp(-28px, 100svh - 875px, 200px)` estimate stands.
 *
 * Three constraints, all load-bearing:
 *
 * 1. **The two-step write is synchronous** (§3.4). `--room` is set to `0px`, then
 *    `getBoundingClientRect()` forces the layout flush, then the measured value is written.
 *    Routing either write through React state measures the previous frame and oscillates.
 * 2. **It never runs once the page has moved** (`y > 4`), so nothing shifts under a reader.
 * 3. **It is gated on `data-hero="pixel"`** (§3.5) — the only hero this page ships, and the
 *    only one whose CSS consumes `--room`.
 *
 * Effect-only by construction: `window`, `matchMedia` and `document.fonts` are never touched
 * during render, and the server output carries no inline `--room` (§7.3).
 */
export function useFirstScreenFit(): void {
  useEffect(() => {
    const root = document.documentElement;
    const wide = window.matchMedia(WIDE);
    let cancelled = false;

    const fit = (): void => {
      const stage = document.getElementById("demo");
      const y = window.scrollY;
      if (cancelled || !stage || !wide.matches || y > 4) return;
      if (root.getAttribute("data-hero") !== "pixel") return;

      root.style.setProperty("--room", "0px");
      const need = window.innerHeight - PEEK - (stage.getBoundingClientRect().top + y);
      // `need / 0.86` amplifies a shortfall, because the four consumers only spend a fraction
      // of `--room` each. 0.86 is empirical; reproduce it literally.
      const room = Math.max(-28, Math.min(200, need < 0 ? need / 0.86 : need));
      root.style.setProperty("--room", `${room.toFixed(1)}px`);
    };

    window.addEventListener("resize", fit);
    window.addEventListener("load", fit);
    // Geist and Newsreader change the hero's height when they land, which moves `#demo`.
    void document.fonts?.ready.then(fit);
    fit();

    return () => {
      cancelled = true;
      window.removeEventListener("resize", fit);
      window.removeEventListener("load", fit);
      root.style.removeProperty("--room");
    };
  }, []);
}
