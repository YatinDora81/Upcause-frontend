"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Box } from "@/components/kit";
import { Skeleton } from "@/components/feedback/Skeleton";
import { PageHead, Segmented, type EmptyStateProps } from "@/features/console/kit";
import type { Incident, IncidentState } from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { ago } from "@/lib/format/time";
import { consoleStore, useApi, useConsole } from "@/lib/store";
import { IncidentsStats } from "./IncidentsStats";
import { IncidentsTable } from "./IncidentsTable";
import { FILTER_BAR, incidentState, LIST, STATE_FILTERS } from "./incidents.copy";

interface ListData {
  readonly incidents: readonly Incident[];
  readonly now: Ms;
  readonly timeZone: string;
}

function IncidentsSkeleton(): ReactElement {
  return (
    <>
      <Skeleton width="240px" height="34px" />
      <Skeleton height="96px" radius="var(--r4)" />
      <Skeleton height="420px" radius="var(--r4)" />
    </>
  );
}

/** 53 §7 — the incidents list. */
export function IncidentsView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const rev = snap?.rev ?? -1;
  const [data, setData] = useState<ListData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const result = await api.incidents.list();
      if (!live || !result.ok) return;
      setData({
        incidents: result.data.items,
        now: systemClock.now(),
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  // §7.3 — the hydration contract. Every hook above runs unconditionally; the guard is the
  // first thing the body does, so the server HTML and the first client render are identical.
  if (!snap || !data) return <IncidentsSkeleton />;

  const { incidents, now, timeZone } = data;
  const state = snap.ui.is;

  const open = incidents.filter((i) => !i.resolved);
  const rows = incidents.filter((i) => state === "all" || incidentState(i) === state);

  const groupSizes = new Map<string, number>();
  for (const i of incidents) groupSizes.set(i.group, (groupSizes.get(i.group) ?? 0) + 1);

  // `db.incidents[0]` — the list is kept newest-first by `unshift`, so the newest `started` wins.
  const last = incidents.reduce<Incident | null>(
    (newest, i) => (newest === null || i.started > newest.started ? i : newest),
    null,
  );

  const empty: EmptyStateProps = {
    title: state === "open" ? LIST.emptyOpenTitle : LIST.emptyTitle,
    description: last ? LIST.emptyLast(ago(last.started, now)) : LIST.emptyNever,
  };

  return (
    <>
      <PageHead title={LIST.title} sub={open.length ? LIST.subOpen(open.length) : LIST.subQuiet} />
      <IncidentsStats incidents={incidents} now={now} />
      <Box as="section">
        <div className={FILTER_BAR}>
          <Segmented<"all" | IncidentState>
            value={state}
            options={STATE_FILTERS}
            onChange={(value) => consoleStore.setUi({ is: value })}
          />
          <span className="lab">{LIST.filterNote}</span>
        </div>
        <IncidentsTable
          rows={rows}
          groupSizes={groupSizes}
          now={now}
          timeZone={timeZone}
          empty={empty}
        />
      </Box>
    </>
  );
}
