"use client";

import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { Box } from "@/components/kit";
import { DayBars, Dot } from "@/features/console/kit";
import type { DayBar, Incident, Monitor, WindowOccurrence } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { ROUTES, incidentHref } from "@/lib/constants/routes";
import { pct } from "@/lib/format/number";
import { ago, dayS, hms } from "@/lib/format/time";
import { SUMMARY, monitorStatus } from "./monitors.copy";

export interface MonitorsSummaryProps {
  readonly monitors: readonly Monitor[];
  readonly incidents: readonly Incident[];
  /** `shiftAt(db.schedules[0], now())`, already resolved to a name; `null` is "Nobody". */
  readonly onCall: string | null;
  /** The occurrence that is running or comes next, across every window. */
  readonly window: WindowOccurrence | undefined;
  /** `upPct(ms, t - 90 * DAY, t)` — the whole fleet, through `insights.overview`. */
  readonly uptime90: number | null;
  readonly bars: readonly DayBar[];
  readonly now: Ms;
  readonly timeZone: string;
}

type Fact = readonly [term: string, value: ReactNode, tone: string];

/** The dot's status word and the tone class it maps to are the same three-way choice. */
const fleetStatus = (down: number, soft: number, total: number): string =>
  down ? "down" : soft ? "degraded" : total ? "up" : "";

/**
 * 53 §4.2 — `summary()`: the state in one sentence, ninety days of uptime, and six facts.
 *
 * Every count is read from the monitor list the view already holds; the only number that
 * cannot be is the fleet's 90-day uptime, which arrives from the seam.
 */
export function MonitorsSummary({
  monitors,
  incidents,
  onCall,
  window,
  uptime90,
  bars,
  now,
  timeZone,
}: MonitorsSummaryProps): ReactElement {
  const of = (status: string): readonly Monitor[] =>
    monitors.filter((m) => monitorStatus(m) === status);

  const down = of("down");
  const soft = [...of("degraded"), ...of("suspect")];
  const up = of("up");
  const hurt = down.length + soft.length;
  const open = incidents.filter((i) => !i.resolved).length;

  const line = !monitors.length
    ? SUMMARY.none
    : down.length === 1
      ? SUMMARY.oneDown(down[0]?.name ?? "")
      : down.length
        ? SUMMARY.manyDown(down.length)
        : soft.length === 1
          ? SUMMARY.oneSoft(soft[0]?.name ?? "")
          : soft.length
            ? SUMMARY.manySoft(soft.length)
            : SUMMARY.allUp;

  const rest = (["paused", "pending"] as const)
    .map((status) => [of(status).length, status] as const)
    .filter(([count]) => count > 0)
    .map(([count, status]) => `${count} ${status}`)
    .join(", ");

  const last = incidents.reduce<Incident | null>(
    (newest, i) => (newest === null || i.started > newest.started ? i : newest),
    null,
  );

  const maintenance =
    window === undefined
      ? SUMMARY.nonePlanned
      : window.state === "active"
        ? SUMMARY.runningUntil(hms(window.to, timeZone).slice(0, 5))
        : SUMMARY.upcoming(dayS(window.from, timeZone), hms(window.from, timeZone).slice(0, 5));

  const upValue = (
    <>
      {up.length} <span className="lab">{SUMMARY.factUpOf(monitors.length)}</span>
    </>
  );
  const openValue = <Link href={ROUTES.incidents}>{open}</Link>;

  const facts: readonly Fact[] = [
    [SUMMARY.factUp, upValue, ""],
    [SUMMARY.factAttention, hurt, down.length ? "bad" : soft.length ? "warn" : ""],
    [SUMMARY.factOpen, openValue, open ? "bad" : ""],
    [SUMMARY.factOnCall, onCall ?? SUMMARY.nobody, ""],
    [SUMMARY.factMaintenance, maintenance, ""],
    [
      SUMMARY.factLast,
      last ? (
        <Link href={incidentHref(last.id)}>
          {last.resolved ? ago(last.started, now) : SUMMARY.openNow}
        </Link>
      ) : (
        SUMMARY.noneYet
      ),
      "",
    ],
  ];

  return (
    <Box as="section">
      <div className="sum-top">
        <div>
          <p className="sum-s">
            <Dot status={fleetStatus(down.length, soft.length, monitors.length)} />
            {line}
          </p>
          <p className="lab">
            {SUMMARY.counted(monitors.length)}
            {rest ? ` ${rest}.` : ""}
          </p>
        </div>
        <div>
          <p className="sum-u">
            <span className="lab">{SUMMARY.uptimeLabel}</span>
            <b>{pct(uptime90, 3)}</b>
          </p>
          <DayBars bars={bars} label={SUMMARY.barsLabel} timeZone={timeZone} />
        </div>
      </div>
      <dl className="sum-f">
        {facts.map(([term, value, tone]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd className={tone || undefined}>{value}</dd>
          </div>
        ))}
      </dl>
    </Box>
  );
}
