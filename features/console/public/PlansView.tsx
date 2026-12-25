import Link from "next/link";
import type { ReactElement } from "react";
import { Box, LinkButton } from "@/components/kit";
import { KeyValue, type KeyValueRow } from "@/features/console/kit";
import { IDS } from "@/lib/a11y/ids";
import { HOME_URL, PRICE } from "@/lib/config";
import { PLANS, PLAN_ROWS, type Plan, type PlanId } from "@/lib/constants/domain";
import { ROUTES } from "@/lib/constants/routes";
import { PLANS_COPY } from "./public.copy";

/** 51 §2 — `PLANS` key order is render order. */
const PLAN_IDS = Object.keys(PLANS) as readonly PlanId[];

const rowsFor = (plan: Plan): readonly KeyValueRow[] =>
  PLAN_ROWS.map(([label, value]) => [label, value(plan)] as const);

/**
 * 52 §7 / 53 §1.2 — `planCards(cur)` with `cur === ""`, the public page's only call.
 *
 * The source's two other footers (`tag("up","Your plan")` and the "Switch to … (demo)" button)
 * belong to the settings Plan tab, which cannot import this slice — see the report.
 */
function PlanCards(): ReactElement {
  return (
    <div className="plans">
      {PLAN_IDS.map((id) => {
        const plan = PLANS[id];
        const price = PRICE[id];
        const free = id === "free";

        return (
          <Box as="section" key={id} className="pcard">
            <div>
              <h2>{plan.name}</h2>
              {price === "" ? null : (
                <p className="price">
                  {price}
                  <span className="lab">{PLANS_COPY.priceSuffix}</span>
                </p>
              )}
            </div>
            <KeyValue rows={rowsFor(plan)} />
            <LinkButton
              href={HOME_URL}
              kind={free ? "btn-f" : "btn-t"}
              label={free ? PLANS_COPY.startFree : PLANS_COPY.startFreeUpgrade}
            />
          </Box>
        );
      })}
    </div>
  );
}

/**
 * 53 §1 — `/plans`, inside `bare(…, true)`: the wide 1040px column.
 *
 * Fully static (§3). `PLANS`, `PLAN_ROWS` and `PRICE` are build-time constants, so this route
 * has no Suspense boundary and no client JavaScript of its own.
 */
export function PlansView(): ReactElement {
  return (
    <main className="bare-in wide" id={IDS.main}>
      <h1>{PLANS_COPY.heading}</h1>
      <p className="lede">{PLANS_COPY.lede}</p>
      <PlanCards />
      <p className="micro">
        {PLANS_COPY.microBefore}
        {/* HOME_URL crosses into the `(site)` root layout, so it is a plain anchor (§1.2). */}
        <a href={HOME_URL}>{PLANS_COPY.microHomepage}</a>
        {PLANS_COPY.microBetween}
        <Link href={ROUTES.monitors}>{PLANS_COPY.microConsole}</Link>
        {PLANS_COPY.microAfter}
      </p>
    </main>
  );
}
