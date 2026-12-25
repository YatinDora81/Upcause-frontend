/**
 * `#how` — the demo incident's copy and its state machine's literals (21 §1, 30 §1).
 *
 * Everything the machine reads lives here so the server can render step 4 — the hydration
 * contract (§7.3) — from the same numbers the client animates with.
 */

/** 30 §1.4 — `log(row)`: `[#log-t, #log-x]`. */
export type LogRow = readonly [time: string, text: string];

/** 30 §1.7 — the single-winner `on` child of each region's `.rv`. */
export type RegionTone = "ok" | "wait" | "bad";

/** 30 §1.7 — the single-winner `on` child of `#status`. */
export type StatusKind = "up" | "susp" | "dn";

/** 30 §1.7 — `#tally`'s class is replaced wholesale with `"lab " + tone`. */
export type TallyTone = "ok" | "warn" | "bad";

/** 30 §1.2 — seconds since the first failed check, at steps 0 to 6. */
export const AT = [0, 0, 7, 24, 372, 391, 391] as const;

/** 30 §1.2 — the alert goes out 29 s in. */
export const SENT_AT = 29;

/** 30 §1.2 — $12,000 an hour, so $200 a minute. */
export const RATE = 12000 / 3600;

export const TALLY = [
  "3 of 3 passing",
  "1 of 3 failing, asking the others",
  "3 of 3 failing",
  "3 of 3 failing",
  "3 of 3 failing",
  "3 of 3 passing",
  "3 of 3 passing",
] as const;

export const LOG = [
  ["03:00:37", "Check passed from Virginia. 200 in 203 ms."],
  ["03:01:07", "Check failed from Singapore. Asking two more regions."],
  ["03:01:14", "Confirmed by Frankfurt and Virginia. Incident opened."],
  ["03:01:31", "Evidence saved. Likely cause found."],
  ["03:06:36", "No answer for 5 minutes. Escalated to you."],
  ["03:07:38", "Rolled back to #481. All regions pass."],
  ["03:07:40", "Postmortem drafted. Ready to edit."],
] as const satisfies readonly LogRow[];

/** 30 §1.9 — written over `LOG[4]` for the 2400 ms the `sent` class is on. */
export const LOG_SENT: LogRow = ["03:01:36", "Alert sent to on-call: cause, impact, cost so far."];

/**
 * 30 §1.9 — `play()`'s timeline as cumulative offsets from the call, which is what the source's
 * running `t` adds up to: `DWELL = [2000, 1900, 2200, 2500, 2400]` plus a 1300 ms tail.
 */
export const PLAY_AT = {
  step1: 2000,
  step2: 3900,
  step3: 6100,
  sent: 8600,
  opened: 11000,
  rest: 12300,
} as const;

/** 30 §1.9 — the `--dur` handed to each step. `alert` is `DWELL[4] + 1300`. */
export const PLAY_DUR = { step1: 1900, step2: 2200, step3: 2500, alert: 3700 } as const;

/** 30 §1.5 — cost/age tween lengths, in ms. */
export const TWEEN_MS = { step2: 500, step3: 500, sent: 400, opened: 1200, fix: 1500 } as const;

/** 30 §1.10 — the rollback. Regions recover at 450 / 830 / 1210 ms. */
export const FIX_AT = { region: 450, stagger: 380, done: 1700, learn: 4300 } as const;

/** 30 §1.10 — the same phases under `prefers-reduced-motion: reduce`. */
export const FIX_REDUCED = { region: 0, done: 50, learn: 900 } as const;

/** 30 §1.10 — `mark(5, 1700)` first, then `show(5, 2600)` re-marks the same step. */
export const FIX_DUR = { marked: 1700, settled: 2600 } as const;

/** 30 §1.6 — `(ms || 1) + "ms"`: a step marked with no duration animates instantly. */
export const INSTANT_DUR = 1;

export const LAST_STEP = 6;
/** 30 §1.11 — `jump(4)`: the page opens on the moment that matters. */
export const OPEN_STEP = 4;

/** 30 §1.11 — the one-shot autoplay fires when half of `#app` is on screen. */
export const AUTOPLAY_THRESHOLD = 0.5;

