import { test, expect } from "bun:test";
import { frozenClock } from "@/lib/clock";
import { DAY, HOUR } from "@/lib/format/time";
import type { MaintenanceWindow } from "@/lib/api/contracts/maintenance";
import type { Monitor } from "@/lib/api/contracts/monitor";
import type { Db } from "@/lib/api/mock/db";
import { covers, scopeText, winNow } from "@/lib/api/mock/engine/windows";
import { seed } from "@/lib/api/mock/seed";

const UTC = "UTC";
const T = Date.UTC(2026, 0, 15, 12, 0, 0);
const fresh = (): Db => seed(frozenClock(T, UTC));

const win = (over: Partial<MaintenanceWindow> = {}): MaintenanceWindow => ({
  id: "mw_1",
  scope: "all",
  sid: "",
  from: T - HOUR,
  to: T + HOUR,
  repeat: "none",
  tz: UTC,
  note: "",
  ...over,
});

/* ── winNow ─────────────────────────────────────────────────────────────── */

test("a one-off window reports active, upcoming or ended and is never advanced", () => {
  expect(winNow(win(), T).state).toBe("active");
  expect(winNow(win({ from: T + HOUR, to: T + 2 * HOUR }), T).state).toBe("upcoming");
  const past = winNow(win({ from: T - 2 * HOUR, to: T - HOUR }), T);
  expect(past.state).toBe("ended");
  expect(past.from).toBe(T - 2 * HOUR);
  expect(past.to).toBe(T - HOUR);
});

test('both the empty string and "none" mean one-off', () => {
  const old = { from: Date.UTC(2026, 0, 1, 2), to: Date.UTC(2026, 0, 1, 3) };
  expect(winNow(win({ ...old, repeat: "" }), T).state).toBe("ended");
  expect(winNow(win({ ...old, repeat: "none" }), T).state).toBe("ended");
  expect(winNow(win({ ...old, repeat: "" }), T).from).toBe(old.from);
});

test("a weekly window advances both edges to the next occurrence", () => {
  const w = winNow(
    win({ from: Date.UTC(2026, 0, 3, 2), to: Date.UTC(2026, 0, 3, 3), repeat: "weekly" }),
    T,
  );
  expect(w.from).toBe(Date.UTC(2026, 0, 17, 2));
  expect(w.to).toBe(Date.UTC(2026, 0, 17, 3));
  expect(w.state).toBe("upcoming");
  expect(w.to - w.from).toBe(HOUR);
});

test("a daily window that straddles now reports active", () => {
  const w = winNow(
    win({ from: Date.UTC(2026, 0, 14, 11), to: Date.UTC(2026, 0, 14, 13), repeat: "daily" }),
    T,
  );
  expect(w.from).toBe(Date.UTC(2026, 0, 15, 11));
  expect(w.to).toBe(Date.UTC(2026, 0, 15, 13));
  expect(w.state).toBe("active");
});

test("monthly is a flat 30 days, deliberately, not a calendar month", () => {
  const w = winNow(
    win({ from: Date.UTC(2026, 0, 1, 2), to: Date.UTC(2026, 0, 1, 3), repeat: "monthly" }),
    T,
  );
  expect(w.from).toBe(Date.UTC(2026, 0, 1, 2) + 30 * DAY);
  expect(w.from).toBe(Date.UTC(2026, 0, 31, 2));
  expect(w.state).toBe("upcoming");
});

test("winNow keeps every other field of the window", () => {
  const w = win({ sid: "g_1", scope: "group", note: "Weekly deploy window", repeat: "weekly" });
  const got = winNow(w, T);
  expect(got.id).toBe("mw_1");
  expect(got.scope).toBe("group");
  expect(got.sid).toBe("g_1");
  expect(got.note).toBe("Weekly deploy window");
  expect(got.repeat).toBe("weekly");
  expect(got.tz).toBe(UTC);
});

test("the seeded window is the next Saturday at 02:00, an hour long", () => {
  const db = fresh();
  const w = db.windows[0];
  if (!w) throw new Error("missing mw_1");
  const got = winNow(w, T);
  expect(got.from).toBe(Date.UTC(2026, 0, 17, 2));
  expect(got.to).toBe(Date.UTC(2026, 0, 17, 3));
  expect(got.state).toBe("upcoming");
});

/* ── covers ─────────────────────────────────────────────────────────────── */

const m = (over: Partial<Pick<Monitor, "id" | "group" | "tags">> = {}) => ({
  id: "m_42",
  group: "g_1",
  tags: ["prod"],
  ...over,
});

test("covers matches by scope", () => {
  expect(covers({ scope: "all", sid: "" }, m())).toBe(true);
  expect(covers({ scope: "monitor", sid: "m_42" }, m())).toBe(true);
  expect(covers({ scope: "monitor", sid: "m_43" }, m())).toBe(false);
  expect(covers({ scope: "group", sid: "g_1" }, m())).toBe(true);
  expect(covers({ scope: "group", sid: "g_2" }, m())).toBe(false);
  expect(covers({ scope: "tag", sid: "prod" }, m())).toBe(true);
  expect(covers({ scope: "tag", sid: "api" }, m())).toBe(false);
});

test("an ungrouped monitor is only matched by the empty group id, which no form can produce", () => {
  // `w.sid === m.group` compares "" with "", so the source answers true. The maintenance form
  // rejects an empty `sid` for any scope but `all`, so the state is unreachable in practice.
  expect(covers({ scope: "group", sid: "" }, m({ group: "" }))).toBe(true);
  expect(covers({ scope: "group", sid: "g_1" }, m({ group: "" }))).toBe(false);
});

/* ── scopeText ──────────────────────────────────────────────────────────── */

test("scopeText names what the window covers, with the deleted fallbacks", () => {
  const db = fresh();
  expect(scopeText(db, { scope: "all", sid: "" })).toBe("All monitors");
  expect(scopeText(db, { scope: "group", sid: "g_1" })).toBe("Group: Shop");
  expect(scopeText(db, { scope: "group", sid: "g_nope" })).toBe("Group: deleted");
  expect(scopeText(db, { scope: "tag", sid: "prod" })).toBe("#prod");
  expect(scopeText(db, { scope: "monitor", sid: "m_42" })).toBe("Shop home");
  expect(scopeText(db, { scope: "monitor", sid: "m_nope" })).toBe("A deleted monitor");
});
