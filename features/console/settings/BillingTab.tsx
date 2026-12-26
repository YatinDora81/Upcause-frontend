"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, LinkButton, Tag } from "@/components/kit";
import { Card, KeyValue, Meter, Note, Table, type Column } from "@/features/console/kit";
import type { BillingSnapshot, Invoice, Role } from "@/lib/api/contracts";
import { SUB_WORD } from "@/lib/api/contracts/billing";
import { systemClock } from "@/lib/clock";
import { priceOf } from "@/lib/config";
import { PLANS, RETRY_DAYS } from "@/lib/constants/domain";
import { ROUTES } from "@/lib/constants/routes";
import { inr, num } from "@/lib/format/number";
import { dayS } from "@/lib/format/time";
import { can } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";

interface BillingData {
  readonly snap: BillingSnapshot;
  readonly role: Role;
  readonly timeZone: string;
}

const toneOfState = (state: string): string =>
  state === "active" ? "ok" : state === "past_due" ? "bad" : "warn";

/**
 * Settings → Billing (§19). A failed card keeps the plan while it is tried again.
 */
export function BillingTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<BillingData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [billing, session] = await Promise.all([api.billing.snapshot(), api.session.me()]);
      if (!live || !billing.ok || !session.ok) return;
      setData({
        snap: billing.data,
        role: session.data.user.role,
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) {
    return (
      <>
        <Skeleton height="220px" radius="var(--r4)" />
        <Skeleton height="180px" radius="var(--r4)" />
        <Skeleton height="220px" radius="var(--r4)" />
      </>
    );
  }

  const { snap, role, timeZone } = data;
  const sub = snap.subscription;
  const plan = PLANS[sub.plan];
  const free = sub.plan === "free";
  const own = can(role, "owner");
  const cost = priceOf(sub.plan, sub.per);
  const stateWord = free ? "No paid plan" : SUB_WORD[sub.state];

  const payNow = (): void => {
    if (!api) return;
    void (async () => {
      const result = await api.billing.payNow();
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast("Paid. The plan is active again.", "ok");
    })();
  };

  const invoiceCols: readonly Column<Invoice>[] = [
    { header: "Invoice", cell: (v) => <span className="mono">{v.id}</span> },
    { header: "Date", cell: (v) => dayS(v.at, timeZone) },
    {
      header: "For",
      cell: (v) => `${PLANS[v.plan].name}, ${v.per === "year" ? "a year" : "a month"}`,
    },
    { header: "Amount", cell: (v) => inr(v.amount), numeric: true },
    {
      header: "State",
      cell: (v) => <Tag status={v.state === "paid" ? "ok" : "bad"} text={v.state === "paid" ? "Paid" : "Failed"} />,
    },
  ];

  const meter = (label: string, used: number, max: number, foot: string): ReactElement => (
    <div>
      <p className="row sb">
        <span>{label}</span>
        <span className="mono">
          {num(used)} of {num(max)}
        </span>
      </p>
      <Meter value={`${max ? Math.min(100, (100 * used) / max) : 100}%`} />
      <p className="lab">{foot}</p>
    </div>
  );

  return (
    <>
      {sub.state === "past_due" ? (
        <Note tone="bad">
          <b>The last payment failed.</b> That was try {sub.tries} of {RETRY_DAYS.length}. Monitoring
          carries on, and the next try is on {sub.retry ? dayS(sub.retry, timeZone) : "—"}. If the
          last try fails too, the team moves to Free: monitors over its limit are paused and nothing
          is deleted.
        </Note>
      ) : null}

      <Card
        title={
          <>
            {plan.name} <Tag status={toneOfState(free ? "" : sub.state)} text={stateWord} />
          </>
        }
        action={
          own ? (
            <div className="row">
              {sub.state === "past_due" ? (
                <Button small kind="btn-f" icon="card" label="Pay now" onClick={payNow} />
              ) : null}
              <LinkButton href={ROUTES.plans} small label="Change plan" />
            </div>
          ) : null
        }
      >
        <div className="bb">
          <KeyValue
            rows={[
              [
                "Price",
                free ? inr(0) : cost == null ? "Not set" : inr(cost) + (sub.per === "year" ? " a year" : " a month"),
              ],
              [
                sub.state === "past_due" ? "Next try" : "Renews",
                free
                  ? "Nothing to renew"
                  : dayS(sub.state === "past_due" ? (sub.retry ?? 0) : (sub.renews ?? 0), timeZone),
              ],
              ["On this plan since", dayS(sub.since, timeZone)],
              ["Paid through", "Razorpay. Upcause never sees a card."],
            ]}
          />
        </div>
      </Card>

      <Card title="This month">
        <div className="bb meters">
          {meter(
            "Monitors",
            snap.monitorsUsed,
            snap.monitorsCap,
            snap.held
              ? snap.held + " more paused by the plan, none deleted"
              : "counted whether they run or you paused them",
          )}
          {meter(
            "Texts and calls",
            snap.paidUsed,
            snap.paidCap,
            snap.paidCap ? "after that, steps use other channels, or email" : "none on this plan",
          )}
          {meter("Assistant tokens", snap.tokensUsed, snap.tokensCap, "what the assistant reads and writes")}
        </div>
      </Card>

      <Card title="Invoices">
        <Table
          columns={invoiceCols}
          rows={snap.invoices}
          rowKey={(v) => v.id}
          empty={{
            title: "No invoices",
            description: "The first one appears with the first payment.",
          }}
        />
      </Card>
    </>
  );
}
