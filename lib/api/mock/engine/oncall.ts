/**
 * 51 §7.1 — who is on call, computed and never stored: calendar days since the start, at a
 * wall-clock handoff.
 *
 * This module also owns the engine's **calendar primitives**. The source read the machine's own
 * local time (`new Date(t).getHours()`, `setHours`, `getDay`), which cannot be reproduced on a
 * server, in a test, or on a second machine. Here every wall-clock question is asked of an
 * explicit IANA zone instead — the one the injected `Clock` reports. `rota()` therefore still
 * resolves in the VIEWER's zone and not in `schedule.tz`, exactly as the source does; the zone is
 * simply passed in rather than read from the host.
 */

import type { Ms } from "@/lib/clock";
import { DAY } from "@/lib/format/time";
import type { Schedule, Shift } from "../../contracts/schedule";

/* ── Calendar primitives ────────────────────────────────────────────────────── */

export interface LocalParts {
  year: number;
  /** 1-based, as the formatter reports it. */
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = Sunday, matching `Date.prototype.getDay()`. */
  weekday: number;
}

const FORMATTERS = new Map<string, Intl.DateTimeFormat>();

const formatter = (timeZone: string): Intl.DateTimeFormat => {
  const cached = FORMATTERS.get(timeZone);
  if (cached) return cached;
  const made = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  FORMATTERS.set(timeZone, made);
  return made;
};

/** The wall-clock fields of `t`, read in `tz`. */
export const partsIn = (t: Ms, tz: string): LocalParts => {
  const got: Record<string, number> = {};
  for (const part of formatter(tz).formatToParts(t)) {
    if (part.type !== "literal") got[part.type] = Number(part.value);
  }
  const year = got["year"] ?? 1970;
  const month = got["month"] ?? 1;
  const day = got["day"] ?? 1;
  return {
    year,
    month,
    day,
    hour: got["hour"] ?? 0,
    minute: got["minute"] ?? 0,
    second: got["second"] ?? 0,
    weekday: new Date(Date.UTC(year, month - 1, day)).getUTCDay(),
  };
};

const asUtc = (p: LocalParts): number =>
  Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);

/** The UTC offset in force at `t` in `tz`, in milliseconds. */
export const offsetAt = (t: Ms, tz: string): number =>
  asUtc(partsIn(t, tz)) - (t - (((t % 1000) + 1000) % 1000));

/**
 * The instant at which `tz`'s wall clock reads the given fields. `month` is 0-based and every
 * field may overflow, exactly like `Date.UTC`, so `day - 7` and `day + j * days` both work.
 * Two passes, because the first guess can land on the wrong side of a DST transition.
 */
export const fromLocal = (
  tz: string,
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): Ms => {
  const wall = Date.UTC(year, month, day, hour, minute, second, ms);
  const o1 = offsetAt(wall, tz);
  const t1 = wall - o1;
  const o2 = offsetAt(t1, tz);
  if (o2 === o1) return t1;
  const t2 = wall - o2;
  // When neither offset is self-consistent the wall time falls in a spring-forward gap and does
  // not exist. `Date` shifts such a reading forward, and `t1` is that instant.
  return offsetAt(t2, tz) === o2 ? t2 : t1;
};

/** Local midnight of the calendar day `t` falls in. `d0` in `dayBars`, the `at()` base in seed. */
export const localMidnight = (t: Ms, tz: string): Ms => {
  const p = partsIn(t, tz);
  return fromLocal(tz, p.year, p.month - 1, p.day);
};

/** Local wall-clock `hh:mm:ss` on the calendar day `t` falls in. */
export const atLocalTime = (t: Ms, tz: string, hour: number, minute = 0, second = 0): Ms => {
  const p = partsIn(t, tz);
  return fromLocal(tz, p.year, p.month - 1, p.day, hour, minute, second);
};

/* ── The rotation ───────────────────────────────────────────────────────────── */

/** A local calendar date as an integer day index, re-encoded as UTC midnight (51 §7.1). */
export const dayNo = (t: Ms, tz: string): number => {
  const p = partsIn(t, tz);
  return Math.round(Date.UTC(p.year, p.month - 1, p.day) / DAY);
};

/** `"YYYY-MM-DD"`, which the source parsed as local midnight, as the same integer day index. */
const dayNoOfDate = (ymd: string): number => {
  const [y = 1970, m = 1, d = 1] = ymd.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / DAY);
};

export function rota(sc: Schedule, t: Ms, tz: string): Shift | null {
  if (!sc.members.length) return null;
  const p = partsIn(t, tz);
  const [sy = 1970, sm = 1, sd = 1] = sc.start.split("-").map(Number);
  let n = dayNo(t, tz) - dayNoOfDate(sc.start);
  // The new shift starts at the handoff time, not at midnight.
  if (p.hour * 60 + p.minute < sc.handoff) n--;
  if (n < 0) return null;
  const k = Math.floor(n / sc.days);
  const edge = (j: number): Ms =>
    fromLocal(tz, sy, sm - 1, sd + j * sc.days, Math.floor(sc.handoff / 60), sc.handoff % 60);
  const user = sc.members[k % sc.members.length];
  if (user === undefined) return null;
  return { user, from: edge(k), to: edge(k + 1) };
}

/** Overrides win, latest-created first on an overlap. Half-open interval `[from, to)`. */
export const shiftAt = (sc: Schedule, t: Ms, tz: string): Shift | null => {
  const o = sc.overrides.filter((x) => t >= x.from && t < x.to).sort((a, b) => b.from - a.from)[0];
  return o ? { user: o.user, from: o.from, to: o.to, override: true } : rota(sc, t, tz);
};
