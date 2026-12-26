/**
 * 52 §6 — "Demo: break something".
 *
 * `breakMonitors` keeps the source's two-phase shape: the monitors go `suspect` at once, and the
 * other regions answer `CONFIRM_DELAY_MS` later. The timer lives here because the state change
 * does; the toasts and the `prefers-reduced-motion` collapse belong to the dialog, which cannot
 * reach through the seam to say so. See `deviations.md`.
 */

import { LIGHT } from "@/lib/constants/domain";
import type { DemoCandidates, DemoRepository } from "../../contracts/api";
import type { Group, Monitor } from "../../contracts/monitor";
import type { Result } from "../../contracts/result";
import { ok } from "../../contracts/result";
import { planOf, type Db, type MockContext } from "../db";
import { CONFIRM_DELAY_MS, confirmBreak, fixAll, startBreak } from "../engine/incidents";
import { seed } from "../seed";
import { failPayment } from "./billing";

export function createDemoRepository(ctx: MockContext): DemoRepository {
  const { db } = ctx;

  return {
    async breakMonitors(ids, cause, sev): Promise<Result<void>> {
      const started = startBreak(db, ids, cause, sev, ctx.clock.now(), ctx.clock.timeZone());
      ctx.touch();
      if (started.phase === "suspect" && typeof setTimeout === "function") {
        setTimeout(() => {
          confirmBreak(db, started.monitors, cause, sev, ctx.clock.now(), ctx.clock.timeZone());
          ctx.touch();
        }, CONFIRM_DELAY_MS);
      }
      return ok(undefined);
    },

    async fixAll(): Promise<Result<{ resolved: number }>> {
      const resolved = fixAll(db, ctx.clock.now()).length;
      ctx.touch();
      return ok({ resolved });
    },

    async candidates(): Promise<Result<DemoCandidates>> {
      const ups = db.monitors.filter(
        (m) => m.status === "up" && !m.paused && LIGHT.includes(m.type),
      );
      const one: Monitor | null = ups.find((m) => m.id === "m_44") ?? ups[0] ?? null;
      const group: Group | null =
        db.groups.find((x) => ups.filter((m) => m.group === x.id).length > 1) ?? null;
      const slow: Monitor | null =
        ups.find((m) => m.id === "m_42") ?? ups.find((m) => m.type === "http") ?? null;
      return ok({ one, group, slow });
    },

    async storm(): Promise<Result<number>> {
      const up = db.monitors.filter((m) => m.status === "up" && !m.paused && !m.byplan);
      up.forEach((m) => {
        startBreak(db, [m.id], m.type === "http" ? "http_503" : "timeout", "critical", ctx.clock.now(), ctx.clock.timeZone());
      });
      db.storm = { since: ctx.clock.now(), n: Math.max(0, up.length - 5), ended: null };
      db.incidents.forEach((i, idx) => {
        if (!i.resolved && idx >= 5) i.storm = true;
      });
      ctx.touch();
      return ok(up.length);
    },

    async exhaustPaid(): Promise<Result<void>> {
      db.team.paid_sent = Math.max(db.team.paid_sent, planPaid(db));
      ctx.touch();
      return ok(undefined);
    },

    async payFail() {
      return ok(failPayment(ctx));
    },

    async reset(): Promise<Result<void>> {
      const fresh = seed(ctx.clock);
      (Object.keys(fresh) as (keyof Db)[]).forEach((key) => {
        (db as Db)[key] = fresh[key] as never;
      });
      ctx.touch();
      return ok(undefined);
    },
  };
}

const planPaid = (db: MockContext["db"]): number => planOf(db).paid;
