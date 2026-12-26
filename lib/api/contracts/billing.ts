/**
 * Billing, from design v4 §19.
 *
 * The frontend never sees a card number. Checkout answers with the payment provider's page;
 * the plan changes when the provider says the money arrived. A failed card keeps the plan
 * while it is tried again. A downgrade pauses monitors over the new cap and deletes nothing.
 */

import type { BillingPeriod } from "@/lib/config";
import type { Result } from "./result";
import type { Ms, PlanId } from "./scalars";

export type { BillingPeriod };

export type SubscriptionState = "created" | "active" | "past_due" | "cancelling" | "ended";

export const SUB_WORD: Readonly<Record<SubscriptionState, string>> = {
  created: "Waiting to start",
  active: "Active",
  past_due: "Payment failing",
  cancelling: "Being cancelled",
  ended: "Ended",
};

export interface Subscription {
  readonly plan: PlanId;
  readonly state: SubscriptionState;
  readonly per: BillingPeriod;
  readonly since: Ms;
  /** `null` on Free: nothing to renew. */
  readonly renews: Ms | null;
  readonly tries: number;
  readonly retry: Ms | null;
}

export interface Invoice {
  readonly id: string;
  readonly at: Ms;
  readonly plan: PlanId;
  readonly per: BillingPeriod;
  /** Whole rupees, as the source stores them. */
  readonly amount: number;
  readonly state: "paid" | "failed";
}

export interface CheckoutInput {
  readonly plan: PlanId;
  readonly per: BillingPeriod;
}

export interface DowngradeResult {
  readonly subscription: Subscription;
  /** Monitor ids paused by the new cap, newest first. None are deleted. */
  readonly paused: readonly string[];
}

export interface BillingSnapshot {
  readonly subscription: Subscription;
  readonly invoices: readonly Invoice[];
  readonly monitorsUsed: number;
  readonly monitorsCap: number;
  readonly held: number;
  readonly paidUsed: number;
  readonly paidCap: number;
  readonly tokensUsed: number;
  readonly tokensCap: number;
}

export interface BillingRepository {
  /** GET /v1/billing */
  snapshot(): Promise<Result<BillingSnapshot>>;
  subscription(): Promise<Result<Subscription>>;
  invoices(): Promise<Result<readonly Invoice[]>>;
  /**
   * POST /v1/billing/checkout. Mock: the demo records a paid invoice and switches the plan.
   * Production: returns after the provider confirms; this seam never receives a card.
   */
  checkout(input: CheckoutInput): Promise<Result<Subscription>>;
  /** Downgrade: pause over-cap monitors, delete nothing. */
  downgrade(input: CheckoutInput): Promise<Result<DowngradeResult>>;
  /** Owner-only. Recovers a past_due subscription after a successful retry. */
  payNow(): Promise<Result<Subscription>>;
}

export type PayFailResult = "free" | "ended" | "past_due";
