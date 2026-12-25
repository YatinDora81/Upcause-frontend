"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import {
  HERO_OK,
  HERO_PHASES,
  PIXEL_DARK,
  PIXEL_DOWN,
  PIXEL_LIGHT,
  PIXEL_WARN,
} from "./hero.data";

interface Cell {
  x: number;
  y: number;
  /** Index into the six-step shade ramp. */
  s: number;
  /** Part of the cluster that goes amber, then red, then green as the story runs. */
  hot: boolean;
}

interface Box {
  x: number;
  y: number;
  x2: number;
  y2: number;
}

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/** A 1487 — the blocks are stepped in from the corners and never drawn under any of these. */
const COPY_SELECTORS: readonly string[] = ["h1", ".lede", "form", ".micro", ".hp-tick"];

/**
 * 13 §4 / A 1482–1528 — the pixel hero's canvas, the one design this page ships.
 *
 * Client, and the only client code in `.hx`: it needs a 2D context, `devicePixelRatio`, a
 * `ResizeObserver`, an `IntersectionObserver` and a frame loop. The `<canvas>` itself is still
 * in the server HTML, because `.hx canvas{position:absolute;…}` has to have something to size
 * and the `ResizeObserver` has to have something to watch from the first frame.
 *
 * The layout is regenerated from a seeded LCG (`seed = 11`) on every relayout, so the same box
 * always produces the same art — there is no `Math.random()` anywhere, which also keeps the
 * page safe to prerender. The shimmer reuses that generator instead of the source's
 * `Math.random()` (see deviations).
 *
 * The story's phase is read off `section.hero#top`'s class list rather than shared through
 * React: `g1…g5`/`ok` are already the contract the stylesheet reads, so the two client leaves
 * stay independent and neither has to own the other's clock. Under reduced motion there is no
 * frame loop at all, so a second observer repaints when those classes change.
 */
