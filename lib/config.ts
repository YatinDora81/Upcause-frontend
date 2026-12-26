import { ROUTES } from "@/lib/constants/routes";
import type { PlanId } from "@/lib/constants/domain";
import { env } from "@/lib/env";
import { inr } from "@/lib/format/number";

/**
 * 51 §0 — "Settings you may want to change", plus the two auth-dialog knobs from 40 §…
 * The source shipped flat-file targets (`index.html`, `index-3.html`); here they are routes.
 */

/** Where "Sign out" goes. A hard navigation: the two surfaces are separate root layouts (§1.2). */
export const HOME_URL: string = ROUTES.home;

/** Where the auth dialog sends people once they are in. `""` makes the `done` pane reachable. */
export const AFTER_AUTH: string = env.NEXT_PUBLIC_AFTER_AUTH ?? ROUTES.monitors;

/** `""` → the `[data-go]` links scroll to `#url-top` and the forms print the not-connected message. */
export const SIGNUP_URL: string = env.NEXT_PUBLIC_SIGNUP_URL;

/** `""` → the GSI script is never injected and the stand-in Google button stays. */
export const GOOGLE_CLIENT_ID: string = env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

/** `""` → auth demo mode. */
export const AUTH_API: string = env.NEXT_PUBLIC_AUTH_API;

export type BillingPeriod = "month" | "year";

/**
 * What each plan costs, in rupees. PLACEHOLDERS from design v4 §19 — the same figures the
 * console source ships. Free is always 0. A missing paid plan is "Not for sale yet".
 */
export const PRICES: Readonly<
  Partial<Record<Exclude<PlanId, "free">, Readonly<Record<BillingPeriod, number>>>>
> = {
  starter: { month: 799, year: 7990 },
  pro: { month: 2499, year: 24990 },
  business: { month: 7999, year: 79990 },
};

/** `null` when the plan is not for sale in that period. Free is always 0. */
export const priceOf = (id: PlanId, per: BillingPeriod): number | null =>
  id === "free" ? 0 : (PRICES[id]?.[per] ?? null);

/** Display string for a plan price, or `""` when none is set. */
export const PRICE: Readonly<Record<PlanId, string>> = {
  free: inr(0),
  starter: inr(PRICES.starter?.month ?? 0),
  pro: inr(PRICES.pro?.month ?? 0),
  business: inr(PRICES.business?.month ?? 0),
};
