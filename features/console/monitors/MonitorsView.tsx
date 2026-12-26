"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, Button } from "@/components/kit";
import { EmptyState, PageHead, type StripCheck } from "@/features/console/kit";
import type {
  DayBar,
  Group,
  Incident,
  Monitor,
  MonitorType,
  Role,
  WindowOccurrence,
} from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { DAY } from "@/lib/format/time";
import { can } from "@/lib/store/permissions";
import { consoleStore } from "@/lib/store/consoleStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { lastLine } from "./LastLine";
import { MonitorsTabs } from "./MonitorsTabs";
import { MonitorsSummary } from "./MonitorsSummary";
import { MonitorsTable } from "./MonitorsTable";
import { MonitorsToolbar } from "./MonitorsToolbar";
import { openMonitorForm } from "./MonitorForm";
import type { MonitorRow } from "./monitor-columns";
import {
  LIST,
  PROBLEM,
  STRIP_BEATS,
  STRIP_CHECKS,
  SUMMARY,
  SUMMARY_DAYS,
  monitorStatus,
  nextWindow,
  type StatusFilter,
} from "./monitors.copy";

interface ListData {
  readonly role: Role;
  readonly monitors: readonly Monitor[];
  readonly rows: readonly MonitorRow[];
  readonly groups: readonly Group[];
  readonly incidents: readonly Incident[];
  readonly onCall: string | null;
  readonly window: WindowOccurrence | undefined;
  readonly uptime90: number | null;
  readonly bars: readonly DayBar[];
  readonly now: Ms;
  readonly timeZone: string;
}

/** 53 §3.1 — `cs` is newest first and is drawn right to left, so short runs pad on the left. */
const slots = (classes: readonly StripCheck[], n: number): readonly StripCheck[] =>
  Array.from({ length: n }, (_, i) => classes[n - 1 - i] ?? "");

function MonitorsSkeleton(): ReactElement {
  return (
    <>
      <Skeleton height="132px" radius="var(--r4)" />
      <Skeleton height="420px" radius="var(--r4)" />
    </>
  );
}