/**
 * 21 §0 — the ids the stylesheet and both nav menus depend on. `#demo` is the "How it works"
 * link's target, not `#how` (21 §4.1); do not "fix" either one.
 */
export const DEMO_IDS = {
  stage: "demo",
  app: "app",
  status: "status",
  tally: "tally",
  logTime: "log-t",
  logText: "log-x",
  fix: "fix",
  toggle: "toggle",
} as const;

export const atOf = (n: number): number => AT[n] ?? 0;
export const logAt = (n: number): LogRow => LOG[n] ?? LOG[0];
export const tallyAt = (n: number): string => TALLY[n] ?? TALLY[0];

/** 30 §1.7 — `const down = n >= 2 && n <= 4`, the red ambient glow behind the window. */
export const isDownAt = (n: number): boolean => n >= 2 && n <= 4;

export const statusAt = (n: number): StatusKind =>
  n === 1 ? "susp" : isDownAt(n) ? "dn" : "up";

export const tallyToneAt = (n: number): TallyTone =>
  n === 1 ? "warn" : isDownAt(n) ? "bad" : "ok";

export type RegionTones = readonly [RegionTone, RegionTone, RegionTone];

export const regionsAt = (n: number): RegionTones =>
  n === 1 ? ["bad", "wait", "wait"] : isDownAt(n) ? ["bad", "bad", "bad"] : ["ok", "ok", "ok"];

/**
 * 30 §1.4 — `span(s)`, the "open for" duration.
 *
 * Deliberately not `lib/format`'s `dur()`: that one drops the seconds on a whole minute
 * (`"1 min"`), and the counter tweens straight through 60 s on its way to 6 min 12 s. The
 * source prints `"1 min 0 s"` there, so this keeps the source's shape.
 */
export const openFor = (seconds: number): string => {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  return (m ? m + " min " : "") + (s % 60) + " s";
};

export interface DemoStep {
  /** `.sn` */
  readonly time: string;
  /** `.stt` */
  readonly title: string;
  /** `.sd` */
  readonly desc: string;
}

/** 21 §1.4 — the six moments, in DOM order. The machine indexes them 1…6. */
export const STEPS: readonly DemoStep[] = [
  { time: "03:01:07", title: "Detect", desc: "A check fails in one region." },
  { time: "03:01:14", title: "Confirm", desc: "Other regions re-check." },
  { time: "03:01:31", title: "Diagnose", desc: "A likely cause is written up." },
  { time: "03:01:36", title: "Alert", desc: "Cause, impact, cost so far." },
  { time: "03:07:38", title: "Fix", desc: "One click away." },
  { time: "03:07:40", title: "Learn", desc: "A postmortem draft is ready." },
];

export interface DemoRegion {
  /** `data-r` and the visible `.rc` code. */
  readonly code: string;
  readonly name: string;
  /** `.v.ok` — status then the `<i>` timing. */
  readonly ok: readonly [string, string];
  /** `.v.wait.warn`. Singapore has no re-checking state: it is the region that failed first. */
  readonly wait: string | null;
  /** `.v.bad` */
  readonly bad: readonly [string, string];
}

/** 30 §1.1 — `REGIONS = ["sgp", "fra", "iad"]`; the order is load-bearing. */
export const DEMO_REGIONS: readonly DemoRegion[] = [
  {
    code: "sgp",
    name: "Singapore",
    ok: ["200", "184 ms"],
    wait: null,
    bad: ["502", "2,310 ms"],
  },
  {
    code: "fra",
    name: "Frankfurt",
    ok: ["200", "171 ms"],
    wait: "re-checking",
    bad: ["502", "1,940 ms"],
  },
  {
    code: "iad",
    name: "Virginia",
    ok: ["200", "203 ms"],
    wait: "re-checking",
    bad: ["502", "2,105 ms"],
  },
];

