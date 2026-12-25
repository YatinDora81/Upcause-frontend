import type { SiteIconName } from "@/components/kit";
import { two, usd } from "@/lib/format";
import type { ChannelChip } from "@/features/site/channels/channels.data";
import { SIM_NODE } from "./sim-classes";

/**
 * 31 §4 — "One real second plays one minute. The alert goes out at 03:01:36, 29 s into the
 * outage: $97 at the start, $1,097 when step 2 rings, $2,097 when step 3 does."
 */

/** 03:01:36, in seconds past midnight. */
export const SENT = 3 * 3600 + 96;
/** One escalation wait, in simulated seconds. */
export const STEP = 300;
/** The whole policy: ten simulated minutes, ten real seconds. */
export const END = 2 * STEP;
/** Simulated seconds per real second. */
export const SPEED = 60;

/** The outage started 29 s before the alert, and costs $12,000 an hour. */
const LEAD = 29;
const PER_HOUR = 12000;

/**
 * The initial markup is not a separate snapshot: it is this simulation at
 * 03:07:19 − 03:01:36 = 343 s, acknowledged on step 2. Every authored value falls out of it —
 * `03:07:19`, `$1,240`, `--p:1` and `--p:.143`, done / hit / off, "Acknowledged at 03:07:19.".
 */
export const SNAPSHOT_T = 343;

export const clock = (seconds: number): string => {
  const s = Math.floor(seconds);
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};

export const cost = (t: number): string => usd(((LEAD + t) * PER_HOUR) / 3600);

/** Not `lib/format`'s `dur`: this one keeps the source's `1 min 0 s`, and takes seconds. */
export const spent = (s: number): string =>
  (s >= 60 ? `${Math.floor(s / 60)} min ` : "") + `${s % 60} s`;

/** Wire `i` fills linearly while `t` crosses its own five minutes. */
export const wireFill = (t: number, i: number): string =>
  Math.min(1, Math.max(0, (t - i * STEP) / STEP)).toFixed(3);

/** 31 §4.2 — the line under a node that is ringing. */
const WAITING: readonly [string, string, string] = [
  "Waiting for an answer…",
  "Ringing…",
  "Calling everyone…",
];

/** …and under one the alert has already passed. Step 3 never becomes a past step. */
const SILENT: readonly [string, string, string] = ["Told. No answer.", "Rang. No answer.", ""];

const NEVER_RAN = "Never ran.";
const NOT_REACHED = "Not reached yet.";

export interface NodeView {
  readonly className: string;
  readonly result: string;
}

/**
 * 31 §4.4 — `paint(cur, ended)`, for one node. `ended` is the acknowledgement, not the end of
 * the run: the ten-minute timeout paints with `ended === false`, which is why node 3 is left
 * ringing and "Calling everyone…" after it.
 */
export const nodeView = (i: number, cur: number, ended: boolean, t: number): NodeView => {
  if (i < cur) return { className: SIM_NODE.done, result: SILENT[i] ?? "" };
  if (i > cur)
    return ended
      ? { className: SIM_NODE.off, result: NEVER_RAN }
      : { className: SIM_NODE.idle, result: NOT_REACHED };
  if (ended) return { className: SIM_NODE.hit, result: `Acknowledged at ${clock(SENT + t)}.` };
  return { className: SIM_NODE.ringing, result: WAITING[i] ?? "" };
};

/** 31 §4.8 — the two terminal verdicts. Both are announced; the start line is not. */
export const timeoutVerdict = (t: number): string =>
  `Ten minutes of silence, so the whole team is being called. ${cost(t)} so far, and still climbing.`;

export const ackVerdict = (step: number, t: number): string =>
  step === 0
    ? `Acknowledged ${spent(Math.floor(t))} after the alert. Steps 2 and 3 never run, and nobody else is woken. ${cost(t)} so far.`
    : `On-call slept through it, so the next person was rung and acknowledged at ${clock(SENT + t)}. Step 3 never runs. ${cost(t)} so far.`;

export interface SimNode {
  readonly icon: SiteIconName;
  readonly step: string;
  /** The `.mono` time in the node's key line — when that step fires. */
  readonly at: string;
  /** How many of the three bars light up. */
  readonly loudness: 1 | 2 | 3;
  /** The `role="img"` label on the meter. */
  readonly volume: string;
  readonly title: string;
  readonly chips: readonly ChannelChip[];
}

/** 22 §2.4 — three steps, in order. The two wires sit between them. */
export const SIM_NODES: readonly SimNode[] = [
  {
    icon: "user",
    step: "Step 1",
    at: "03:01:36",
    loudness: 1,
    volume: "Quiet",
    title: "On-call engineer",
    chips: [
      { label: "Slack", icon: "hash", brand: "slack" },
      { label: "Discord", icon: "headset", brand: "discord" },
      { label: "Email", icon: "mail", brand: "gmail" },
      { label: "Push", icon: "bell" },
      { label: "WhatsApp", icon: "bubble", brand: "whatsapp" },
    ],
  },
  {
    icon: "users",
    step: "Step 2",
    at: "03:06:36",
    loudness: 2,
    volume: "Louder",
    title: "Next on call",
    chips: [
      { label: "Phone call", icon: "phone" },
      { label: "SMS", icon: "bubble" },
    ],
  },
  {
    icon: "team",
    step: "Step 3",
    at: "03:11:36",
    loudness: 3,
    volume: "Loudest",
    title: "The whole team",
    chips: [
      { label: "Phone call", icon: "phone" },
      { label: "Slack", icon: "hash", brand: "slack" },
    ],
  },
];

/** 22 §2.2–2.6 — every fixed string in the section. */
export const ESCALATION_COPY = {
  title: "If nobody answers, it gets louder.",
  lede: "An escalation policy decides who is told, how, and how long to wait before trying someone else. It stops the moment a person acknowledges.",
  policy: "Escalation policy for checkout-api",
  active: "Active",
  wire: "5 min",
  clockLabel: "Clock",
  costLabel: "Cost so far",
  /** What happened that night — the only verdict the simulator never computes. */
  night:
    "That night: five quiet minutes, so the next person on call was rung. Acknowledged at 03:07:19, rolled back at 03:07:38.",
  started: "The alert is out. Press Acknowledge when you would have woken up.",
  run: "Run it yourself",
  rerun: "Run it again",
  ack: "Acknowledge",
  ticks: [
    "Any number of steps, each with its own people, channels and wait",
    "On-call schedules decide who “on-call” is this week",
    "One tap on Acknowledge stops everything after it",
  ],
} as const;