export function HeroPixelCanvas(): ReactElement {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const cv = ref.current;
    const hero = document.getElementById("top");
    const hx = cv?.parentElement ?? null;
    const ctx = cv?.getContext("2d") ?? null;
    if (cv === null || hero === null || hx === null || ctx === null) return;

    const root = document.documentElement;
    const css = (name: string, fallback: string): string =>
      getComputedStyle(root).getPropertyValue(name).trim() || fallback;
    const isLight = (): boolean => root.getAttribute("data-theme") === "light";

    /** A 1430 — the LCG the artwork is authored against. Reset per relayout, never reseeded. */
    let seed = 7;
    const rnd = (): number => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    /** A box measured from the corner of `.hx`, in its own pixels (A 1400). */
    const rel = (el: Element): { x: number; y: number; w: number; h: number } => {
      const a = hx.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      const s = hx.offsetWidth / (a.width || 1);
      return { x: (b.left - a.left) * s, y: (b.top - a.top) * s, w: b.width * s, h: b.height * s };
    };

    const boxOf = (els: readonly (Element | null)[]): Box | null => {
      let bx: Box | null = null;
      for (const el of els) {
        if (el === null) continue;
        const r = rel(el);
        if (r.w < 2 || r.h < 2) continue;
        bx =
          bx === null
            ? { x: r.x, y: r.y, x2: r.x + r.w, y2: r.y + r.h }
            : {
                x: Math.min(bx.x, r.x),
                y: Math.min(bx.y, r.y),
                x2: Math.max(bx.x2, r.x + r.w),
                y2: Math.max(bx.y2, r.y + r.h),
              };
      }
      return bx;
    };

    let W = 0;
    let H = 0;
    let cell = 24;
    let cells: Cell[] = [];
    let shades: readonly string[] = PIXEL_DARK;
    let warnC = PIXEL_WARN;
    let downC = PIXEL_DOWN;
    let n = 0;

    const relay = (): boolean => {
      W = cv.clientWidth;
      H = cv.clientHeight;
      if (W < 40 || H < 40) return false;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      shades = isLight() ? PIXEL_LIGHT : PIXEL_DARK;
      warnC = css("--warn", PIXEL_WARN);
      downC = css("--down", PIXEL_DOWN);
      cell = clamp(Math.round(W / 41), 12, 40);

      const cols = Math.ceil(W / cell);
      const rows = Math.ceil(H / cell);
      const bx = boxOf(COPY_SELECTORS.map((sel) => hero.querySelector(sel)));

      seed = 11;
      cells = [];
      for (let c = 0; c < cols; c++) {
        const dl = c;
        const dr = cols - 1 - c;
        const j1 = rnd() * 2 - 1;
        const j2 = rnd() * 2 - 1;
        const j3 = rnd() * 1.6;
        const j4 = rnd() * 1.6;
        const topL = rows * (0.4 + 0.075 * dl) + j1;
        const topR = rows * (0.3 + 0.085 * dr) + j2;
        const botL = rows * (0.17 - 0.055 * dl) + j3;
        const botR = rows * (0.24 - 0.05 * dr) + j4;

        for (let r = 0; r < rows; r++) {
          let d = -1;
          if (dl < 8 && r >= topL) d = dl + Math.max(0, 2 - (r - topL)) * 0.8;
          if (dr < 8 && r >= topR) d = dr + Math.max(0, 2 - (r - topR)) * 0.8;
          if (dl < 4 && r <= botL) d = dl + Math.max(0, 2 - (botL - r)) * 0.8;
          if (dr < 5 && r <= botR) d = dr + Math.max(0, 2 - (botR - r)) * 0.8;
          if (d < 0) continue;

          const x = c * cell;
          const y = r * cell;
          // Never under the copy.
          if (
            bx !== null &&
            x + cell > bx.x - 16 &&
            x < bx.x2 + 16 &&
            y + cell > bx.y - 12 &&
            y < bx.y2 + 16
          ) {
            continue;
          }

          cells.push({
            x,
            y,
            s: clamp(Math.round(d * 0.75 + rnd() * 1.3), 0, 5),
            hot: dr >= 3 && dr <= 5 && r >= topR + 1 && r <= topR + 3.2,
          });
        }
      }
      return true;
    };

    /** The story's step, read back off the classes it writes (13 §1.4). */
    const stepOf = (): number => {
      if (hero.classList.contains(HERO_OK)) return 6;
      let s = 0;
      HERO_PHASES.forEach((name, i) => {
        if (hero.classList.contains(name)) s = i + 1;
      });
      return s;
    };

    const paint = (): void => {
      if (cells.length === 0) return;
      if (!reduce && n++ % 3 === 0) {
        const q = cells[Math.floor(rnd() * cells.length)];
        if (q !== undefined) q.s = clamp(q.s + (rnd() < 0.5 ? -1 : 1), 0, 5);
      }

      const step = stepOf();
      const hot =
        step === 1
          ? warnC
          : step >= 2 && step <= 5
            ? downC
            : step === 6
              ? (shades[0] ?? "")
              : "";

      ctx.clearRect(0, 0, W, H);
      for (const q of cells) {
        const fill = q.hot && hot ? hot : shades[q.s];
        if (fill !== undefined) ctx.fillStyle = fill;
        ctx.fillRect(q.x, q.y, cell - 1, cell - 1);
      }
    };

    let raf = 0;
    let rq = 0;
    let inView = true;
    let ready = false;
    let dead = false;

    const relayout = (): void => {
      if (dead) return;
      ready = relay();
      if (ready) paint();
    };
    const frame = (): void => {
      raf = 0;
      if (ready) paint();
      if (inView && !dead) raf = requestAnimationFrame(frame);
    };
    const start = (): void => {
      if (raf !== 0 || reduce || !inView || dead) return;
      raf = requestAnimationFrame(frame);
    };
    const queue = (): void => {
      if (rq !== 0 || dead) return;
      rq = requestAnimationFrame(() => {
        rq = 0;
        relayout();
      });
    };

    const resizes =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => queue());
    resizes?.observe(hx);

    const views =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            (entries) => {
              const entry = entries[entries.length - 1];
              if (entry === undefined) return;
              inView = entry.isIntersecting;
              if (inView) start();
            },
            { rootMargin: "120px" },
          );
    views?.observe(hero);

    // The theme swaps the whole ramp, so it is a relayout, not a repaint.
    const theme = new MutationObserver(() => queue());
    theme.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    // The story's phase. A 1520 reads it every frame; under reduced motion there is no frame.
    const phase = new MutationObserver(() => {
      if (ready && !dead) paint();
    });
    phase.observe(hero, { attributes: true, attributeFilter: ["class"] });

    const onVisible = (): void => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("resize", queue);
    window.addEventListener("load", queue);
    // Geist and Newsreader change where the copy sits, which moves the hole in the grid.
    void document.fonts?.ready.then(queue);
    const late = window.setTimeout(queue, 900);

    relayout();
    start();

    return () => {
      dead = true;
      if (raf !== 0) cancelAnimationFrame(raf);
      if (rq !== 0) cancelAnimationFrame(rq);
      window.clearTimeout(late);
      window.removeEventListener("resize", queue);
      window.removeEventListener("load", queue);
      document.removeEventListener("visibilitychange", onVisible);
      resizes?.disconnect();
      views?.disconnect();
      theme.disconnect();
      phase.disconnect();
      ctx.clearRect(0, 0, W, H);
    };
  }, [reduce]);

  return <canvas className="hx-px" ref={ref} />;
}
