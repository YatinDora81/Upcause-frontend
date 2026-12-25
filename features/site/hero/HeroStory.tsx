"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { usd } from "@/lib/format";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { HERO_COST_LINE, HERO_OK, HERO_PHASES, HERO_STORY, HERO_TICK } from "./hero.data";

/** What the server renders into `[data-tick]`, and what the story falls back to (A 1365). */
const SEED = HERO_TICK[0] ?? "";

const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);

/**
 * 13 §4 / A 1433–1448 — the incident the hero plays, and `p.hp-tick`, the line that narrates it.
 *
 * After `first` seconds of calm one check fails, is confirmed from three regions, gets a cause,
 * a price and a fix, and is rolled back; then it runs again every `every` seconds. The story
 * itself only writes `g1…g5` and `ok` on `section.hero#top` — every design in the source read
 * those classes and showed them its own way, and the stylesheet still does.
 *
 * Client, and it writes both outputs imperatively, exactly as the source does:
 *
 * - The phase classes go on `#top`, which is a Server Component's element. React never
 *   re-renders this subtree, so nothing can clobber them, and the server emits none of them
 *   (§7.3). The cleanup removes all six so a Strict Mode remount starts clean.
 * - `[data-tick]`'s text is a `textContent` write on a ref. During step 4 the cost climbs
 *   from $97 to $1,303 over 1.8 s, which is roughly one change per frame; routing that through
 *   `useState` would re-render once a frame for a single text node.
 *
 * Reduced motion pins `T` at 9.5 s — the settled, fixed end of the story — and never starts
 * the frame loop, so nothing on this page moves.
 */
export function HeroStory(): ReactElement {
  const tickRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const hero = document.getElementById("top");
    const tick = tickRef.current;
    if (hero === null || tick === null) return;

    const { first, every, reducedAt, bounds, cost } = HERO_STORY;
    let clock = 0;
    let last = 0;
    let raf = 0;
    let inView = true;
    let dead = false;
    let step = -1;
    let lastCost = "";

    const story = (): void => {
      const t = reduce ? reducedAt : clock < first ? -1 : (clock - first) % every;
      // `findIndex` returning -1 past the last bound is the source's trailing `: 0` — the
      // story rests at step 0 from 15 s until the cycle comes round again.
      const s = t < 0 ? 0 : bounds.findIndex((bound) => t < bound) + 1;

      const money = usd(
        s < 4
          ? cost.base
          : s === 4
            ? cost.base + cost.climb * clamp((t - cost.from) / cost.over, 0, 1)
            : cost.settled,
      );
      if (money !== lastCost) {
        lastCost = money;
        if (s === 4) tick.textContent = HERO_COST_LINE(money);
      }

      if (s === step) return;
      step = s;
      HERO_PHASES.forEach((name, i) => hero.classList.toggle(name, s >= i + 1));
      hero.classList.toggle(HERO_OK, s === 6);
      // Step 4 is the one the cost line owns, so its entry in the table is the empty string.
      if (s !== 4) tick.textContent = HERO_TICK[s] ?? "";
    };

    const frame = (now: number): void => {
      raf = 0;
      clock += Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      story();
      if (inView && !dead) raf = requestAnimationFrame(frame);
    };
    const start = (): void => {
      if (raf !== 0 || reduce || !inView || dead) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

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

    const onVisible = (): void => {
      if (!document.hidden) start();
    };
    document.addEventListener("visibilitychange", onVisible);

    story();
    start();

    return () => {
      dead = true;
      if (raf !== 0) cancelAnimationFrame(raf);
      views?.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
      HERO_PHASES.forEach((name) => hero.classList.remove(name));
      hero.classList.remove(HERO_OK);
      tick.textContent = SEED;
    };
  }, [reduce]);

  return (
    <p className="hp-tick">
      {/* `h-dot` is the hero's own status dot, and the `.s` suffix is required: `.hero.g1
          .h-dot.s` is what turns it amber. The primitive-class rule's `\bdot\b` matches
          across the hyphen, which is the false positive disabled here. */}
      {/* eslint-disable-next-line no-restricted-syntax */}
      <i className="h-dot s" />
      <span data-tick="" ref={tickRef}>
        {SEED}
      </span>
    </p>
  );
}
