"use client";

import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import type { RegionStat } from "@/lib/api/contracts";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Tag } from "@/components/kit";
import { Card, Dot, Table, WorldMap, type Column } from "@/features/console/kit";
import { REGIONS } from "@/lib/constants/domain";
import { pct } from "@/lib/format/number";
import { useApi, useConsole } from "@/lib/store";
import { regionTone } from "./insights-math";
import { MAP } from "./insights.copy";

/** 55 §D.4 — the source writes this geometry on the element; the frozen CSS has no class for it. */
const FOOTNOTE: CSSProperties = { padding: "0 18px 16px" };

const ms = (value: number): string => `${value} ms`;

const COLUMNS: readonly Column<RegionStat>[] = [
  {
    header: MAP.colRegion,
    cell: (x) => (
      <span className="nm">
        {/* The source's dot carries no accessible name — the region is in the `<b>` beside it. */}
        <Dot tone={regionTone(x.passing) || "ok"} label="" />
        <b>{REGIONS[x.region]}</b>
        <span className="mono lab">{x.region}</span>
      </span>
    ),
  },
  { header: MAP.colMonitors, cell: (x) => x.monitors, numeric: true },
  { header: MAP.colPassing, cell: (x) => pct(x.passing, 1), numeric: true },
  { header: MAP.colP95, cell: (x) => (x.monitors ? ms(x.p95) : "—"), numeric: true },
  // 55 §A.4.4 — constant for every row, whatever the tone or the monitor count.
  { header: MAP.colVote, cell: () => <Tag status="up" text={MAP.voteYes} /> },
];

function MapSkeleton(): ReactElement {
  return (
    <>
      <Skeleton label="Loading the probe regions" height="380px" radius="var(--r4)" />
      <Skeleton height="220px" radius="var(--r4)" />
    </>
  );
}

/**
 * 55 §A.4 — Insights → World map.
 *
 * `api.insights.regions()` answers in `REGIONS` key order, with eligibility, the pass rate and
 * the derived p95 already applied. The tone band is the one thing left: it is a paint decision,
 * not a measurement, so it lives in `insights-math.ts`.
 */
export function MapView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const [regions, setRegions] = useState<readonly RegionStat[] | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    const read = (): void => {
      void api.insights.regions().then((r) => {
        if (live && r.ok) setRegions(r.data);
      });
    };
    read();
    const stop = api.subscribe(read);
    return () => {
      live = false;
      stop();
    };
  }, [api]);

  // §7.3 — the server render and the first client render both land here.
  if (!snap || !regions) return <MapSkeleton />;

  return (
    <>
      <Card title={MAP.mapTitle}>
        <div className="bb">
          <WorldMap
            markers={regions.map((x) => ({ region: x.region, tone: regionTone(x.passing) }))}
            labels={regions.map((x) => ({
              region: x.region,
              value: x.monitors ? ms(x.p95) : MAP.idle,
            }))}
          />
        </div>
      </Card>
      <Card title={MAP.tableTitle}>
        {/* `REGIONS` is never empty, so this empty state is unreachable — as in the source. */}
        <Table columns={COLUMNS} rows={regions} rowKey={(x) => x.region} empty={{ text: "" }} />
        <p className="lab" style={FOOTNOTE}>
          {MAP.footnote}
        </p>
      </Card>
    </>
  );
}
