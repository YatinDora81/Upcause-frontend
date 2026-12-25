import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PlansView } from "@/features/console/public";

export const metadata: Metadata = { title: "Plans" };

/**
 * `/plans` — 52 §7, 53 §1.
 *
 * `bare(…, true)` → the **wide** 1040px column, which is why the view, not the layout, owns
 * `<main class="bare-in wide" id="main">`. Fully static: `PLANS`, `PRICE` and `PLAN_ROWS` are
 * build-time constants, so this route has no Suspense boundary by design (§3).
 */
export default function PlansPage(): ReactElement {
  return <PlansView />;
}
