"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Icon } from "@/components/kit";
import { AlertBanner } from "@/features/console/kit";
import type { BillingSnapshot, Incident, Monitor } from "@/lib/api/contracts";
import { RETRY_DAYS } from "@/lib/constants/domain";
import { incidentHref, ROUTES } from "@/lib/constants/routes";
import { dayS, dur } from "@/lib/format/time";
import { systemClock } from "@/lib/clock";
import { useApi, useConsole } from "@/lib/store/useConsole";

interface BannerData {
  readonly incidents: readonly Incident[];
  readonly monitors: readonly Monitor[];
  readonly billing: BillingSnapshot;
}

/** What needs attention, said once at the top of the console pages (§7). */
export function Banners(): ReactElement | null {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<BannerData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [incidents, monitors, billing] = await Promise.all([
        api.incidents.list(),
        api.monitors.list(),
        api.billing.snapshot(),
      ]);
      if (!live || !incidents.ok || !monitors.ok || !billing.ok) return;
      setData({
        incidents: incidents.data.items,
        monitors: monitors.data.items,
        billing: billing.data,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!data) return null;

  const open = data.incidents.filter((i) => !i.resolved);
  const loud = open.filter((i) => !i.acked && !i.storm && !i.quiet);
  const held = data.monitors.filter((m) => m.byplan).length;
  const storming = open.some((i) => i.storm);
  const now = systemClock.now();
  const tz = systemClock.timeZone();
  const first = loud[0];
  const monitor = first ? data.monitors.find((m) => m.id === first.monitor) : undefined;

  return (
    <>
      {storming ? (
        <AlertBanner
          href={ROUTES.incidents}
          tone="warn"
          left={
            <>
              <Icon name="storm" />
              <b>Storm mode.</b> {open.length} monitors are down at once: 5 alerts went out one by
              one, the others are in one digest.
            </>
          }
          right="Open incidents"
        />
      ) : first && monitor ? (
        <AlertBanner
          href={incidentHref(first.id)}
          left={
            <>
              <b>{monitor.name} is down</b> for {dur(now - first.started)}
              {loud.length > 1 ? ", and " + (loud.length - 1) + " more" : ""}. Nobody has
              acknowledged it.
            </>
          }
          right="Open it"
        />
      ) : null}
      {data.billing.subscription.state === "past_due" ? (
        <AlertBanner
          href={ROUTES.settingsBilling}
          tone="warn"
          left={
            <>
              <Icon name="card" />
              <b>The last payment failed.</b> Try {data.billing.subscription.tries} of{" "}
              {RETRY_DAYS.length}. Monitoring carries on
              {data.billing.subscription.retry
                ? "; the next try is on " + dayS(data.billing.subscription.retry, tz)
                : ""}
              .
            </>
          }
          right="Fix payment"
        />
      ) : null}
      {held ? (
        <AlertBanner
          href={ROUTES.plans}
          tone="quiet"
          left={
            <>
              <Icon name="lock" />
              <b>
                {held} {held === 1 ? "monitor is" : "monitors are"} paused by the plan.
              </b>{" "}
              Nothing was deleted. A bigger plan starts them again.
            </>
          }
          right="See plans"
        />
      ) : null}
    </>
  );
}
