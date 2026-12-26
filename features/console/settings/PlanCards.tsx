"use client";

import type { ReactElement } from "react";
import { Box, Button, Tag } from "@/components/kit";
import { KeyValue, type KeyValueRow } from "@/features/console/kit";
import type { PlanId } from "@/lib/api/contracts";
import { PRICE } from "@/lib/config";
import { PLANS, PLAN_ROWS } from "@/lib/constants/domain";
import { cx } from "@/lib/cx";

export interface PlanCardsProps {
  /** `db.team.plan`. The console side always has one, so the signed-out branch cannot fire. */
  readonly current: PlanId;
  readonly onPick: (id: PlanId) => void;
}

/** 51 §2 — `PLANS` key order is render order. */
const IDS = Object.keys(PLANS) as readonly PlanId[];

/**
 * 53 §1.2 — `planCards(cur)` with `cur` set, the Settings half. The current plan wears `.cur`
 * and a `tag("up", "Your plan")`; every other card offers the demo switch.
 */
export function PlanCards({ current, onPick }: PlanCardsProps): ReactElement {
  return (
    <div className="plans">
      {IDS.map((id) => {
        const plan = PLANS[id];
        const price = PRICE[id] ?? "";
        const rows: readonly KeyValueRow[] = PLAN_ROWS.map(([label, value]) => [
          label,
          value(plan),
        ]);

        return (
          <Box as="section" key={id} className={cx("pcard", id === current && "cur")}>
            <div>
              <h2>{plan.name}</h2>
              {price === "" ? null : (
                <p className="price">
                  {price}
                  {/* 53 §1.2 — the leading space lives inside the `.lab` span, deliberately. */}
                  <span className="lab"> a month</span>
                </p>
              )}
            </div>
            <KeyValue rows={rows} />
            {id === current ? (
              <Tag status="up" text="Your plan" />
            ) : (
              <Button small label={`Switch to ${plan.name} (demo)`} onClick={() => onPick(id)} />
            )}
          </Box>
        );
      })}
    </div>
  );
}
