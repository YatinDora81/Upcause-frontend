/**
 * 55 §A — the Insights aggregates and the scheduled report they are the mailed form of.
 *
 * `ReportRepository` lives here because the report *is* the overview, posted (see the header of
 * `contracts/report.ts`), and §2's repository list has no `reports.ts`.
 */

import { LIGHT, REGIONS, type RegionId } from "@/lib/constants/domain";
import { DAY } from "@/lib/format/time";
import type { InsightsRepository, ReportRepository } from "../../contracts/api";
import type { Incident } from "../../contracts/incident";
import type { Monitor } from "../../contracts/monitor";
import type { Result } from "../../contracts/result";
import type {
  GroupHealth,
  InsightsOverview,
  RegionStat,
  Report,
  ReportInput,
  ReportPreview,
  WeekStat,
  WindowStats,
} from "../../contracts/report";
import { err, ok } from "../../contracts/result";
import { mstat, pushAudit, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { upPct } from "../engine/uptime";

const EMAIL = /^\S+@\S+\.\S+$/;
const WEEK = 7 * DAY;

/** An UPPER median: for an even-length list it takes the higher of the two middles. */
const med = (a: readonly (number | null)[]): number | null => {
  const s = a.filter((x): x is number => x != null).sort((x, y) => x - y);
  return s.length ? (s[Math.floor(s.length / 2)] ?? null) : null;
};

export function createInsightsRepository(ctx: MockContext): InsightsRepository {
  const { db } = ctx;

  /** Critical, not quiet, `started` in the half-open `[from, to)`. */
  const crit = (from: number, to: number): Incident[] =>
    db.incidents.filter(
      (i) => i.severity === "critical" && !i.quiet && i.started >= from && i.started < to,
    );

  return {
    async overview(q): Promise<Result<InsightsOverview>> {
      const t = ctx.clock.now();
      const ms = db.monitors;
      const length = q.to - q.from;

      const per = (from: number, to: number): WindowStats => {
        const inc = crit(from, to);
        return {
          uptime: upPct(ms, from, to),
          incidents: inc.length,
          // A still-open incident counts up to now.
          downtime: inc.reduce((s, i) => s + ((i.resolved ?? t) - i.started), 0),
          checks: ms.reduce(
            (s, m) =>
              s + Math.max(0, Math.floor((to - Math.max(from, m.created)) / (m.interval * 1000))),
            0,
          ),
        };
      };

      const windowIncidents = crit(q.from, q.to);
      const buckets: [string, Monitor[]][] = [
        ...db.groups.map((g): [string, Monitor[]] => [g.name, ms.filter((m) => m.group === g.id)]),
        ["No group", ms.filter((m) => !m.group)],
      ];
      const groups: GroupHealth[] = buckets
        .filter(([, list]) => list.length)
        .map(([name, list]) => ({
          name,
          monitors: list.length,
          uptime: upPct(list, q.from, q.to),
          incidents: windowIncidents.filter((i) => list.some((m) => m.id === i.monitor)).length,
          // `suspect` collapses into `degraded`; there is no third tag.
          now: list.some((m) => mstat(m) === "down")
            ? "down"
            : list.some((m) => mstat(m) === "degraded" || mstat(m) === "suspect")
              ? "degraded"
              : "up",
        }));

      return ok({
        current: per(q.from, q.to),
        previous: per(q.from - length, q.from),
        groups,
        monitors: ms.length,
      });
    },

    async trends(): Promise<Result<readonly WeekStat[]>> {
      const t = ctx.clock.now();
      const weeks: WeekStat[] = Array.from({ length: 12 }, (_, k) => {
        const to = t - (11 - k) * WEEK;
        const from = to - WEEK;
        const inc = crit(from, to);
        return {
          from,
          incidents: inc.length,
          detect: med(inc.map((i) => i.detected - i.started)),
          acknowledge: med(inc.map((i) => (i.acked ? i.acked - i.detected : null))),
          recover: med(inc.map((i) => (i.resolved ? i.resolved - i.started : null))),
        };
      });
      return ok(weeks);
    },

    async regions(): Promise<Result<readonly RegionStat[]>> {
      const keys = Object.keys(REGIONS) as RegionId[];
      return ok(
        keys.map((r) => {
          const ms = db.monitors.filter(
            (m) =>
              !m.paused &&
              m.status !== "pending" &&
              m.regions.includes(r) &&
              LIGHT.includes(m.type),
          );
          const bad = ms.filter((m) => m.status === "down").length;
          return {
            region: r,
            monitors: ms.length,
            passing: ms.length ? 100 * (1 - bad / ms.length) : null,
            // Derived, not measured: the mean baseline × 1.12.
            p95: ms.length
              ? Math.round((ms.reduce((s, m) => s + (m.base[r] || 180), 0) / ms.length) * 1.12)
              : 0,
          };
        }),
      );
    },
  };
}

export function createReportRepository(ctx: MockContext): ReportRepository {
  const { db } = ctx;

  return {
    async list(): Promise<Result<readonly Report[]>> {
      return ok(db.reports);
    },

    async create(i: ReportInput): Promise<Result<Report>> {
      const to = i.recipients.map((x) => x.trim()).filter(Boolean);
      if (!to.length || to.length > 20 || to.some((x) => !EMAIL.test(x))) {
        return err("validation", 400, "", { to: "1 to 20 email addresses." });
      }
      const made: Report = {
        id: nid(db, "rep"),
        cadence: i.cadence,
        tz: i.tz,
        send_at: i.send_at,
        recipients: to,
        last: 0,
      };
      db.reports.push(made);
      pushAudit(db, ctx.clock.now(), ctx.via, "report.create", i.cadence);
      ctx.touch();
      return ok(made);
    },

    async remove(id): Promise<Result<void>> {
      db.reports = db.reports.filter((r) => r.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "report.delete", id);
      ctx.touch();
      return ok(undefined);
    },

    /**
     * 55 §A.5.7 — the filter here deliberately differs from Insights: strict `started > t - days`,
     * no upper bound, and `quiet` incidents are NOT excluded. Preserve the inconsistency.
     */
    async preview(id): Promise<Result<ReportPreview>> {
      const r = db.reports.find((x) => x.id === id);
      if (!r) return err("not_found", 404, "No report with that id.");
      const t = ctx.clock.now();
      const days = r.cadence === "weekly" ? 7 : 30;
      const inc = db.incidents.filter(
        (i) => i.severity === "critical" && i.started > t - days * DAY,
      );
      return ok({
        cadence: r.cadence,
        days,
        uptime: upPct(db.monitors, t - days * DAY, t),
        downtime: inc.reduce((s, i) => s + ((i.resolved ?? t) - i.started), 0),
        incidents: inc.map((i) => ({
          id: i.id,
          name: i.name,
          started: i.started,
          lasted: i.resolved ? i.resolved - i.started : null,
        })),
      });
    },
  };
}
