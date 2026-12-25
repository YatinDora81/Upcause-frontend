/**
 * The hero's copy and the story it plays (20 §5.3, 13 §4, A `#upcause-hero-js` lines 1380–1528).
 *
 * `<html data-hero="pixel">` is hard-coded at A 26 and re-asserted by the boot script at A 45,
 * so only the pixel design ships: the dawn / paper / cloud / poster blocks and their palettes
 * are not ported (13 §0, styles/site/08-hero-pixel.css).
 */

export type HeroHeadlinePart =
  | { readonly kind: "text"; readonly text: string }
  | { readonly kind: "em"; readonly text: string }
  | { readonly kind: "br" };

/**
 * A 1340, segment by segment. The three `<em>`s are semantic emphasis, not spans —
 * `.hero h1 em{font-style:italic}` hooks the element, and the words are genuinely stressed.
 * Kept as data so the punctuation and the two `<br>` positions are reviewable against the line.
 */
export const HERO_HEADLINE: readonly HeroHeadlinePart[] = [
  { kind: "text", text: "Uptime monitoring that tells you" },
  { kind: "br" },
  { kind: "em", text: "why" },
  { kind: "text", text: " it broke, what it " },
  { kind: "em", text: "cost" },
  { kind: "text", text: "," },
  { kind: "br" },
  { kind: "text", text: "and how to " },
  { kind: "em", text: "fix" },
  { kind: "text", text: " it." },
];

export const HERO_COPY = {
  /** A 1341. Curly quotes U+201C / U+201D, and the closing one comes after the full stop. */
  lede:
    "Most monitors stop at “your site is down.” Upcause confirms it from three regions, " +
    "finds the likely cause, puts a number on the damage and hands you the fix.",
  /** A 1349. */
  micro: "Nothing to install. It is tested from a real probe before anything is saved.",
} as const;

/** `.rise` carries an inline `--i`; `.hero .rise{animation-delay:calc(var(--i, 0) * .08s)}`. */
export const HERO_RISE = { headline: 0, lede: 1, form: 2, micro: 3 } as const;

/**
 * A 1418–1426 — the seven status lines, indexed by the story step. Index 4 is the empty string
 * on purpose: during that step the line shows the live cost instead (see `HERO_COST_LINE`).
 * The middots are U+00B7.
 */
export const HERO_TICK: readonly string[] = [
  "checkout-api · 3 of 3 regions passing",
  "one failed check in Singapore · asking two more regions",
  "checkout-api is down · confirmed by 3 of 3 regions",
  "why: 502s began 3 minutes after deploy #482",
  "",
  "fix: roll back #482",
  "rolled back · fixed in 6 min 31 s",
];

/** A 1440 — step 4 narrates the money instead of a fixed line. */
export const HERO_COST_LINE = (cost: string): string => `cost: ${cost} so far, $200 a minute`;

/** A 1415–1416 and the `story()` thresholds at A 1434–1436. Seconds. */
export const HERO_STORY = {
  /** Seconds of calm before the first incident plays. */
  first: 3,
  /** Then one every this many seconds. */
  every: 28,
  /** `T` the story is frozen at under `prefers-reduced-motion` — the fixed, settled end. */
  reducedAt: 9.5,
  /** Upper bounds of steps 1…6; `T` below the first is step 0. */
  bounds: [1.2, 3, 5, 7, 8.5, 15] as readonly number[],
  /** Dollars at rest, the climb during step 4, and the total it lands on. */
  cost: { base: 97, climb: 1206, settled: 1303, from: 5, over: 1.8 },
} as const;

/** The cumulative classes the story writes on `section.hero#top`; the CSS reads them (13 §1.4). */
export const HERO_PHASES: readonly string[] = ["g1", "g2", "g3", "g4", "g5"];
export const HERO_OK = "ok";

/**
 * A 1485–1486 — the six-step shade ramp the pixel canvas paints with, darkest block last.
 * Not tokens: the source hard-codes both ramps and picks one from `html[data-theme]`.
 */
export const PIXEL_DARK: readonly string[] = [
  "#e4ff9a",
  "#9cf06a",
  "#3dd68c",
  "#1fa766",
  "#0f6b49",
  "#0a3d29",
];
export const PIXEL_LIGHT: readonly string[] = [
  "#0a7341",
  "#1fa766",
  "#3dd68c",
  "#7fe3a8",
  "#b9f0cd",
  "#dff7e8",
];

/** Fallbacks for `--warn` / `--down` when `getComputedStyle` has nothing yet (A 1496). */
export const PIXEL_WARN = "#ffc53d";
export const PIXEL_DOWN = "#ff6369";
