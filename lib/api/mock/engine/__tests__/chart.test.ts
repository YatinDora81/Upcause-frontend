import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import { DAY, HOUR } from "@/lib/format/time";
import type { Monitor } from "@/lib/api/contracts/monitor";
import { monOf, type Db } from "@/lib/api/mock/db";
import { CHART_BUCKETS, RANGES, chart } from "@/lib/api/mock/engine/chart";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const mon = (db: Db, id: string): Monitor => {
  const m = monOf(db, id);
  if (!m) throw new Error("missing monitor " + id);
  return m;
};

test("the four ranges are the exact spans the source names", () => {
  expect(RANGES).toEqual({ "6h": 6 * HOUR, "24h": DAY, "7d": 7 * DAY, "30d": 30 * DAY });
  expect(CHART_BUCKETS).toBe(60);
});

test("a chart is 60 buckets over the range, ending at now", () => {
  const db = fresh();
  const s = chart(mon(db, "m_42"), "24h", "all", T);
  expect(s.points).toHaveLength(60);
  expect(s.from).toBe(T - DAY);
  expect(s.to).toBe(T);
  expect(s.region).toBe("all");
});

test("the series is deterministic: the same monitor and range give the same numbers", () => {
  const db = fresh();
  const s = chart(mon(db, "m_42"), "24h", "all", T);
  expect(s.points.slice(0, 3)).toEqual([
    { v: 194, gap: false },
    { v: 202, gap: false },
    { v: 200, gap: false },
  ]);
  expect(s.points[59]).toEqual({ v: 200, gap: false });
  expect(s.max).toBeCloseTo(278.4, 10);
  expect(chart(mon(db, "m_42"), "24h", "all", T)).toEqual(s);
});

test("the value is the slowest of the selected regions, so one region reads lower", () => {
  const db = fresh();
  const all = chart(mon(db, "m_42"), "24h", "all", T);
  const fra = chart(mon(db, "m_42"), "24h", "fra", T);
  expect(fra.region).toBe("fra");
  expect(fra.points.slice(0, 3)).toEqual([
    { v: 183, gap: false },
    { v: 162, gap: false },
    { v: 164, gap: false },
  ]);
  expect(fra.max).toBeCloseTo(235.2, 10);
  expect(fra.points.every((p, i) => p.v <= (all.points[i]?.v ?? 0))).toBe(true);
});

test("a region the monitor does not probe from silently falls back to all", () => {
  const db = fresh();
  const m = mon(db, "m_49"); // Frankfurt only.
  expect(chart(m, "24h", "sgp", T).region).toBe("all");
  expect(chart(m, "24h", "fra", T).region).toBe("fra");
});

test("the y-axis ceiling is the tallest non-gap bucket plus 20 %", () => {
  const db = fresh();
  const s = chart(mon(db, "m_42"), "6h", "all", T);
  const peak = Math.max(...s.points.filter((p) => !p.gap).map((p) => p.v));
  expect(s.max).toBeCloseTo(peak * 1.2, 10);
  expect(s.points[0]).toEqual({ v: 193, gap: false });
  expect(s.max).toBeCloseTo(258, 10);
});

test("a slow outage multiplies the bucket by eleven", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - DAY, to: Infinity, cause: "slow", sev: "warning" });
  const s = chart(m, "24h", "all", T);
  expect(s.points[0]).toEqual({ v: 2137, gap: false });
  // A warning never becomes a gap and never becomes a band.
  expect(s.points.some((p) => p.gap)).toBe(false);
  expect(s.bands).toEqual([]);
});

test("a bucket is a gap when a critical outage covers at least half of it", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - DAY, to: T - DAY / 2, cause: "timeout", sev: "critical" });
  const s = chart(m, "24h", "all", T);
  expect(s.points.filter((p) => p.gap)).toHaveLength(30);
  expect(s.max).toBeCloseTo(274.8, 10);
});

test("buckets before the monitor existed are gaps", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.created = T - 6 * HOUR;
  const s = chart(m, "24h", "all", T);
  // The 24-hour range is 24-minute buckets; the monitor appears partway through bucket 44.
  expect(s.points.filter((p) => p.gap)).toHaveLength(44);
  expect(s.points[43]?.gap).toBe(true);
  expect(s.points[44]?.gap).toBe(false);
  expect(s.max).toBeCloseTo(255.6, 10);
});

test("max is null when every bucket is a gap", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.created = T + DAY;
  const s = chart(m, "24h", "all", T);
  expect(s.points.every((p) => p.gap)).toBe(true);
  expect(s.max).toBeNull();
});

test("a monitor with no regions produces no ceiling and no infinities", () => {
  const db = fresh();
  const s = chart(mon(db, "m_58"), "24h", "all", T);
  expect(s.max).toBeNull();
  expect(s.points.every((p) => Number.isFinite(p.v))).toBe(true);
});

test("bands are the non-warning outages, clamped to the range", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - 3 * DAY, to: T - 20 * HOUR, cause: "timeout", sev: "critical" });
  m.outages.push({ from: T - 2 * HOUR, to: Infinity, cause: "timeout", sev: "critical" });
  const s = chart(m, "24h", "all", T);
  expect(s.bands).toEqual([
    { from: T - DAY, to: T - 20 * HOUR },
    { from: T - 2 * HOUR, to: T },
  ]);
  expect(s.bands.every((b) => Number.isFinite(b.from) && Number.isFinite(b.to))).toBe(true);
});

test("an outage entirely outside the range produces no band", () => {
  const db = fresh();
  const m = mon(db, "m_42");
  m.outages.push({ from: T - 10 * DAY, to: T - 9 * DAY, cause: "timeout", sev: "critical" });
  expect(chart(m, "24h", "all", T).bands).toEqual([]);
  expect(chart(m, "30d", "all", T).bands).toEqual([{ from: T - 10 * DAY, to: T - 9 * DAY }]);
});
