import { test, expect } from "bun:test";
import { DAY, HOUR, MIN, ago, dayS, dt, dur, hms, two, ymd } from "@/lib/format/time";

/** 2026-12-03T14:02:33Z — the instant the specs use for their worked examples. */
const T = Date.UTC(2026, 11, 3, 14, 2, 33);

test("two pads to width 2 and never truncates", () => {
  expect(two(0)).toBe("00");
  expect(two(5)).toBe("05");
  expect(two(59)).toBe("59");
  expect(two(123)).toBe("123");
});

test("MIN HOUR DAY are the source's exact literals", () => {
  expect(MIN).toBe(60_000);
  expect(HOUR).toBe(3_600_000);
  expect(DAY).toBe(86_400_000);
});

test("dur formats under a minute in whole seconds", () => {
  expect(dur(0)).toBe("0 s");
  expect(dur(45_000)).toBe("45 s");
  expect(dur(59_400)).toBe("59 s");
});

test("dur clamps negatives to zero", () => {
  expect(dur(-5_000)).toBe("0 s");
});

test("dur formats minutes, dropping a zero seconds tail", () => {
  expect(dur(60_000)).toBe("1 min");
  expect(dur(90_000)).toBe("1 min 30 s");
  expect(dur(150_000)).toBe("2 min 30 s");
});

test("dur formats hours, dropping a zero minutes tail and never showing seconds", () => {
  expect(dur(3_600_000)).toBe("1 h");
  expect(dur(3_660_000)).toBe("1 h 1 min");
  expect(dur(3_661_000)).toBe("1 h 1 min");
});

test("dur singularises one day and drops a zero hours tail", () => {
  expect(dur(86_400_000)).toBe("1 day");
  expect(dur(90_000_000)).toBe("1 day 1 h");
  expect(dur(172_800_000)).toBe("2 days");
});

test("ago is relative to the injected now, never the wall clock", () => {
  expect(ago(T, T)).toBe("just now");
  expect(ago(T, T + 44_999)).toBe("just now");
  expect(ago(T, T + 45_000)).toBe("1 min ago");
  expect(ago(T, T + 30 * MIN)).toBe("30 min ago");
  expect(ago(T, T + HOUR)).toBe("1 h ago");
  expect(ago(T, T + 5 * HOUR)).toBe("5 h ago");
  expect(ago(T, T + DAY)).toBe("1 days ago");
  expect(ago(T, T + 9 * DAY)).toBe("9 days ago");
});

test("ago treats a future instant as just now", () => {
  expect(ago(T + DAY, T)).toBe("just now");
});

test("dt renders the design's day-then-month shape", () => {
  expect(dt(T, "UTC")).toBe("3 Dec, 14:02");
  expect(dt(T, "UTC", true)).toBe("3 Dec, 14:02:33");
  expect(dt(Date.UTC(2026, 0, 2, 9, 0, 0), "UTC")).toBe("2 Jan, 09:00");
});

test("dt honours the timezone it is given, not the machine's", () => {
  expect(dt(T, "Asia/Singapore")).toBe("3 Dec, 22:02");
  expect(dt(T, "America/New_York")).toBe("3 Dec, 09:02");
});

test("hms is 24-hour and sliceable to HH:MM", () => {
  expect(hms(T, "UTC")).toBe("14:02:33");
  expect(hms(T, "UTC").slice(0, 5)).toBe("14:02");
  expect(hms(Date.UTC(2026, 11, 3, 0, 5, 9), "UTC")).toBe("00:05:09");
});

test("dayS is weekday, day, short month", () => {
  expect(dayS(T, "UTC")).toBe("Thu 3 Dec");
  expect(dayS(Date.UTC(2026, 0, 2, 9, 0, 0), "UTC")).toBe("Fri 2 Jan");
});

test("dayS keeps the leading weekday the status page strips with /^\\w+,? /", () => {
  expect(dayS(T, "UTC").replace(/^\w+,? /, "")).toBe("3 Dec");
});

test("ymd resolves the calendar day in the given zone", () => {
  expect(ymd(T, "UTC")).toBe("2026-12-03");
  expect(ymd(Date.UTC(2026, 11, 3, 20, 0, 0), "Asia/Singapore")).toBe("2026-12-04");
  expect(ymd(Date.UTC(2026, 11, 3, 2, 0, 0), "America/New_York")).toBe("2026-12-02");
  expect(ymd(Date.UTC(2026, 0, 9, 12, 0, 0), "UTC")).toBe("2026-01-09");
});
