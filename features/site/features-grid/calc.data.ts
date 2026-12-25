import { usd } from "@/lib/format";

/**
 * 22 §3.6 / 30 §4.1 — the downtime-cost calculator. Two range inputs, four derived outputs,
 * no timers and no reduced-motion branch.
 */

export interface Slider {
  /** `<label for>` and `<output for>` both point at it, so the id is semantic, not a handle. */
  readonly id: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** The server-rendered value. Changing it changes all four outputs' SSR text (§7.3). */
  readonly initial: number;
}

/** Hourly value of the service, in whole dollars. */
export const VALUE: Slider = { id: "c-val", min: 1000, max: 100000, step: 1000, initial: 12000 };

/** Minutes of downtime so far. */
export const MINUTES: Slider = { id: "c-min", min: 1, max: 120, step: 1, initial: 7 };

/** `$12,000` an hour is `$200` a minute. `usd()` rounds, so no decimal ever appears. */
export const perMinute = (value: number): string => usd(value / 60);

export const incidentCost = (value: number, minutes: number): string =>
  usd((value / 60) * minutes);

/** 30 §4.1, verbatim: the suffix carries its own leading space, and `1` is singular. */
export const minutesText = (minutes: number): string =>
  minutes + (minutes === 1 ? " minute" : " minutes");

export const CALC_COPY = {
  /** The trailing space before each `<output>` is in the source and is load-bearing. */
  valueLabel: "One hour of this service is worth ",
  minutesLabel: "It has been down for ",
  costLead: "This incident has cost",
  rateSuffix: " a minute",
  kicker: "Downtime cost",
  title: "How bad?",
  body:
    "Each incident shows the revenue lost while it lasted, from an hourly value you set per "
    + "service. Drag the sliders.",
} as const;
