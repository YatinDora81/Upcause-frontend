import type { Metadata } from "next";
import type { ReactElement } from "react";
import { EmptyState } from "@/features/console/kit";
import { IDS } from "@/lib/a11y/ids";

export const metadata: Metadata = { title: "Plans" };

/**
 * `/plans` — placeholder. Stream I replaces this one file with `<PlansView/>` (52 §7, 53 §1).
 *
 * `bare(…, true)` → the **wide** 1040px column, which is why the page, not the layout, owns
 * `<main class="bare-in wide" id="main">`. Fully static: `PLANS`, `PRICE` and `PLAN_ROWS` are
 * build-time constants, so this route has no Suspense boundary by design (§3).
 */
export default function PlansPage(): ReactElement {
  return (
    <main className="bare-in wide" id={IDS.main}>
      <h1>Three plans. The same checks on all of them.</h1>
      <EmptyState text="Coming soon in this build." />
    </main>
  );
}