/** 21 §1.6 — the response-time plot, verbatim. The whole `<svg>` is `aria-hidden`. */
export const PLOT = {
  gridlines: "M0 37.5H600M0 75H600M0 112.5H600",
  area:
    "M0 98L20 94L40 99L60 95L80 91L100 96L120 100L140 94L160 96L180 98L200 92L220 95L240 99L260 96L280 93L300 97L320 94L340 98L360 93L380 96L400 97L420 92L440 95L460 99L480 94L500 96L520 92L540 97L560 93V150H0Z",
  line:
    "M0 98L20 94L40 99L60 95L80 91L100 96L120 100L140 94L160 96L180 98L200 92L220 95L240 99L260 96L280 93L300 97L320 94L340 98L360 93L380 96L400 97L420 92L440 95L460 99L480 94L500 96L520 92L540 97L560 93",
  tailOk: { area: "M560 93L580 96L600 94V150H560Z", line: "M560 93L580 96L600 94" },
  tailBad: {
    area: "M560 93L580 96L586 95V150H560Z",
    line: "M560 93L580 96L586 95",
    spikeArea: "M586 95L590 22H600V150H586Z",
    spikeLine: "M586 95L590 22H600",
  },
  tailFix: {
    spikeArea: "M560 93L564 22H588V150H560Z",
    spikeLine: "M560 93L564 22H588",
    area: "M588 22L592 95L600 93V150H588Z",
    line: "M588 22L592 95L600 93",
  },
} as const;

/** Every user-visible string in `#how`, verbatim (21 §1). */
export const HOW_COPY = {
  mark: "How it works",
  title: "One night, minute by minute.",
  lede:
    "The same incident, from the first failed check to the postmortem. It plays up to the moment you were woken, then waits for you.",
  stepsLabel: "How an incident flows",

  monitor: "checkout-api",
  kind: "API check",
  /** The space before the unit is the source's. */
  interval: "every 30 s",
  up: "Up",
  suspect: "Suspect",
  down: "Down",

  plotLabel: "Response time",
  plotRange: "last 40 minutes",
  deploy: "deploy #482",
  axis: ["40 min ago", "20 min ago", "now"],

  checkedFrom: "Checked from",

  incident: "Incident",
  emptyTitle: "No open incidents",
  emptyBody: "The last one was 12 days ago.",
  suspTitle: "One failed check",
  suspBody: "Singapore got a 502. Asking Frankfurt and Virginia before anyone is woken.",

  incidentIdLabel: "Incident ",
  incidentId: "inc_7",
  openFor: "open for ",
  resolvedIn: "resolved in 6 min 31 s",

  whyLabel: "Why it broke",
  whyWait: "Collecting evidence from three regions…",
  whyDoneBefore: "502 errors began 3 minutes after deploy ",
  whyDoneDeploy: "#482",
  whyDoneAfter: " went live.",
  evidence: ["response body", "headers", "3 traceroutes"],

  costLabelOpen: "What it has cost so far",
  costLabelDone: "What it cost",
  costSeed: "$1,240.00",
  ageSeed: "6 min 12 s",
  costNoteOpen: "Rising by $200 a minute. Checkout and orders are affected.",
  costNoteDone: "It stopped the moment the rollback went through.",

  fixLabel: "How to fix it",
  fixWait: "The suggested fix arrives with the alert.",
  fixSent: "Sent with the alert: roll back #482. Waiting for on-call.",
  fixCta: "Roll back #482",
  fixCaption: "Suggested fix. Nothing runs until you press it.",
  fixRun: "Rolling back to #481…",
  fixDoneLead: "Rolled back",
  fixDoneMiddle: " to ",
  fixDoneBuild: "#481",
  fixDoneTail: ". All 3 regions pass.",
  draft: "Draft",
  postmortem: "The postmortem is written and ready to edit.",

  /** 30 §1.8 — the toggle's two labels. */
  pause: "Pause demo",
  replay: "Replay from 03:01",
  barNote: "Demo with sample data. Press Roll back and watch it close.",

  /** 30 §1.9 / §1.10 — the two live-region announcements. */
  saidEscalated: "The alert has escalated to you. Press Roll back.",
  saidRolledBack:
    "Rolled back to 481. All three regions pass. The incident closed after 6 minutes 31 seconds.",
} as const;
