"use client";

import { useEffect, useState, type ReactElement } from "react";
import type { WeekStat } from "@/lib/api/contracts";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Card, WeeklyBars } from "@/features/console/kit";
import { systemClock } from "@/lib/clock";
import { dayS } from "@/lib/format/time";
import { useApi, useConsole } from "@/lib/store";
import { DetectAckRecover } from "./DetectAckRecover";
import { TRENDS } from "./insights.copy";

interface ViewData {
  readonly weeks: readonly WeekStat[];
  readonly timeZone: string;
}

function TrendsSkeleton(): ReactElement {
  return (
    <>
      <Skeleton label="Loading trends" height="200px" radius="var(--r4)" />
      <Skeleton height="280px" radius="var(--r4)" />
    </>
  );
}

/**
 * 55 §A.3 — Insights → Trends.
 *
 * `api.insights.trends()` returns the twelve weeks oldest-first; `WeeklyBars` floors the maximum
 * at 1 and writes the raw, unrounded percentage height, and it is one `role="img"` for the whole
 * strip so the bars are not announced one by one.
 */
export function TrendsView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    const read = (): void => {
      // §7.2.5 — the machine's zone is read in an effect, never during render.
      const timeZone = systemClock.timeZone();
      void api.insights.trends().then((r) => {
        if (live && r.ok) setData({ weeks: r.data, timeZone });
      });
    };
    read();
    // §5.5 — the seam notifies after every mutation and on every tick; that is `render()`.
    const stop = api.subscribe(read);
    return () => {
      live = false;
      stop();
    };
  }, [api]);

  // §7.3 — the server render and the first client render both land here.
  if (!snap || !data) return <TrendsSkeleton />;

  const { weeks, timeZone } = data;

  return (
    <>
      <Card title={TRENDS.chartTitle}>
        <div className="bb">
          <WeeklyBars
            values={weeks.map((w) => w.incidents)}
            titles={weeks.map((w) => TRENDS.barTitle(dayS(w.from, timeZone), w.incidents))}
          />
        </div>
      </Card>
      <DetectAckRecover weeks={weeks} timeZone={timeZone} />
    </>
  );
}
