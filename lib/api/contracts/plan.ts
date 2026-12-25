/**
 * 51 §4.14, 55 §C.7 — the plan a team is on and what it has used this month.
 *
 * The limits themselves are a frozen word list in `lib/constants/domain.ts` (`PLANS`,
 * `PLAN_ROWS`); only the *usage* is server state.
 */

import type { PlanId } from "./scalars";

export type { Plan } from "@/lib/constants/domain";

/** The assistant meter's ceiling is hard-coded in the design, not derived from the plan. */
export const ASSISTANT_TOKEN_BUDGET = 1_000_000;

export interface PlanUsage {
  monitors: number;
  /** `db.team.paid_sent` — SMS, WhatsApp and calls this month. */
  paid_sent: number;
  tokens: number;
}

export interface PlanSnapshot {
  plan: PlanId;
  usage: PlanUsage;
}
