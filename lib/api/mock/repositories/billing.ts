/**
 * Billing mock, design v4 §19.
 *
 * Checkout never sees a card: the demo records the change and a paid invoice. A failed
 * payment keeps the plan while it is tried again. After the last try the team moves to Free,
 * which pauses what is over the limit and deletes nothing.
 */

import { priceOf, type BillingPeriod } from "@/lib/config";
import { PLANS, RETRY_DAYS, type PlanId } from "@/lib/constants/domain";
import { DAY } from "@/lib/format/time";
import type { BillingRepository } from "../../contracts/api";
import type {
  BillingSnapshot,
  DowngradeResult,
  Invoice,
  PayFailResult,
  Subscription,
} from "../../contracts/billing";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import { can, planOf, pushAudit, type MockContext } from "../db";
import { applyLimit, heldCount, runningCount } from "../engine/limits";

const cloneSub = (s: Subscription): Subscription => ({ ...s });

const snapshotOf = (ctx: MockContext): BillingSnapshot => {
  const { db } = ctx;
  const p = planOf(db);
  return {
    subscription: cloneSub(db.sub),
    invoices: db.invoices.map((v) => ({ ...v })),
    monitorsUsed: runningCount(db),
    monitorsCap: p.monitors,
    held: heldCount(db),
    paidUsed: db.team.paid_sent,
    paidCap: p.paid,
    tokensUsed: db.team.tokens,
    tokensCap: p.tokens,
  };
};

const ownerOnly = (ctx: MockContext): Result<never> | null =>
  can(ctx.db, "owner") ? null : err("forbidden", 403, "Only the owner can change the plan.");

const knownPlan = (id: PlanId): boolean => Object.prototype.hasOwnProperty.call(PLANS, id);

export function applyPlan(
  ctx: MockContext,
  pid: PlanId,
  per: BillingPeriod,
  why?: string,
): Subscription {
  const { db } = ctx;
  const old = PLANS[db.team.plan].name;
  const now = ctx.clock.now();
  db.team.plan = pid;
  db.sub = {
    plan: pid,
    per: per || db.sub.per,
    state: pid === "free" ? "ended" : "active",
    since: now,
    tries: 0,
    retry: null,
    renews: pid === "free" ? null : now + (per === "year" ? 365 : 30) * DAY,
  };
  const cost = priceOf(pid, db.sub.per);
  if (cost) {
    const invoice: Invoice = {
      id: "inv_" + (1040 + db.invoices.length),
      at: now,
      plan: pid,
      per: db.sub.per,
      amount: cost,
      state: "paid",
    };
    db.invoices.unshift(invoice);
  }
  applyLimit(db);
  db.monitors.forEach((m) => {
    if (!m.byplan) return;
    db.incidents.forEach((i) => {
      if (i.monitor === m.id && !i.resolved) {
        i.resolved = now;
        i.quiet = true;
      }
    });
  });
  pushAudit(db, now, ctx.via, "plan.change", why || `${old} → ${PLANS[pid].name}`);
  ctx.touch();
  return cloneSub(db.sub);
}

export function failPayment(ctx: MockContext): PayFailResult {
  const { db } = ctx;
  if (db.team.plan === "free") return "free";
  if (db.sub.tries >= RETRY_DAYS.length) {
    applyPlan(ctx, "free", db.sub.per, "The plan moved to Free after failed payments");
    return "ended";
  }
  const tries = db.sub.tries + 1;
  db.sub = {
    ...db.sub,
    tries,
    state: "past_due",
    retry: ctx.clock.now() + RETRY_DAYS[tries - 1]! * DAY,
  };
  ctx.touch();
  return "past_due";
}

export function createBillingRepository(ctx: MockContext): BillingRepository {
  const { db } = ctx;

  return {
    async snapshot() {
      return ok(snapshotOf(ctx));
    },
    async subscription() {
      return ok(cloneSub(db.sub));
    },
    async invoices() {
      return ok(db.invoices.map((v) => ({ ...v })));
    },
    async checkout(input) {
      const denied = ownerOnly(ctx);
      if (denied) return denied;
      if (!knownPlan(input.plan)) return err("validation", 400, "Unknown plan.");
      if (PLANS[input.plan].rank <= PLANS[db.team.plan].rank && input.plan !== db.team.plan) {
        return err("validation", 400, "A move down is a downgrade, not a checkout.");
      }
      const cost = priceOf(input.plan, input.per);
      if (input.plan !== "free" && cost == null) {
        return err("validation", 400, "That plan is not for sale yet.");
      }
      return ok(applyPlan(ctx, input.plan, input.per));
    },
    async downgrade(input): Promise<Result<DowngradeResult>> {
      const denied = ownerOnly(ctx);
      if (denied) return denied;
      if (!knownPlan(input.plan)) return err("validation", 400, "Unknown plan.");
      if (PLANS[input.plan].rank >= PLANS[db.team.plan].rank) {
        return err("validation", 400, "A move up is a checkout, not a downgrade.");
      }
      applyPlan(ctx, input.plan, input.per);
      return ok({
        subscription: cloneSub(db.sub),
        paused: db.monitors.filter((m) => m.byplan).map((m) => m.id),
      });
    },
    async payNow() {
      const denied = ownerOnly(ctx);
      if (denied) return denied;
      if (db.sub.state !== "past_due") {
        return err("conflict", 409, "There is no failed payment to retry.");
      }
      const now = ctx.clock.now();
      db.sub = {
        ...db.sub,
        state: "active",
        tries: 0,
        retry: null,
        renews: now + (db.sub.per === "year" ? 365 : 30) * DAY,
      };
      pushAudit(db, now, ctx.via, "billing.pay", db.sub.plan);
      ctx.touch();
      return ok(cloneSub(db.sub));
    },
  };
}
