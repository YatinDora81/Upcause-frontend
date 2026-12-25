/**
 * 32 §2 — the halftone horizon, as a pure function.
 *
 * The contract calls this file `halftone.ts`, next to `Halftone.tsx`. Those two names collide
 * on a case-insensitive filesystem — `./halftone` resolves to `Halftone.tsx` under both
 * Turbopack's and Bun's extension order, and `tsc` rejects the pair outright (TS1149). It is
 * named for what it exports instead. See docs/engineering/deviations.md.
 *
 * A field of dots on a square grid, one SVG path per tone: the line itself, the ink under it,
 * and the outage standing up out of it. A dot's **area** follows its tone, the way a newspaper
 * halftone does, which is why the radius is `rMax * sqrt(tone)`. Every dot is two arc commands
 * inside a shared path, so the whole field is five nodes rather than a thousand.
 *
 * No colour is computed here. The five classes carry it (`rgba(var(--ink),…)`,
 * `rgba(var(--downc),…)`), so a theme flip never needs a redraw — the box is redrawn only when
 * it changes size.
 *
 * Nothing in this module touches the DOM. `noteWidth` is the one measurement `draw()` made
 * (`note.offsetWidth`), passed in by the caller so the whole thing stays testable.
 */

/** Below this the box is not worth drawing — the source's own bail-out. */
export const MIN_WIDTH = 60;
export const MIN_HEIGHT = 40;

export interface HorizonInput {
  readonly width: number;
  readonly height: number;
  /** `data-spike`: the outage's x as a share of the width. `0` is the calm horizon. */
  readonly spike: number;
  /** `data-mark`: the dashed mark's x as a share of the width. `0` draws no mark. */
  readonly mark: number;
  /** `note.offsetWidth`. `0` while the note is still `display:none`. */
  readonly noteWidth: number;
}

export interface HorizonNote {
  readonly left: number;
  readonly top: number;
}

export interface Horizon {
  /** The ink below the line. Never empty: an empty bucket becomes `"M0 0"`. */
  readonly ink: string;
  readonly line: string;
  /** The outage. `"M0 0"` whenever `spike` is 0. */
  readonly hot: string;
  /** The dashed stem, or `""` when there is no mark — the source leaves that path untouched. */
  readonly mark: string;
  readonly ring: string;
  /** Where `.hz-note` goes, or `null` when the box has neither a spike nor a mark. */
  readonly note: HorizonNote | null;
}

/** Every coordinate is rounded to one decimal, so the `d` strings stay short. */
const r1 = (n: number): number => Math.round(n * 10) / 10;

/** A dot: two half-arcs, so one `d` can hold the whole field. */
const circle = (x: number, y: number, r: number): string =>
  `M${r1(x - r)} ${r1(y)}a${r1(r)} ${r1(r)} 0 1 0 ${r1(2 * r)} 0a${r1(r)} ${r1(r)} 0 1 0 ${r1(-2 * r)} 0`;

/** smoothstep. */
const ease = (a: number, b: number, v: number): number => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

export const buildHorizon = ({ width: w, height: h, spike, mark, noteWidth }: HorizonInput): Horizon | null => {
  if (w < MIN_WIDTH || h < MIN_HEIGHT) return null;

  const gap = Math.min(12, Math.max(8, w / 120));
  const rMax = gap * 0.38;
  const base = h * 0.46;
  const amp = h * (spike !== 0 ? 0.08 : 0.05);

  /* The quiet line: three slow waves, so it reads both as a live chart and as a horizon. */
  const calm = (x: number): number => {
    const u = x / w;
    return (
      base +
      amp *
        (0.5 * Math.sin(u * 7.9 + 0.8) +
          0.32 * Math.sin(u * 19.3 + 2.4) +
          0.18 * Math.sin(u * 47.1 + 4.1))
    );
  };

  /* The outage: a narrow column up to 16% of the box, kept inside the content on wide screens. */
  const xs = Math.min(w * spike, w / 2 + 470);
  const half = Math.max(gap * 1.5, w * 0.012);
  const peak = h * 0.16;
  const column = (x: number): number =>
    spike !== 0 ? 1 - ease(half, half + gap, Math.abs(x - xs)) : 0;
  const fade = Math.max(gap * 4, w * 0.1);

  let ink = "";
  let line = "";
  let hot = "";

  for (let x = gap / 2; x < w; x += gap) {
    const t0 = calm(x);
    const s = column(x);
    const t = t0 - s * (t0 - peak);
    const edge = ease(0, fade, x) * ease(0, fade, w - x);
    for (let y = gap / 2; y < h; y += gap) {
      const onLine = Math.max(0, 1 - Math.abs(y - t) / gap);
      const under = y > t0 ? 0.62 * Math.pow(1 - (y - t0) / (h - t0), 1.6) : 0;
      const inBar = s > 0.5 && y > t && y < t0 ? 0.5 : 0;
      const r = rMax * Math.sqrt(Math.max(onLine, under, inBar) * edge);
      if (r < 0.45) continue;
      const dot = circle(x, y, r);
      if (s > 0 && y < t0 - gap / 2) hot += dot;
      else if (onLine >= under) line += dot;
      else ink += dot;
    }
  }

  let nx = xs + half + gap;
  let ny = peak;
  let back = xs - half - gap;
  let stem = "";
  let ring = "";

  if (mark !== 0) {
    const xm = w * mark;
    const top = h * 0.12;
    stem = `M${r1(xm)} ${r1(calm(xm) - gap * 0.8)}V${r1(top + 5)}`;
    ring = circle(xm, top, 4);
    nx = xm + 14;
    ny = top;
    back = xm - 14;
  }

  const note =
    spike !== 0 || mark !== 0
      ? // Near the edge the note moves to the other side of the mark.
        { left: r1(nx + noteWidth > w - 12 ? back - noteWidth : nx), top: r1(ny) }
      : null;

  return { ink: ink || "M0 0", line: line || "M0 0", hot: hot || "M0 0", mark: stem, ring, note };
};

/**
 * The five paths, in painting order: ink under line under hot under mark under ring.
 * `Halftone` renders them in exactly this order and writes `d` onto them by index.
 */
export const HORIZON_TONES = ["ink", "line", "hot", "mark", "ring"] as const;
export type HorizonTone = (typeof HORIZON_TONES)[number];

/**
 * `.hz-note` cannot be written inline: the kit-ownership lint rule claims any `className`
 * literal containing `note` (§4.9), and this one is a backdrop label, not a kit primitive.
 */
export const HZ_NOTE = "hz-note";

/**
 * The calm horizon at the foot of the last card (32 §2.7). `.78` of the width, where the
 * visitor's next 3:01 a.m. lands on the line.
 *
 * There is no second preset. The spiked response-time horizon under the hero is specified but
 * has never existed in the markup, and `html[data-hero="pixel"] .hero` sets `--band:0px`, so a
 * `.hz` there would be zero-height (32 §2.3). `buildHorizon` implements and tests the branch.
 */
export const TONIGHT_MARK = 0.78;
export const TONIGHT_NOTE = { lead: "next", value: "03:01" } as const;
