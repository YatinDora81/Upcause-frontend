/**
 * 53 §5.2 — `readMonitor(v, old)`: "the same rules the API applies (400 invalid_field)".
 *
 * The seam runs these rules again in `monitors.create` / `monitors.update`, which is the
 * authority; this copy exists so the dialog can reject a bad address before it spends 1300 ms
 * pretending to probe it, and so the normalised `MonitorInput` the probe is run against is
 * built exactly once.
 */

import type { FormErrorMap, FormValues } from "@/features/console/kit";
import type { Monitor, MonitorInput, MonitorSpec, RegionId } from "@/lib/api/contracts";
import { LIGHT, REGIONS, TYPES, WEB, type MonitorType, type Plan } from "@/lib/constants/domain";
import { every } from "@/lib/format/number";
import { INVALID } from "./monitors.copy";

export interface ReadMonitorContext {
  /** `plan()` — the monitor ceiling, the fastest interval and the plan's own name. */
  readonly plan: Plan;
  /** `db.monitors` — the count against the ceiling and the same-address check. */
  readonly monitors: readonly Monitor[];
}

export interface ReadMonitorResult {
  readonly errors: FormErrorMap;
  /** Always built, even when `errors` is non-empty: the caller discards it in that case. */
  readonly input: MonitorInput;
}

/** 53 §5.2 — non-empty, ≤ 253 chars, none of whitespace `/` `\` `?` `#` `@`, and it has a dot. */
export const hostOK = (h: string): boolean =>
  !!h && h.length <= 253 && !/[\s/\\?#@]/.test(h) && h.includes(".");

const isType = (value: string): value is MonitorType => Object.hasOwn(TYPES, value);
const isRegion = (value: string): value is RegionId => Object.hasOwn(REGIONS, value);

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const many = (values: FormValues, name: string): readonly string[] => {
  const value = values[name];
  return typeof value === "string" ? (value ? [value] : []) : (value ?? []);
};

export function readMonitor(
  values: FormValues,
  old: Monitor | null,
  ctx: ReadMonitorContext,
): ReadMonitorResult {
  const errors: Record<string, string> = {};
  const raw = str(values, "type");
  const type: MonitorType = isType(raw) ? raw : "http";
  const t = str(values, "target").trim();
  const name = str(values, "name").trim();
  const web = WEB.includes(type) || type === "perf";
  const light = LIGHT.includes(type);
  let target = t;

  if (!name || name.length > 100) errors["name"] = INVALID.name;

  // Every target rule is create-only: PATCH force-restores the stored address (§5.6).
  if (!old) {
    if (web) {
      if (t && !/^https?:\/\//i.test(t)) target = "https://" + t;
      try {
        const u = new URL(target);
        if (!hostOK(u.hostname) || u.username) errors["target"] = INVALID.url;
      } catch {
        errors["target"] = INVALID.url;
      }
    } else if (type === "tcp") {
      const [host = "", port = ""] = t.split(":");
      const p = Number(port);
      if (!hostOK(host) || !(p >= 1 && p <= 65535)) errors["target"] = INVALID.hostPort;
    } else if (type !== "cron" && !hostOK(type === "ssl" ? (t.split(":")[0] ?? "") : t)) {
      errors["target"] = INVALID.host;
    }
    if (type === "cron") target = "";

    if (ctx.monitors.length >= ctx.plan.monitors) {
      errors["_"] = INVALID.planLimit(ctx.plan.name, ctx.plan.monitors);
    } else if (
      type !== "cron" &&
      ctx.monitors.some((m) => m.type === type && m.target === target)
    ) {
      errors["target"] = INVALID.duplicate;
    }
  }

  const interval =
    type === "cron"
      ? Number(str(values, "period"))
      : light
        ? Number(str(values, "interval"))
        : 86400;
  const regions: RegionId[] = light
    ? many(values, "regions").filter(isRegion)
    : type === "cron"
      ? []
      : ["fra"];

  if (light && interval < ctx.plan.min) {
    errors["interval"] = INVALID.interval(ctx.plan.name, every(ctx.plan.min));
  }
  if (light && regions.length < 2) errors["regions"] = INVALID.regions;
  if (type === "keyword" && !str(values, "keyword").trim()) errors["keyword"] = INVALID.keyword;

  // Only the NAMES survive the form; the values are sealed before they are stored.
  const headers = str(values, "headers")
    .split("\n")
    .map((line) => (line.split(":")[0] ?? "").trim())
    .filter(Boolean);
  if (headers.some((h) => /\s/.test(h) || /^host$/i.test(h))) errors["headers"] = INVALID.headers;

  const spec: MonitorSpec = { ...(old ? old.spec : {}) };

  if (WEB.includes(type)) {
    // `MonitorSpec.method` is declared `"GET" | "POST"`; 53 §5.1 field 10 offers six verbs and
    // the form must be able to store all of them. See deviations.md 2026-12-25 §51.
    spec.method = (str(values, "method") || "GET") as MonitorSpec["method"];
    spec.expect_status = str(values, "expect_status").trim();
    // An empty textarea on edit keeps the sealed names; on create it clears them.
    if (!old || headers.length) spec.headers = headers;
  }

  const slow = Number(str(values, "slow_ms"));
  if (light && slow) {
    spec.slow_ms = slow;
    spec.slow_for = 3;
  } else {
    delete spec.slow_ms;
  }

  if (type === "keyword") {
    spec.keyword = str(values, "keyword").trim();
    spec.keyword_mode = str(values, "keyword_mode") === "absent" ? "absent" : "present";
  }
  if (type === "ssl") {
    spec.ssl_warn_days = Number(str(values, "ssl_warn_days")) || 14;
    spec.expiry_days = spec.expiry_days || 90;
  }
  if (type === "dns") {
    spec.record = str(values, "record");
    spec.expect = str(values, "expect")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  if (type === "domain") spec.expiry_days = spec.expiry_days || 300;
  if (type === "perf") {
    spec.budget = spec.budget ?? { lcp_ms: 2500, cls_x1000: 100, tbt_ms: 300 };
    spec.perf = spec.perf ?? { lcp_ms: 1900, cls_x1000: 50, tbt_ms: 140, weight_kb: 1200 };
  }
  if (type === "cron") {
    spec.grace_s = Number(str(values, "grace"));
    spec.checkin_rev = spec.checkin_rev || 1;
  }

  const input: MonitorInput = {
    name,
    type,
    target,
    interval,
    regions,
    quorum: light ? 2 : 1,
    confirm: Number(str(values, "confirm")) || 1,
    spec,
    tags: str(values, "tags")
      .split(",")
      .map((x) => x.trim().replace(/^#/, ""))
      .filter(Boolean)
      .slice(0, 20),
    group: str(values, "group"),
    policy: str(values, "policy"),
  };

  return { errors, input };
}
