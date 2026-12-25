import { test, expect } from "bun:test";
import { createApi } from "@/lib/api";
import type { AssistantAnswer, AssistantToken, Monitor } from "@/lib/api/contracts";
import type { ChatTurn } from "@/lib/store/ui-state";
import {
  asked,
  botTurn,
  planAt,
  runToast,
  userTurn,
  withRun,
  withTurns,
  withoutPlan,
} from "../answer";
import { SUGGESTIONS } from "../suggestions";

/**
 * 55 §B.1 — the six branches, driven through the seam with the spec's own example prompts, and
 * §B.5 — the transcript algebra `answer.ts` owns. The parser reads monitors, schedules and
 * incidents out of the demo store, so the branch assertions are written against what the seed
 * guarantees rather than against a frozen wall clock.
 */

const api = createApi();

const ask = async (q: string): Promise<AssistantAnswer> => {
  const result = await api.assistant.ask(q);
  if (!result.ok) throw new Error(`ask(${q}) refused: ${result.error.code}`);
  return result.data;
};

/** Every branch but "incidents" replies with exactly one text token. */
const line = (reply: readonly AssistantToken[]): string =>
  reply.map((t) => ("link" in t ? t.link.text : t.text)).join("");

const monitorNamed = async (name: string): Promise<Monitor> => {
  const list = await api.monitors.list();
  if (!list.ok) throw new Error("monitors.list refused");
  const found = list.data.items.find((m) => m.name === name);
  if (!found) throw new Error(`the seed no longer has a monitor called ${name}`);
  return found;
};

/* ── Branch 1 — create a monitor ─────────────────────────────────────────── */

test("branch 1 plans an HTTP monitor from the suggested prompt", async () => {
  const a = await ask(SUGGESTIONS[0] ?? "");
  expect(line(a.reply)).toBe("Here is what I would do.");
  expect(a.plan?.summary).toBe(
    "Create an HTTP monitor for https://orders.example.com, checked every 5 min.",
  );
  expect(a.plan?.calls).toEqual([
    { method: "POST", path: "/v1/monitors", why: "the monitor you asked for" },
  ]);
});

test("branch 1 adds the missing scheme and defaults to 60 s", async () => {
  const a = await ask("watch shop.example.org");
  expect(a.plan?.summary).toBe(
    "Create an HTTP monitor for https://shop.example.org, checked every 1 min.",
  );
});

test("branch 1 strips a trailing full stop from the target", async () => {
  const a = await ask("Monitor news.example.net.");
  expect(a.plan?.summary).toBe(
    "Create an HTTP monitor for https://news.example.net, checked every 1 min.",
  );
});

test("branch 1 reads seconds when the unit does not start with m", async () => {
  const a = await ask("check api.example.net every 30 s");
  expect(a.plan?.summary).toBe(
    "Create an HTTP monitor for https://api.example.net, checked every 30 s.",
  );
});

/* ── Branch 2 — pause / resume ───────────────────────────────────────────── */

test("branch 2 plans a PATCH with the optimistic-concurrency query", async () => {
  const staging = await monitorNamed("Staging site");
  const a = await ask("Pause Staging site");
  expect(line(a.reply)).toBe("Here is what I would do.");
  expect(a.plan?.summary).toBe("Pause Staging site.");
  expect(a.plan?.calls).toEqual([
    {
      method: "PATCH",
      path: `/v1/monitors/${staging.id}?if_match=${String(staging.version)}`,
      why: "paused: true",
    },
  ]);
});

test("branch 2 matches case-insensitively and drops one trailing . or !", async () => {
  const a = await ask("resume staging site!");
  expect(a.plan?.summary).toBe("Resume Staging site.");
  expect(a.plan?.calls[0]?.why).toBe("paused: false");
});

test("branch 2 says so when the name is not a monitor, and plans nothing", async () => {
  const a = await ask("pause the thing in the corner");
  expect(line(a.reply)).toBe(
    "I could not find a monitor with that name. Use the exact name from the Monitors page.",
  );
  expect(a.plan).toBeUndefined();
});

/* ── Branch 3 — on call ──────────────────────────────────────────────────── */

test("branch 3 answers who is on call, one sentence per schedule", async () => {
  const schedules = await api.oncall.schedules();
  if (!schedules.ok) throw new Error("oncall.schedules refused");
  const a = await ask(SUGGESTIONS[2] ?? "");
  expect(a.plan).toBeUndefined();
  const sentences = line(a.reply)
    .split(". ")
    .filter((s) => s !== "");
  expect(sentences).toHaveLength(schedules.data.length);
  for (const sc of schedules.data) {
    expect(line(a.reply)).toContain(sc.name);
  }
  expect(line(a.reply)).toMatch(/(is on call for .+ until |Nobody is on call for )/);
});

