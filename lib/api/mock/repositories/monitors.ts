/**
 * 53 §3–§6 — monitors, their synthetic checks and their derived series.
 *
 * The validation here is the one 53 §5.2 calls "the same rules the API applies (400
 * invalid_field)": the form runs it for instant feedback, and this layer runs it again because
 * the form is not the authority.
 */

import { LIGHT, WEB, type MonitorType, type RegionId } from "@/lib/constants/domain";
import { every } from "@/lib/format/number";
import type { Beat, Check, ChartSeries, DayBar, ProbeOutcome } from "../../contracts/check";
import type { MonitorRepository } from "../../contracts/api";
import type { Monitor, MonitorInput, MonitorPatch } from "../../contracts/monitor";
import type { CauseCode } from "../../contracts/scalars";
import type { Page, Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import { monOf, mstat, planOf, pushAudit, type MockContext } from "../db";
import { beats, checksOf } from "../engine/checks";
import { chart } from "../engine/chart";
import { nextMonitorId } from "../engine/ids";
import { dayBars, uptime } from "../engine/uptime";
import { sitesOf } from "../sites";
import { applyLimit } from "../engine/limits";

/** 53 §5.2 — non-empty, ≤ 253 chars, no whitespace / `/` `\` `?` `#` `@`, and it has a dot. */
export const hostOK = (h: string): boolean =>
  !!h && h.length <= 253 && !/[\s/\\?#@]/.test(h) && h.includes(".");

const RESUME_MS = 2500;

const page = <T>(items: readonly T[], cursor: string | undefined, limit: number): Page<T> => {
  const from = Number(cursor ?? "0") || 0;
  const slice = items.slice(from, from + limit);
  return {
    items: slice,
    cursor: from + limit < items.length ? String(from + limit) : null,
    total: items.length,
  };
};

const normaliseTarget = (type: MonitorType, target: string): string => {
  if (type === "cron") return "";
  const t = target.trim();
  return (WEB.includes(type) || type === "perf") && !/^https?:\/\//i.test(t) ? "https://" + t : t;
};

/** The synthetic probe 53 §5.3 runs from the address alone. Deterministic, so `create` agrees. */
const probeOf = (ctx: MockContext, input: MonitorInput): ProbeOutcome => {
  const t = ctx.clock.now();
  const target = normaliseTarget(input.type, input.target);
  if (input.type === "cron") return { ok: true, region: "", cause: "", check: null };
  const region: RegionId | "" = input.regions[0] ?? "";
  const bad = /down|fail|\.invalid/i.test(target);
  const cause: CauseCode = /\.invalid/i.test(target)
    ? "nxdomain"
    : WEB.includes(input.type)
      ? "http_503"
      : "timeout";
  if (bad) return { ok: false, region, cause, check: null };
  return {
    ok: true,
    region,
    cause: "",
    check: {
      at: t,
      region: region || "fra",
      ok: true,
      error: "",
      code: WEB.includes(input.type) ? 200 : 0,
      total: 184,
      dns: 12,
      tcp: 31,
      tls: 48,
      ttfb: 93,
      kind: "test",
    },
  };
};

type Fields = Record<string, string>;

/** 53 §5.2, in the order the source evaluates. `create` is the only caller that checks `target`. */
export function validateMonitor(
  ctx: MockContext,
  input: MonitorInput,
  old: Monitor | null,
): Fields {
  const { db } = ctx;
  const e: Fields = {};
  const plan = planOf(db);
  const light = LIGHT.includes(input.type);
  const name = input.name.trim();
  const target = normaliseTarget(input.type, input.target);

  if (!name || name.length > 100) e["name"] = "1 to 100 characters.";

  if (!old) {
    if (WEB.includes(input.type) || input.type === "perf") {
      try {
        const u = new URL(target);
        if (!hostOK(u.hostname) || u.username) {
          e["target"] = "An http or https URL, without a password in it.";
        }
      } catch {
        e["target"] = "An http or https URL, without a password in it.";
      }
    } else if (input.type === "tcp") {
      const [host = "", port = ""] = target.split(":");
      const p = Number(port);
      if (!hostOK(host) || !(p >= 1 && p <= 65535)) {
        e["target"] = "host:port, like db.example.com:5432.";
      }
    } else if (input.type !== "cron") {
      const host = input.type === "ssl" ? (target.split(":")[0] ?? "") : target;
      if (!hostOK(host)) e["target"] = "A hostname, like shop.example.com.";
    }

    if (db.monitors.length >= plan.monitors) {
      e["_"] = "The " + plan.name + " plan allows " + plan.monitors + " monitors.";
    } else if (db.monitors.some((m) => m.type === input.type && m.target === target)) {
      e["target"] = "This team already watches that address with this type.";
    }
  }

  if (light && input.interval < plan.min) {
    e["interval"] =
      "The " + plan.name + " plan allows every " + every(plan.min) + " at the fastest.";
  }
  if (light && input.regions.length < 2) {
    e["regions"] = "At least two. One region alone cannot open an incident.";
  }
  if (input.type === "keyword" && !(input.spec.keyword ?? "").trim()) {
    e["keyword"] = "The text to look for.";
  }
  if ((input.spec.headers ?? []).some((h) => /\s/.test(h) || h.toLowerCase() === "host")) {
    e["headers"] = "One per line, as Name: value. Host cannot be set.";
  }
  return e;
}

/** 53 §5.4 — the row, its audit entry and its first check, together. New monitors are prepended. */
function addMonitor(
  ctx: MockContext,
  input: MonitorInput,
  firstRegion: RegionId | "",
  failed: boolean,
): Monitor {
  const { db } = ctx;
  const t = ctx.clock.now();
  const id = nextMonitorId(db);
  const m: Monitor = {
    id,
    timeout: 10,
    paused: false,
    managed: "console",
    key: "",
    base: { sgp: 184, fra: 171, iad: 203 },
    created: t - 1000,
    version: 1,
    since: t,
    ...input,
    target: normaliseTarget(input.type, input.target),
    status: firstRegion ? "up" : "pending",
    outages: failed ? [{ from: t - 1000, to: Infinity, cause: "http_503", sev: "critical" }] : [],
    first: firstRegion
      ? {
          at: t,
          region: firstRegion,
          ok: true,
          error: "",
          code: WEB.includes(input.type) ? 200 : 0,
          total: 184,
          dns: 12,
          tcp: 31,
          tls: 48,
          ttfb: 93,
          kind: "test",
        }
      : null,
  };
  db.monitors.unshift(m);
  pushAudit(db, t, ctx.via, "monitor.create", id);
  return m;
}

/** 53 §5.7 — `PATCH /v1/monitors/{id} {paused}`. It starts again from pending. */
export function setPaused(ctx: MockContext, m: Monitor, paused: boolean): Monitor {
  const { db } = ctx;
  const t = ctx.clock.now();
  m.paused = paused;
  m.status = "pending";
  m.since = t;
  m.version++;
  db.incidents
    .filter((i) => i.monitor === m.id && !i.resolved)
    .forEach((i) => {
      i.resolved = t;
      // Resolved by a pause, so it is left out of the insights counts.
      i.quiet = true;
    });
  m.outages.forEach((o) => {
    if (o.live && o.to === Infinity) o.to = t;
  });
  pushAudit(db, t, ctx.via, "monitor.update", m.id);
  if (!paused && typeof setTimeout === "function") {
    setTimeout(() => {
      if (m.paused || m.status !== "pending") return;
      if (m.outages.some((o) => o.to === Infinity)) return;
      m.status = "up";
      m.since = ctx.clock.now();
      ctx.touch();
    }, RESUME_MS);
  }
  return m;
}

export function createMonitorRepository(ctx: MockContext): MonitorRepository {
  const { db } = ctx;
  const find = (id: string): Monitor | undefined => monOf(db, id);

  return {
    async list(q = {}): Promise<Result<Page<Monitor>>> {
      const text = (q.q ?? "").trim().toLowerCase();
      const items = db.monitors.filter(
        (m) =>
          (!q.status || q.status === "all" || mstat(m) === q.status) &&
          (!q.type || q.type === "all" || m.type === q.type) &&
          (!q.group || q.group === "all" || m.group === q.group) &&
          (!text ||
            (m.name + " " + m.target + " " + m.tags.join(" ")).toLowerCase().includes(text)),
      );
      return ok(page(items, q.cursor, q.limit ?? items.length));
    },

    async get(id): Promise<Result<Monitor>> {
      const m = find(id);
      return m ? ok(m) : err("not_found", 404, "No monitor with that id.");
    },

    async create(input): Promise<Result<Monitor>> {
      const e = validateMonitor(ctx, input, null);
      if (Object.keys(e).length) return err("validation", 400, e["_"] ?? "", e);
      const probe = probeOf(ctx, input);
      const firstRegion: RegionId | "" = probe.ok ? probe.region : "";
      const m = addMonitor(ctx, input, firstRegion, !probe.ok);
      ctx.touch();
      return ok(m);
    },

    async update(id, input: MonitorPatch): Promise<Result<Monitor>> {
      const old = find(id);
      if (!old) return err("not_found", 404, "No monitor with that id.");
      if (input.version !== undefined && input.version !== old.version) {
        return err("conflict", 409, "This monitor changed somewhere else. Reload and try again.");
      }
      if (input.paused !== undefined && Object.keys(input).length <= 2) {
        const m = setPaused(ctx, old, input.paused);
        ctx.touch();
        return ok(m);
      }
      const merged: MonitorInput = {
        name: input.name ?? old.name,
        type: input.type ?? old.type,
        // `target` is immutable on edit: the stored value is force-restored.
        target: old.target,
        interval: input.interval ?? old.interval,
        regions: input.regions ?? old.regions,
        quorum: input.quorum ?? old.quorum,
        confirm: input.confirm ?? old.confirm,
        spec: { ...old.spec, ...input.spec },
        tags: input.tags ?? old.tags,
        group: input.group ?? old.group,
        policy: input.policy ?? old.policy,
      };
      const e = validateMonitor(ctx, merged, old);
      if (Object.keys(e).length) return err("validation", 400, e["_"] ?? "", e);
      Object.assign(old, merged, { target: old.target, version: old.version + 1 });
      if (input.paused !== undefined && input.paused !== old.paused)
        setPaused(ctx, old, input.paused);
      pushAudit(db, ctx.clock.now(), ctx.via, "monitor.update", old.id);
      ctx.touch();
      return ok(old);
    },

    async remove(id): Promise<Result<void>> {
      const m = find(id);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      const t = ctx.clock.now();
      db.incidents
        .filter((i) => i.monitor === id && !i.resolved)
        .forEach((i) => {
          i.resolved = t;
          i.quiet = true;
        });
      db.monitors = db.monitors.filter((x) => x.id !== id);
      applyLimit(db);
      pushAudit(db, t, ctx.via, "monitor.delete", id);
      ctx.touch();
      return ok(undefined);
    },

    async pause(id, paused): Promise<Result<Monitor>> {
      const m = find(id);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      setPaused(ctx, m, paused);
      ctx.touch();
      return ok(m);
    },

    async probe(input): Promise<Result<ProbeOutcome>> {
      return ok(probeOf(ctx, input));
    },

    async checks(q): Promise<Result<readonly Check[]>> {
      const m = find(q.monitor);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      const all = checksOf(m, q.count, ctx.clock.now());
      return ok(!q.region || q.region === "all" ? all : all.filter((c) => c.region === q.region));
    },

    async beats(id, count): Promise<Result<readonly Beat[]>> {
      const m = find(id);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      return ok(beats(m, count, ctx.clock.now(), ctx.clock.timeZone()));
    },

    async chart(q): Promise<Result<ChartSeries>> {
      const m = find(q.monitor);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      return ok(chart(m, q.range, q.region, ctx.clock.now()));
    },

    async uptime(q): Promise<Result<number | null>> {
      const m = find(q.monitor);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      return ok(uptime(m, q.days, ctx.clock.now()));
    },

    async dayBars(ids): Promise<Result<readonly DayBar[]>> {
      const ms = ids.map((id) => monOf(db, id)).filter((m): m is Monitor => !!m);
      return ok(dayBars(ms, ctx.clock.now(), ctx.clock.timeZone()));
    },

    async sites() {
      return ok(sitesOf(db, ctx.clock.now()));
    },

    async rotateCheckin(id): Promise<Result<Monitor>> {
      const m = find(id);
      if (!m) return err("not_found", 404, "No monitor with that id.");
      if (m.type !== "cron") {
        return err("validation", 400, "Only a heartbeat monitor has a check-in address.");
      }
      m.spec.checkin_rev = (m.spec.checkin_rev ?? 1) + 1;
      pushAudit(db, ctx.clock.now(), ctx.via, "monitor.rotate_checkin", m.id);
      ctx.touch();
      return ok(m);
    },
  };
}
