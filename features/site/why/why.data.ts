/**
 * `#why` — "Two phones at 3:01" (21 §2). Copy and path data only; the section ships zero
 * client JavaScript.
 *
 * Both phones are frozen at 3:01 in the markup. `.lk-time` is the literal string `3:01` and
 * must never be wired to a clock — a wall-clock read here would be a hydration error and would
 * break the one joke the section is built on (§7.3).
 */

/** 21 §2.3 — the four side buttons, in DOM order. Only the light theme paints them. */
export const HARDWARE = ["hw-l hw-1", "hw-l hw-2", "hw-l hw-3", "hw-r hw-4"] as const;

/** 21 §2.3 — the lock screen is the same minute on both devices. */
export const LOCK = { date: "Wednesday, 2 December", time: "3:01" } as const;

/** 21 §2.3 — the generic monitoring app's icon on the back phone. */
export const PLAIN_GLYPH = "M9 25h7l4-9 6 17 4-8h9";

/** 21 §2.4 — the Upcause mark: the U bowl and the chevron above it. */
export const US_GLYPH = {
  u: "M15 24v8a9 9 0 0 0 18 0v-8",
  hat: "M17 14.5 24 8.5l7 6",
} as const;

/** 21 §2.4 — the two lock-screen actions and their glyphs. Decorative text, not buttons. */
export const PHONE_ACTIONS = [
  {
    label: "Roll back #482",
    paths: ["M6.5 4.5 3 8l3.5 3.5", "M3 8h8a3.5 3.5 0 0 1 0 7H8.5"],
  },
  { label: "Acknowledge", paths: ["M4 9.5 7.5 13 14 5.5"] },
] as const;

/** 21 §2.5 — one `<path>` with five subpaths, then three of the five anchors get a dot. */
export const WIRES = {
  path: "M0 276H30L70 236H110M0 295H110M0 308V340M0 324H30L54 348H110M0 386H30L48 404H110",
  dots: [276, 295, 386],
} as const;

export interface Callout {
  readonly question: string;
  readonly answer: string;
}

/** 21 §2.5 — DOM order is load-bearing: `.calls li:nth-child(1…4)` are positioned one by one. */
export const CALLOUTS: readonly Callout[] = [
  { question: "Is it really down?", answer: "Three regions agree." },
  { question: "Why?", answer: "The deploy that set it off." },
  { question: "How bad?", answer: "What it hits and what it costs." },
  { question: "What now?", answer: "The fix, one tap away." },
];

/** Every user-visible string in `#why`, verbatim (21 §2). */
export const WHY_COPY = {
  mark: "The 3 a.m. alert",
  title: "Same outage. Two very different alerts at 3 a.m.",
  lede: "One tells you something broke. The other tells you what to do about it.",

  backTag: "Most monitors",
  /** U+2019, not an ASCII apostrophe. */
  backTagline: "It’s down. Nothing else.",
  backLabel:
    "A lock screen at 3:01 a.m. with a plain alert: checkout-api is down, HTTP 502",
  /** Caps, against the front phone's lower case — that contrast is the section. */
  backHead: "checkout-api is DOWN",
  backWhen: "now",
  backBody: ["HTTP 502"],

  frontTag: "Upcause",
  frontTagline: "Same minute, with the answers.",
  frontLabel:
    "The same lock screen with the Upcause alert opened: confirmed by 3 of 3 regions, the likely cause, the impact, the cost, and buttons to roll back or acknowledge",
  frontHead: "checkout-api is down",
  frontWhen: "now",
  frontBody: [
    "Confirmed by 3 of 3 regions",
    "Why: 502s began after deploy #482",
    "Impact: checkout and orders",
    "Cost: $97 so far, $200 a minute",
  ],

  callsLabel: "What the Upcause alert answers",
} as const;