test("branch 3 also matches on-call and oncall", async () => {
  const hyphen = await ask("who is on-call");
  const joined = await ask("oncall?");
  expect(line(hyphen.reply)).toBe(line(joined.reply));
});

/* ── Branch 4 — incidents ────────────────────────────────────────────────── */

test("branch 4 reads the last 30 days when the question is not about now", async () => {
  const a = await ask(SUGGESTIONS[1] ?? "");
  expect(a.plan).toBeUndefined();
  const text = line(a.reply);
  if (text === "No incidents in the last 30 days.") return;
  expect(text.startsWith("In the last 30 days: ")).toBe(true);
  expect(text.endsWith(".")).toBe(true);
});

test("branch 4 links each incident, and only the id is a link", async () => {
  const a = await ask("what broke in the last 30 days?");
  const links = a.reply.filter((t): t is { link: { incident: string; text: string } } =>
    "link" in t,
  );
  for (const token of links) {
    expect(token.link.text).toBe(token.link.incident);
    expect(token.link.incident.startsWith("inc_")).toBe(true);
  }
  // Items are joined with "; ", so n links means n-1 separators.
  if (links.length > 1) expect(line(a.reply)).toContain("; ");
});

test("branch 4 switches to the open set on open / now / right", async () => {
  const open = await api.incidents.list({ state: "open" });
  if (!open.ok) throw new Error("incidents.list refused");
  const a = await ask("open incidents");
  const text = line(a.reply);
  if (open.data.items.length === 0) {
    expect(text).toBe("Nothing is open. All quiet.");
  } else {
    expect(text.startsWith("Open right now: ")).toBe(true);
    expect(text).toContain(", still open");
  }
});

/* ── Branch 5 — uptime ───────────────────────────────────────────────────── */

test("branch 5 reports 30-day uptime to three decimals across every monitor", async () => {
  const list = await api.monitors.list();
  if (!list.ok) throw new Error("monitors.list refused");
  const a = await ask("uptime");
  expect(a.plan).toBeUndefined();
  expect(line(a.reply)).toMatch(
    new RegExp(`^Uptime over 30 days: \\d+\\.\\d{3}% across ${String(list.data.total)} monitors\\.$`),
  );
});

/* ── Branch 6 — the fallback ─────────────────────────────────────────────── */

test("branch 6 lists the sentences it understands, curly quotes included", async () => {
  const a = await ask("hello, friend");
  expect(a.plan).toBeUndefined();
  expect(line(a.reply)).toBe(
    "I understand a few kinds of sentence: “watch shop.example.com every 5 minutes”, “pause Staging site”, “what broke in the last 30 days”, “open incidents”, “who is on call”, “uptime”.",
  );
});

/* ── Branch order ────────────────────────────────────────────────────────── */

test("the create branch wins over the words of every later branch", async () => {
  const a = await ask("watch status.example.com every 10 minutes, uptime matters, who is on call");
  expect(a.plan?.calls[0]?.method).toBe("POST");
});

test("the pause branch wins over incident, uptime and on-call wording", async () => {
  const a = await ask("pause staging site because of the outage");
  expect(line(a.reply)).toBe(
    "I could not find a monitor with that name. Use the exact name from the Monitors page.",
  );
});

/* ── Tokens and the confirm gate ─────────────────────────────────────────── */

test("every message costs a flat 350 tokens", async () => {
  const before = await ask("uptime");
  const after = await ask("uptime");
  expect(after.tokens - before.tokens).toBe(350);
});

test("nothing changes until Confirm, and a refused call reports refused", async () => {
  const before = await api.monitors.list();
  if (!before.ok) throw new Error("monitors.list refused");
  const shopHome = await monitorNamed("Shop home");

  // The target already exists, so the plan's one call refuses rather than mutating.
  const a = await ask(`watch ${shopHome.target} every 5 minutes`);
  const planId = a.plan?.id;
  expect(planId).toBeDefined();

  const untouched = await api.monitors.list();
  if (!untouched.ok) throw new Error("monitors.list refused");
  expect(untouched.data.total).toBe(before.data.total);

  const run = await api.assistant.confirm(planId ?? "");
  expect(run.ok).toBe(true);
  if (run.ok) expect(run.data.done).toEqual([false]);

  const after = await api.monitors.list();
  if (!after.ok) throw new Error("monitors.list refused");
  expect(after.data.total).toBe(before.data.total);
});

