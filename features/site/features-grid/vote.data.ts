import type { RegionId } from "@/lib/constants";

/**
 * 30 §3 — "Low-noise alerts: three regions vote". The three cases, verbatim from the source's
 * `CASES` literal, in button order.
 */

/** 30 §3.3 — the four tones `setRow` can write. `.res.ok/.bad` are themed, `.idle`/`.wait` are not. */
export type VoteTone = "ok" | "bad" | "wait" | "idle";

export type VoteRow = readonly [tone: VoteTone, text: string];

export interface VoteCase {
  /** The segmented-control label (A 2085). */
  readonly label: string;
  /** `confirm: false` settles all three rows at once; `true` staggers rows 1 and 2. */
  readonly confirm: boolean;
  readonly rows: readonly [VoteRow, VoteRow, VoteRow];
  readonly verdict: string;
}

export const CASES: readonly [VoteCase, VoteCase, VoteCase] = [
  {
    label: "Healthy",
    confirm: false,
    rows: [
      ["ok", "200, 184 ms"],
      ["idle", "not asked"],
      ["idle", "not asked"],
    ],
    verdict: "Up. One passing check is enough, so nobody else is asked.",
  },
  {
    label: "Site goes down",
    confirm: true,
    rows: [
      ["bad", "timeout"],
      ["bad", "timeout"],
      ["bad", "timeout"],
    ],
    verdict: "3 of 3 regions failed. An incident opens and on-call is paged.",
  },
  {
    label: "A probe loses its network",
    confirm: true,
    rows: [
      ["bad", "timeout"],
      ["ok", "200, 171 ms"],
      ["ok", "200, 203 ms"],
    ],
    verdict:
      "1 of 3 failed, so nobody is paged. Singapore sits out until its own test checks pass.",
  },
];

/**
 * `showCase(2, false)` ran on load and overwrote the markup, so the server must render case 2
 * or the tile moves on hydration (§7.3).
 */
export const INITIAL_CASE = 2;

/** Row order is `["sgp","fra","iad"]` — load-bearing, the verdicts name Singapore as row 0. */
export const VOTE_REGIONS = ["sgp", "fra", "iad"] as const satisfies readonly RegionId[];

/**
 * 22 §3.3 — the three beams, 100×100 with `preserveAspectRatio="none"`, all converging at
 * (100, 50). Index matches `VOTE_REGIONS`.
 */
export const BEAMS: readonly [string, string, string] = [
  "M0 14.4C50 14.4 50 50 100 50",
  "M0 50H100",
  "M0 85.6C50 85.6 50 50 100 50",
];

/** 30 §3.4 — the animated run, in ms. Row 0 always settles first. */
export const VOTE_AT = {
  firstRow: 650,
  secondRow: 1350,
  thirdRow: 1700,
  verdictConfirmed: 2000,
  verdictAlone: 950,
} as const;

export const VOTE_COPY = {
  chooseLabel: "Choose a case",
  checking: "checking",
  waiting: "waiting",
  targetLabel: "Target",
  target: "shop.example.com",
  kicker: "Low-noise alerts",
  title: "Is it really down?",
  body: "An alert fires only when multiple regions agree. Try the three cases.",
} as const;

/** `\bseg\b` trips the kit-ownership lint rule (§4.9) and has no kit component of its own. */
export const VOTE_SEG = "seg";
