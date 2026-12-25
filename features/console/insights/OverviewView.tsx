"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { InsightsOverview } from "@/lib/api/contracts";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Row, Segmented, Stat, StatGrid } from "@/features/console/kit";
import { systemClock } from "@/lib/clock";
import { num, pct } from "@/lib/format/number";
import { dur } from "@/lib/format/time";
import { consoleStore, useApi, useConsole } from "@/lib/store";
import { HealthByGroup } from "./HealthByGroup";
import { insightsWindow } from "./insights-math";
import { DAY_OPTIONS, OVERVIEW } from "./insights.copy";

function OverviewSkeleton(): ReactElement {
  return (
    <>
      <Skeleton label="Loading insights" width="320px" height="30px" />
      <Skeleton height="112px" radius="var(--r4)" />
      <Skeleton height="280px" radius="var(--r4)" />
    </>
  );
}

/**
 * 55 §A.2 — Insights → Overview.
 *
 * Every number comes from `api.insights.overview()`: the half-open `[from, to)` window, the
 * comparison window of the same length immediately before it, the synthetic check count and the
 * per-group health. The view owns only `ui.days` and the window it turns into.
 */
export function OverviewView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const days = snap?.ui.days ?? 0;
  const [data, setData] = useState<InsightsOverview | null>(null);

  useEffect(() => {
    if (!api || !days) return;
    let live = true;
    const read = (): void => {
      // §7.2.5 — the clock is read in an effect, never during render.
      void api.insights.overview(insightsWindow(days, systemClock.now())).then((r) => {
        if (live && r.ok) setData(r.data);
      });
    };
    read();
    // §5.5 — the seam notifies after every mutation; that is the source's `render()` on change.
    const stop = api.subscribe(read);
    return () => {
      live = false;
      stop();
    };
  }, [api, days]);

  // §7.3 — the server render and the first client render both land here, so the HTML matches.
  if (!snap || !data) return <OverviewSkeleton />;

  const { current, previous, groups, monitors } = data;

  return (
    <>
      <Row between>
        <Segmented
          value={snap.ui.days}
          options={DAY_OPTIONS}
          onChange={(value) => consoleStore.setUi({ days: value })}
        />
        <span className="lab">{OVERVIEW.compared(days)}</span>
      </Row>
      <StatGrid>
        <Stat
          label={OVERVIEW.uptime}
          value={pct(current.uptime, 3)}
          note={OVERVIEW.before(pct(previous.uptime, 3))}
        />
        <Stat
          label={OVERVIEW.incidents}
          value={current.incidents}
          note={OVERVIEW.before(previous.incidents)}
        />
        <Stat
          label={OVERVIEW.downtime}
          value={dur(current.downtime)}
          note={OVERVIEW.before(dur(previous.downtime))}
        />
        <Stat
          label={OVERVIEW.checks}
          value={num(current.checks)}
          note={OVERVIEW.across(monitors)}
        />
      </StatGrid>
      <HealthByGroup rows={groups} />
    </>
  );
}
