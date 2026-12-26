"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactElement } from "react";
import { Box, Button, LinkButton } from "@/components/kit";
import { KeyValue, Note, Segmented, type KeyValueRow } from "@/features/console/kit";
import { Skeleton } from "@/components/feedback/Skeleton";
import type { Role } from "@/lib/api/contracts";
import { IDS } from "@/lib/a11y/ids";
import { vars } from "@/lib/css-vars";
import { priceOf, type BillingPeriod } from "@/lib/config";
import {
  PLAN_IDS,
  PLANS,
  PLAN_ROWS,
  SALES_MAIL,
  type Plan,
  type PlanId,
} from "@/lib/constants/domain";
import { ROUTES } from "@/lib/constants/routes";
import { cx } from "@/lib/cx";
import { inr, num } from "@/lib/format/number";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { can } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";

const rowsFor = (plan: Plan): readonly KeyValueRow[] =>
  PLAN_ROWS.map(([label, value]) => [label, value(plan)] as const);

interface PlansData {
  readonly current: PlanId;
  readonly role: Role;
}

function PayDialog({
  plan,
  per,
  cost,
}: {
  readonly plan: PlanId;
  readonly per: BillingPeriod;
  readonly cost: number;
}): ReactElement {
  const api = useApi();
  const router = useRouter();
  const p = PLANS[plan];

  const pay = (okPay: boolean): void => {
    if (!api) return;
    void (async () => {
      if (!okPay) {
        const current = await api.plan.current();
        closeDlg();
        toast(
          "The payment did not go through. Nothing changed: you are still on " +
            (current.ok ? PLANS[current.data.plan].name : "your plan") +
            ".",
          "warn",
        );
        return;
      }
      const result = await api.billing.checkout({ plan, per });
      closeDlg();
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast("You are on " + p.name + ".", "ok");
      router.push(ROUTES.settingsBilling);
    })();
  };

  return (
    <>
      <div className="pay">
        <span className="lab">
          Upcause {p.name}, {per === "year" ? "yearly" : "monthly"}
        </span>
        <span className="pay-n">{inr(cost)}</span>
        <div className="pay-c" aria-hidden="true" />
        <span className="lab">
          This box stands for Razorpay&apos;s page. The card is typed there, and Upcause never sees
          it.
        </span>
      </div>
      <p className="micro" style={{ marginTop: 14 }}>
        The plan changes when Razorpay says the money arrived, not when the button is pressed.
      </p>
      <div className="fa" style={{ marginTop: 14 }}>
        <Button kind="btn-f" icon="card" label={"Pay " + inr(cost)} onClick={() => pay(true)} />
        <Button label="The card is declined" onClick={() => pay(false)} />
        <Button label="Cancel" onClick={() => closeDlg()} />
      </div>
    </>
  );
}

function DownDialog({
  plan,
  per,
}: {
  readonly plan: PlanId;
  readonly per: BillingPeriod;
}): ReactElement {
  const api = useApi();
  const router = useRouter();
  const p = PLANS[plan];

  const go = (): void => {
    if (!api) return;
    void (async () => {
      const result = await api.billing.downgrade({ plan, per });
      closeDlg();
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      const held = result.data.paused.length;
      toast(
        "You are on " +
          p.name +
          "." +
          (held
            ? " " + held + (held === 1 ? " monitor is" : " monitors are") + " paused, and nothing was deleted."
            : ""),
        "ok",
      );
      router.push(ROUTES.settingsBilling);
    })();
  };

  return (
    <>
      <ul className="stack" style={{ gap: 10, marginBottom: 16 }}>
        <Note as="li">
          <b>Monitors over the new limit are paused, newest first.</b> None is deleted, and a bigger
          plan starts them again.
        </Note>
        <Note as="li">
          <b>Texts and calls:</b> {p.paid ? num(p.paid) : "none"} a month.
        </Note>
        {p.domain ? null : (
          <Note as="li">
            <b>Your own status domain is switched off.</b> The page stays up at its Upcause address.
          </Note>
        )}
        {p.sso ? null : (
          <Note as="li">
            <b>Single sign-on is switched off.</b> People sign in the usual way again.
          </Note>
        )}
      </ul>
      <div className="fa">
        <Button kind="btn-d" label={"Move down to " + p.name} onClick={go} />
        <Button label="Stay" onClick={() => closeDlg()} />
      </div>
    </>
  );
}