test("a plan can only be confirmed once", async () => {
  const shopHome = await monitorNamed("Shop home");
  const a = await ask(`watch ${shopHome.target} every 5 minutes`);
  const planId = a.plan?.id ?? "";
  await api.assistant.confirm(planId);
  const again = await api.assistant.confirm(planId);
  expect(again.ok).toBe(false);
});

/**
 * The view's two silent branches. `say()` returns on an empty question before it ever calls the
 * seam, and the switched-off team never reaches the composer at all (§B.4.1, §B.5), so neither
 * refusal has copy anywhere in the source — these pin that they are the *only* two.
 */
test("ask refuses an empty question and a switched-off assistant, and nothing else", async () => {
  const empty = await api.assistant.ask("   ");
  expect(empty.ok).toBe(false);

  const off = await api.team.setAssistant(false);
  expect(off.ok).toBe(true);
  const refused = await api.assistant.ask("uptime");
  expect(refused.ok).toBe(false);
  if (!refused.ok) expect(refused.error.code).toBe("forbidden");

  const on = await api.team.setAssistant(true);
  expect(on.ok).toBe(true);
  const allowed = await api.assistant.ask("uptime");
  expect(allowed.ok).toBe(true);
});

/* ── §B.5 — the transcript algebra ───────────────────────────────────────── */

const reply = (text: string): AssistantAnswer => ({ reply: [{ text }], tokens: 0 });

const planned = (text: string): AssistantAnswer => ({
  reply: [{ text }],
  plan: {
    id: "plan_1",
    summary: "Pause Staging site.",
    calls: [{ method: "PATCH", path: "/v1/monitors/m_1?if_match=2", why: "paused: true" }],
  },
  tokens: 0,
});

test("asked() trims, and an empty question stays empty", () => {
  expect(asked("  uptime  ")).toBe("uptime");
  expect(asked("   ")).toBe("");
  expect(asked("")).toBe("");
});

test("withTurns appends the person's turn first, then the reply", () => {
  const chat = withTurns([], "uptime", reply("all good"));
  expect(chat).toEqual([
    userTurn("uptime"),
    { role: "bot", reply: [{ text: "all good" }], plan: null },
  ]);
  expect(chat).toHaveLength(2);
});

test("botTurn normalises a plan-less answer to plan: null", () => {
  expect(botTurn(reply("all good")).plan).toBeNull();
  expect(botTurn(planned("Here is what I would do.")).plan?.id).toBe("plan_1");
});

test("planAt is the chat index, and only a bot turn has one", () => {
  const chat = withTurns([], "pause Staging site", planned("Here is what I would do."));
  expect(planAt(chat, 1)?.id).toBe("plan_1");
  expect(planAt(chat, 0)).toBeNull();
  expect(planAt(chat, 9)).toBeNull();
});

test("Dismiss drops the plan and keeps the reply paragraph", () => {
  const chat = withTurns([], "pause Staging site", planned("Here is what I would do."));
  const next = withoutPlan(chat, 1);
  const turn = next[1];
  expect(turn?.role).toBe("bot");
  expect(planAt(next, 1)).toBeNull();
  if (turn?.role === "bot") expect(turn.reply).toEqual([{ text: "Here is what I would do." }]);
  expect(next[0]).toBe(chat[0] as ChatTurn);
});

test("withRun records one boolean per call and leaves the plan in place", () => {
  const chat = withTurns([], "pause Staging site", planned("Here is what I would do."));
  const next = withRun(chat, 1, [true]);
  const turn = next[1];
  expect(turn?.role === "bot" ? turn.done : undefined).toEqual([true]);
  expect(planAt(next, 1)?.id).toBe("plan_1");
});

test("withoutPlan and withRun ignore a user turn or a missing index", () => {
  const chat = withTurns([], "uptime", reply("all good"));
  expect(withoutPlan(chat, 0)).toBe(chat);
  expect(withRun(chat, 7, [true])).toBe(chat);
});

test("the two run toasts, verbatim", () => {
  expect(runToast([true, true])).toEqual({ text: "Done.", tone: "ok" });
  expect(runToast([true, false])).toEqual({
    text: "The API refused a step. The plan's limits or a duplicate, most likely.",
    tone: "bad",
  });
  expect(runToast([])).toEqual({ text: "Done.", tone: "ok" });
});

test("the four suggested prompts, verbatim and in order", () => {
  expect(SUGGESTIONS).toEqual([
    "Watch https://orders.example.com every 5 minutes",
    "What broke in the last 30 days?",
    "Who is on call?",
    "Pause Staging site",
  ]);
});
