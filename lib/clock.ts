export type Ms = number;

export interface Clock {
  now(): Ms;
  /** IANA timezone. seed(), schedules, windows and reports store this. */
  timeZone(): string;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  timeZone: () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
};

export const frozenClock = (at: Ms, tz = "UTC"): Clock => ({ now: () => at, timeZone: () => tz });

/** Floor to the minute so a `use cache` scope produces a stable, cacheable value. */
export const quantise = (c: Clock, ms = 60_000): Clock => ({
  now: () => Math.floor(c.now() / ms) * ms,
  timeZone: c.timeZone,
});
