import { ROUTES } from "@/lib/constants/routes";
import type { PlanId } from "@/lib/constants/domain";
import { env } from "@/lib/env";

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

/** Shown on the Plans page. `""` means no price is set yet; the table renders a placeholder. */
export const PRICE: Readonly<Record<PlanId, string>> = { free: "$0", pro: "", business: "" };