/** 53 §4 — the monitors list: the summary card, the filter rail and the table. */
export function MonitorsView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const rev = snap?.rev ?? -1;
  const [data, setData] = useState<ListData | null>(null);

  // 51 §3 — the four filters live in `ui` (`q ms mt mg`), not in view state, so they survive a
  // trip to a monitor's detail page and back, exactly as the reference's single `render()` did.
  const query = snap?.ui.q ?? "";
  const status = snap?.ui.ms ?? "all";
  const type = snap?.ui.mt ?? "all";
  const group = snap?.ui.mg ?? "all";
  const setQuery = (q: string): void => consoleStore.setUi({ q });
  const setStatus = (ms: StatusFilter): void => consoleStore.setUi({ ms });
  const setType = (mt: "all" | MonitorType): void => consoleStore.setUi({ mt });
  const setGroup = (mg: "all" | string): void => consoleStore.setUi({ mg });

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const now = systemClock.now();
      const timeZone = systemClock.timeZone();
      const [list, groups, incidents, windows, schedules, members, overview, session] =
        await Promise.all([
          api.monitors.list(),
          api.groups.list(),
          api.incidents.list(),
          api.maintenance.list(),
          api.oncall.schedules(),
          api.team.members(),
          api.insights.overview({ from: now - SUMMARY_DAYS * DAY, to: now }),
          api.session.me(),
        ]);
      if (!live || !list.ok || !session.ok) return;
      const monitors = list.data.items;

      // `shiftAt(db.schedules[0], now())` — "Nobody" when there is no shift, "Removed person"
      // when the shift points at a user record that is gone (53 §4.2 fact 4).
      const schedule = schedules.ok ? schedules.data[0] : undefined;
      const result = schedule ? await api.oncall.shiftAt(schedule.id, now) : null;
      const shift = result?.ok === true ? result.data : null;
      const onCall =
        shift === null
          ? null
          : ((members.ok ? members.data.find((u) => u.id === shift.user)?.name : undefined) ??
            SUMMARY.removedPerson);

      const [bars, rows] = await Promise.all([
        api.monitors.dayBars(monitors.map((m) => m.id)),
        Promise.all(
          monitors.map(async (m): Promise<MonitorRow> => {
            const up = await api.monitors.uptime({ monitor: m.id, days: 30 });
            const uptime30 = up.ok ? up.data : null;
            if (m.type === "cron") {
              const r = await api.monitors.beats(m.id, STRIP_BEATS);
              const beats = r.ok ? r.data : [];
              return {
                monitor: m,
                strip: slots(
                  beats.map((b): StripCheck => (b.none ? "" : b.ok ? "ok" : "bad")),
                  STRIP_BEATS,
                ),
                last: lastLine({ monitor: m, beat: beats[0], now }),
                uptime30,
              };
            }
            const r = await api.monitors.checks({ monitor: m.id, count: STRIP_CHECKS });
            const checks = r.ok ? r.data : [];
            return {
              monitor: m,
              strip: slots(
                checks.map((c): StripCheck =>
                  !c.ok ? "bad" : c.total > (m.spec.slow_ms || Infinity) ? "slow" : "ok",
                ),
                STRIP_CHECKS,
              ),
              last: lastLine({ monitor: m, check: checks[0], now }),
              uptime30,
            };
          }),
        ),
      ]);
      if (!live) return;

      setData({
        role: session.data.user.role,
        monitors,
        rows,
        groups: groups.ok ? groups.data : [],
        incidents: incidents.ok ? incidents.data.items : [],
        onCall,
        window: windows.ok ? nextWindow(windows.data) : undefined,
        uptime90: overview.ok ? overview.data.current.uptime : null,
        bars: bars.ok ? bars.data : [],
        now,
        timeZone,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  // §7.3 — the hydration contract. Every hook above runs unconditionally; this guard is the
  // first thing the body does, so the server HTML and the first client render are identical.
  if (!snap || !data) {
    return (
      <>
        <PageHead title={LIST.title} sub={LIST.lede} />
        <MonitorsSkeleton />
      </>
    );
  }

  const newButton = (
    <Button
      small
      kind="btn-f"
      icon="plus"
      label={LIST.newMonitor}
      onClick={() => openMonitorForm(api, data.role, null)}
    />
  );

  const clear = (): void => {
    setQuery("");
    setStatus("all");
    setType("all");
    setGroup("all");
  };

  const needle = query.trim().toLowerCase();
  const rows = data.rows.filter(({ monitor: m }) => {
    const s = monitorStatus(m);
    return (
      (status === "all" || (status === "problem" ? PROBLEM.includes(s) : s === status)) &&
      (type === "all" || m.type === type) &&
      (group === "all" || m.group === group) &&
      (!needle || (m.name + " " + m.target + " " + m.tags.join(" ")).toLowerCase().includes(needle))
    );
  });

  return (
    <>
      <PageHead
        title={LIST.title}
        sub={LIST.lede}
        actions={can(data.role, "member") ? newButton : null}
      />
      <MonitorsTabs />
      <MonitorsSummary
        monitors={data.monitors}
        incidents={data.incidents}
        onCall={data.onCall}
        window={data.window}
        uptime90={data.uptime90}
        bars={data.bars}
        now={data.now}
        timeZone={data.timeZone}
      />
      <Box as="section">
        <MonitorsToolbar
          query={query}
          status={status}
          type={type}
          group={group}
          groups={data.groups}
          onQuery={setQuery}
          onStatus={setStatus}
          onType={setType}
          onGroup={setGroup}
        />
        {data.monitors.length === 0 ? (
          // Deliberately ungated, unlike the header button above it (architecture §10.3.8).
          <EmptyState
            title={LIST.firstRunTitle}
            description={LIST.firstRunBody}
            action={newButton}
          />
        ) : (
          <MonitorsTable
            rows={rows}
            empty={{
              title: LIST.filteredTitle,
              description: LIST.filteredBody,
              action: <Button small label={LIST.clearFilters} onClick={clear} />,
            }}
          />
        )}
      </Box>
    </>
  );
}
