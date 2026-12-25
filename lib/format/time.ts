import type { Ms } from "@/lib/clock";

/**
 * Date and time output is pinned to a fixed locale. The source called `toLocaleString([])`,
 * i.e. "whatever the machine says", which differs between the server and the browser and is a
 * guaranteed hydration mismatch (§7.3). `en-GB` is the locale that reproduces the design's own
 * rendered shape — `3 Dec, 14:02`, `Fri 2 Jan`, `14:02:33` (51 §8.5).
 * See docs/engineering/deviations.md.
 */
export const DATE_LOCALE = "en-GB";

export const MIN = 6e4;
export const HOUR = 36e5;
export const DAY = 864e5;

export const two = (n: number): string => String(n).padStart(2, "0");

/** `dur(90_000)` → `"1 min 30 s"`. Takes milliseconds; clamps negatives to `0 s`. */
export const dur = (ms: Ms): string => {
  let s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return s + " s";
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  s %= 60;
  return d
    ? d + (d === 1 ? " day" : " days") + (h ? " " + h + " h" : "")
    : h
      ? h + " h" + (m ? " " + m + " min" : "")
      : m + " min" + (s ? " " + s + " s" : "");
};

/** `now` is injected, never read: this helper is called during render (§5.2). */
export const ago = (t: Ms, now: Ms): string => {
  const d = now - t;
  return d < 45e3
    ? "just now"
    : d < HOUR
      ? Math.round(d / MIN) + " min ago"
      : d < DAY
        ? Math.round(d / HOUR) + " h ago"
        : Math.round(d / DAY) + " days ago";
};

type Field = "weekday" | "day" | "month" | "year" | "hour" | "minute" | "second";

/**
 * The separators are composed here rather than taken from the locale's own date-time pattern.
 * CLDR changed en-GB's connector from `", "` to `" at "`, so `toLocaleString` renders
 * `"3 Dec at 14:02"` on a current ICU and `"3 Dec, 14:02"` on an older one. Server and browser
 * do not ship the same ICU, so relying on that pattern reintroduces the hydration bug this
 * module exists to remove. Only the month and weekday abbreviations come from the locale.
 */
const fields = (
  t: Ms,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Readonly<Record<Field, string>> => {
  const out: Record<Field, string> = {
    weekday: "",
    day: "",
    month: "",
    year: "",
    hour: "",
    minute: "",
    second: "",
  };
  for (const part of new Intl.DateTimeFormat(DATE_LOCALE, { timeZone, ...options }).formatToParts(
    t,
  )) {
    if (part.type in out) out[part.type as Field] = part.value;
  }
  return out;
};

const CLOCK_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
};

/** `dt(t, "UTC")` → `"3 Dec, 14:02"`; with `seconds` → `"3 Dec, 14:02:33"`. */
export const dt = (t: Ms, timeZone: string, seconds = false): string => {
  const f = fields(t, timeZone, { day: "numeric", month: "short", ...CLOCK_OPTIONS });
  return `${f.day} ${f.month}, ${f.hour}:${f.minute}` + (seconds ? `:${f.second}` : "");
};

/** `"14:02:33"`. Call sites that want `HH:MM` do `.slice(0, 5)`, as the source does. */
export const hms = (t: Ms, timeZone: string): string => {
  const f = fields(t, timeZone, CLOCK_OPTIONS);
  return `${f.hour}:${f.minute}:${f.second}`;
};

/** `"Fri 2 Jan"`. */
export const dayS = (t: Ms, timeZone: string): string => {
  const f = fields(t, timeZone, { weekday: "short", day: "numeric", month: "short" });
  return `${f.weekday} ${f.day} ${f.month}`;
};

/**
 * `"2026-12-03"`. The source read `getFullYear/getMonth/getDate`, i.e. the *machine's* zone;
 * here the calendar day is resolved in the clock's zone instead, so a server and a browser in
 * different zones still agree.
 */
export const ymd = (t: Ms, timeZone: string): string => {
  const f = fields(t, timeZone, { year: "numeric", month: "2-digit", day: "2-digit" });
  return `${f.year}-${f.month}-${f.day}`;
};
