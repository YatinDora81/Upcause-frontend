import type { Ms } from "@/lib/clock";
import { two } from "@/lib/format/time";

/**
 * The night clock's arithmetic and its copy (31 §1).
 *
 * `countdownToNight` is **pure**: it takes the instant as a parameter and never reads the wall
 * clock, so it is unit-testable and can never be the thing that makes a render non-cacheable.
 * It is still *local-time* arithmetic — `setHours`/`setDate` on a `Date` are DST-aware in a way
 * that `now + k` is not (31 §1.3 rule 1) — which is why only `NightClock`, after mount, ever
 * calls it. The visitor's zone is unknowable on the server.
 */

/** 03:01 local, the minute the demo incident starts. */
export const NIGHT_HOUR = 3;
export const NIGHT_MINUTE = 1;

/** 2 Hz, deliberately faster than 1 Hz so the seconds digit never visibly lags (31 §1.4). */
export const POLL_MS = 500;

export interface NightCountdown {
  /** 0–23; the hours pair is never more than two digits. */
  readonly hours: number;
  readonly minutes: number;
  readonly seconds: number;
  /** H₁H₂M₁M₂S₁S₂ — exactly six characters, one per tile, in document order. */
  readonly digits: string;
  /** The whole 03:01 minute, during which the clock rests at zero instead of rolling to 23:59:59. */
  readonly resting: boolean;
}

export const countdownToNight = (now: Ms): NightCountdown => {
  const at = new Date(now);
  const next = new Date(now);
  next.setHours(NIGHT_HOUR, NIGHT_MINUTE, 0, 0);
  if (next.getTime() <= at.getTime()) next.setDate(next.getDate() + 1);

  const resting = at.getHours() === NIGHT_HOUR && at.getMinutes() === NIGHT_MINUTE;
  const left = resting ? 0 : Math.max(0, Math.floor((next.getTime() - at.getTime()) / 1000));
  const hours = Math.floor(left / 3600);
  const minutes = Math.floor(left / 60) % 60;
  const seconds = left % 60;

  return { hours, minutes, seconds, digits: two(hours) + two(minutes) + two(seconds), resting };
};

/**
 * The accessible equivalent of the six tiles, written into `p.sr#clock-sr` once a minute.
 * Unpadded integers and a lowercase `a.m.` with periods, exactly as 31 §1.3 rule 7 spells it.
 */
export const nightSentence = ({ hours, minutes }: NightCountdown): string =>
  `${hours} hours and ${minutes} minutes until your next 3:01 a.m.`;

/** The six server-rendered digits and the literal word in `b#now-time` (23 §5.2). */
export const PLACEHOLDER_DIGIT = "0";
export const PLACEHOLDER_TIME = "late";

export const CLOCK_COPY = {
  before: "It’s ",
  after: " where you are. Your next 3:01 a.m. is in",
  hours: "hours",
  minutes: "minutes",
  seconds: "seconds",
} as const;

/** The script's three handles. They stay ids because the source's CSS and tests name them. */
export const CLOCK_IDS = { clock: "clock", now: "now-time", sr: "clock-sr" } as const;

/** `.cg i span.tick{animation:tick .3s var(--ease)}` (03 §14) — restarted per changed digit. */
export const TICK = "tick";
