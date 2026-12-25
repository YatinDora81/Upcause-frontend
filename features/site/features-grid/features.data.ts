/**
 * 22 §3 — `#features`, the six question cards. Everything here is copy or geometry; the three
 * interactive cards keep their own `vote.data.ts` / `calc.data.ts`.
 */

export const FEATURES_COPY = {
  mark: "Features",
  title: "The questions a “DOWN” alert leaves you with. Answered inside ours.",
} as const;

/** Card 2 — AI root cause (A 2098). The `#482` is a `.mono` span inside the sentence. */
export const CAUSE = {
  tag: "Likely cause",
  incident: "inc_7",
  sayBefore: "502 errors began 3 minutes after deploy ",
  sayMono: "#482",
  sayAfter: " went live.",
  facts: [
    ["Failure type", "HTTP 502"],
    ["Seen from", "sgp, fra, iad"],
    ["Evidence", "Body, headers, 3 traceroutes"],
  ],
  kicker: "AI root cause analysis",
  title: "Why?",
  body: "Every failure comes with a plain-language diagnosis and the evidence behind it.",
} as const;

/**
 * Card 3 — deploy correlation (A 2112). Twelve bars in source order; the last three are the
 * post-deploy spike and carry `.hot`. `--h` keeps its `%` unit, as authored.
 */
export const EBARS: readonly string[] = [
  "6%",
  "5%",
  "7%",
  "5%",
  "6%",
  "5%",
  "6%",
  "7%",
  "9%",
  "64%",
  "90%",
  "96%",
];

/** The first index that carries `.hot`. */
export const EBARS_HOT = 9;

export const DEPLOY = {
  axis: "Error rate, per minute",
  window: "02:52 to 03:03",
  mark: "deploy #482",
  gap: "3 min later",
  kicker: "Deploy correlation",
  title: "What changed?",
  body: "Incidents are linked to the commit or release that most likely caused them.",
} as const;

/** Card 5 — self-healing (A 2135). Only the first row has a real button. */
export const HEAL = {
  tag: "Suggested fix for inc_7",
  state: "waits for approval",
  rollbackBefore: "Roll back to ",
  rollbackMono: "#481",
  approve: "Approve",
  rolling: "Rolling back…",
  approved: "Approved by you",
  ready: "ready",
  rows: ["Restart checkout-api", "Scale up"],
  kicker: "Self-healing",
  title: "What now?",
  body: "Restart, roll back or scale up from a single approve button in Slack.",
} as const;

/** 30 §4.2 — the delay before `.done` lands. Zero under reduced motion. */
export const HEAL_MS = 900;

/** Card 6 — postmortem (A 2146). */
export const POSTMORTEM = {
  title: "Postmortem: checkout-api returned 502s after deploy #482",
  draft: "Draft",
  when: "written when the incident closed",
  rows: [
    ["Cause", "Deploy #482, live at 02:58."],
    ["Impact", "6 min 31 s, $1,303 in lost revenue."],
  ],
  kicker: "Auto-drafted postmortems",
  cardTitle: "And tomorrow morning?",
  body: "Timeline, cause, impact and action items are ready when an incident closes.",
} as const;

/**
 * A 2151–2152, carried over verbatim: these three declarations override `.rows`' shared
 * `84px minmax(0,1fr)` / 14px grid for the postmortem card only, and there is no CSS Module
 * here to lift them into — `styles/site/**` is a frozen port (§4.9.5).
 */
export const PM_ROWS_STYLE = { marginTop: 8 } as const;
export const PM_ROW_STYLE = {
  gridTemplateColumns: "72px minmax(0,1fr)",
  fontSize: 13,
} as const;
