"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Card, Meter, Row } from "@/features/console/kit";
import {
  ASSISTANT_TOKEN_BUDGET,
  type PlanId,
  type PlanUsage,
  type Role,
} from "@/lib/api/contracts";
import { PLANS } from "@/lib/constants/domain";
import { num } from "@/lib/format/number";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { PlanCards } from "./PlanCards";

interface PlanData {
  readonly id: PlanId;
  readonly usage: PlanUsage;
  readonly role: Role;
}

interface GaugeProps {
  readonly label: string;
  readonly used: number;
  readonly max: number;
}

/** 55 §C.7 — `meter(l, used, max)`. The fill is driven by `--w`, never by `width`. */
function Gauge({ label, used, max }: GaugeProps): ReactElement {
  return (
    <div>
      <Row as="p" between>
        <span>{label}</span>
        <span className="mono">
          {num(used)} of {num(max)}
        </span>
      </Row>
      {/* Unnamed, as in the source: the `<p>` above already reads "<label> — N of M". */}
      <Meter value={`${max ? Math.min(100, (100 * used) / max) : 0}%`} />
    </div>
  );
}

/** 55 §C.7 — Settings → Plan and usage. */
export function PlanTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<PlanData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [plan, session] = await Promise.all([api.plan.current(), api.session.me()]);
      if (!live || !plan.ok || !session.ok) return;
      setData({ id: plan.data.plan, usage: plan.data.usage, role: session.data.user.role });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) {
    return (
      <>
        <Skeleton height="260px" radius="var(--r4)" />
        <Skeleton height="420px" radius="var(--r4)" />
      </>
    );
  }

  const { id, usage, role } = data;
  const plan = PLANS[id];

  const pick = (next: PlanId): void => {
    if (!api || !need(role, "owner")) return;
    void (async () => {
      const result = await api.plan.setPlan(next);
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast(
        `Demo: the team is now on ${PLANS[result.data.plan].name}. Limits changed across the pages.`,
        "ok",
      );
    })();
  };

  return (
    <>
      <Card title={`This month, on ${plan.name}`}>
        <div className="bb stack">
          <Gauge label="Monitors" used={usage.monitors} max={plan.monitors} />
          <Gauge label="SMS, WhatsApp and calls" used={usage.paid_sent} max={plan.paid} />
          {/* 55 §C.7 — the assistant ceiling is hard-coded, not derived from the plan. */}
          <Gauge label="Assistant tokens" used={usage.tokens} max={ASSISTANT_TOKEN_BUDGET} />
          <p className="lab">
            Beyond the paid allowance a delivery is skipped with the reason “quota”, and the other
            channels still go out.
          </p>
        </div>
      </Card>
      <PlanCards current={id} onPick={pick} />
    </>
  );
}