/**
 * `/plans` — four cards, monthly/yearly, checkout up and a pause-on-downgrade confirmation.
 */
export function PlansView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const [data, setData] = useState<PlansData | null>(null);
  const [per, setPer] = useState<BillingPeriod>("month");

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const session = await api.session.me();
      if (!live || !session.ok) return;
      setData({ current: session.data.team.plan, role: session.data.user.role });
    })();
    return () => {
      live = false;
    };
  }, [api, snapshot?.rev]);

  if (!snapshot || data === null) {
    return (
      <main className="bare-in wide" id={IDS.main}>
        <Skeleton height="48px" />
        <Skeleton height="420px" radius="var(--r4)" />
      </main>
    );
  }

  const own = can(data.role, "owner");
  const cur = PLANS[data.current];

  const pick = (id: PlanId): void => {
    const p = PLANS[id];
    const cost = priceOf(id, per);
    if (id === data.current || cost == null) return;
    if (p.rank > cur.rank) {
      openDlg("Pay for " + p.name, <PayDialog plan={id} per={per} cost={cost} />);
      return;
    }
    openDlg("Move down to " + p.name + "?", <DownDialog plan={id} per={per} />);
  };

  return (
    <main className="bare-in wide" id={IDS.main}>
      <div className="ph">
        <div>
          <h1>Plans</h1>
          <p className="lede" style={{ marginTop: 10, maxWidth: "62ch" }}>
            A plan sets how many monitors run, how fast they are checked, and how many texts and
            calls go out. Changing plan deletes nothing.
          </p>
        </div>
        <Segmented
          value={per}
          options={[
            ["month", "Monthly"],
            ["year", "Yearly"],
          ]}
          onChange={setPer}
        />
      </div>
      {own ? null : <Note>Only the owner can change the plan.</Note>}
      <div className="plans">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          const cost = priceOf(id, per);
          const up = p.rank > cur.rank;
          return (
            <Box as="section" key={id} className={cx("pcard", id === data.current && "cur")}>
              <div>
                <h2>{p.name}</h2>
                <p className="lab">{p.pitch}</p>
              </div>
              <div className="price">
                {cost == null ? (
                  <span className="lab">Not for sale yet</span>
                ) : (
                  <>
                    <b>{inr(cost)}</b>
                    <span className="lab">{id === "free" ? "always" : per === "year" ? "a year" : "a month"}</span>
                  </>
                )}
              </div>
              <div>
                <div className="pace" style={vars({ "--n": String(600 / p.min) })} />
                <p className="lab" style={{ marginTop: 6 }}>
                  {600 / p.min} checks in ten minutes
                </p>
              </div>
              <KeyValue rows={rowsFor(p)} />
              {id === data.current ? (
                <Button label="Your plan" disabled />
              ) : (
                <Button
                  kind={up ? "btn-f" : "btn-t"}
                  label={(up ? "Move up to " : "Move down to ") + p.name}
                  disabled={cost == null || !own}
                  onClick={() => pick(id)}
                />
              )}
            </Box>
          );
        })}
      </div>
      <Box className="ent">
        <span>
          <b>Enterprise.</b> More than {num(PLANS.business.monitors)} monitors, or terms of your own.
          By quote.
        </span>
        <LinkButton href={"mailto:" + SALES_MAIL} small label="Talk to us" />
      </Box>
      <p className="micro">
        <Link href={ROUTES.settingsBilling}>Billing</Link> · <Link href={ROUTES.monitors}>Back to the console</Link>
      </p>
    </main>
  );
}
