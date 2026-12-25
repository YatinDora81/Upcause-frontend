"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Chip, Tag } from "@/components/kit";
import {
  AlertBanner,
  Card,
  Dot,
  KeyValue,
  LiveDuration,
  Note,
  PageHead,
  Plot,
  RegionRow,
  Row,
  Segmented,
  Stack,
  Table,
  type Column,
  type KeyValueRow,
} from "@/features/console/kit";
import type {
  Beat,
  ChartSeries,
  Check,
  Incident,
  Monitor,
  RangeKey,
  RegionId,
  Role,
  WindowOccurrence,
} from "@/lib/api/contracts";
import { systemClock, type Ms } from "@/lib/clock";
import { LIGHT, REGIONS, TYPES } from "@/lib/constants/domain";
import { ROUTES, incidentHref } from "@/lib/constants/routes";
import { every, num } from "@/lib/format/number";
import { cap, causeWords, errWord } from "@/lib/format/text";
import { dt, dur } from "@/lib/format/time";
import { consoleStore } from "@/lib/store/consoleStore";
import { ask } from "@/lib/store/dialogStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { ChecksTable } from "./ChecksTable";
import { MonitorStats } from "./MonitorStats";
import { TypeCard } from "./TypeCard";
import { managedByFile, openMonitorForm } from "./MonitorForm";
import {
  CONFIRM,
  DETAIL,
  DETAIL_BEATS,
  DETAIL_CHECKS,
  RANGES,
  TOAST,
  UPTIME_WINDOWS,
  coversMonitor,
  monitorStatus,
  nextWindow,
  policyOfMonitor,
} from "./monitors.copy";

interface DetailData {
  readonly role: Role;
  readonly monitor: Monitor;
  /** The one unresolved incident for this monitor, if there is one. */
  readonly open: Incident | undefined;
  /** The latest five incidents for this monitor, newest first. */
  readonly incidents: readonly Incident[];
  readonly uptimes: readonly (readonly [days: number, uptime: number | null])[];
  readonly checks: readonly Check[];
  readonly beats: readonly Beat[];
  readonly series: ChartSeries | null;
  readonly policyName: string;
  readonly groupName: string;
  readonly window: WindowOccurrence | undefined;
  readonly now: Ms;
  readonly timeZone: string;
}

function DetailSkeleton(): ReactElement {
  return (
    <>
      <Skeleton width="300px" height="34px" />
      <Skeleton height="96px" radius="var(--r4)" />
      <Skeleton height="380px" radius="var(--r4)" />
    </>
  );
}

/** 53 §6 — one monitor, end to end. Unknown id → `VIEWS.missing()`, via the console boundary. */
export function MonitorDetailView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const params = useParams();
  const router = useRouter();
  const raw = params["id"];
  const id = typeof raw === "string" ? raw : "";
  const rev = snap?.rev ?? -1;
  const range = snap?.ui.range ?? "24h";
  const chartRegion = snap?.ui.creg ?? "all";
  const [data, setData] = useState<DetailData | null>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!api || !id) return;
    let live = true;
    void (async () => {
      const now = systemClock.now();
      const timeZone = systemClock.timeZone();
      const found = await api.monitors.get(id);
      if (!live) return;
      if (!found.ok) {
        setGone(true);
        return;
      }
      const m = found.data;
      const [session, incidents, windows, policies, groups, checks, beats, chart] =
        await Promise.all([
          api.session.me(),
          api.incidents.list(),
          api.maintenance.list(),
          api.oncall.policies(),
          api.groups.list(),
          api.monitors.checks({ monitor: id, count: DETAIL_CHECKS }),
          m.type === "cron" ? api.monitors.beats(id, DETAIL_BEATS) : Promise.resolve(null),
          LIGHT.includes(m.type)
            ? api.monitors.chart({ monitor: id, range, region: chartRegion })
            : Promise.resolve(null),
        ]);
      const uptimes = await Promise.all(
        UPTIME_WINDOWS.map(async (days) => {
          const r = await api.monitors.uptime({ monitor: id, days });
          return [days, r.ok ? r.data : null] as const;
        }),
      );
      if (!live || !session.ok) return;

      const mine = incidents.ok ? incidents.data.items.filter((i) => i.monitor === id) : [];
      const policy = policies.ok ? policyOfMonitor(policies.data, m) : undefined;

      setData({
        role: session.data.user.role,
        monitor: m,
        open: mine.find((i) => !i.resolved),
        incidents: mine.slice(0, 5),
        uptimes,
        checks: checks.ok ? checks.data : [],
        beats: beats !== null && beats.ok ? beats.data : [],
        series: chart !== null && chart.ok ? chart.data : null,
        policyName: policy?.name ?? "",
        groupName: groups.ok ? (groups.data.find((g) => g.id === m.group)?.name ?? "") : "",
        window: windows.ok
          ? nextWindow(windows.data.filter((w) => coversMonitor(w, m)))
          : undefined,
        now,
        timeZone,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, id, rev, range, chartRegion]);

  if (gone) notFound();

  // §7.3 — the server render and the first client render both read a null snapshot.
  if (!snap || !data) return <DetailSkeleton />;

  const { role, monitor: m, open, incidents, uptimes, checks, series, now, timeZone } = data;
  const status = monitorStatus(m);
  const probed = m.type !== "cron";
  const fast = LIGHT.includes(m.type);
  const needN = Math.max(m.quorum, Math.floor(m.regions.length / 2) + 1);
  const win = data.window;

  // The newest check per region, taken from the same twelve the table shows.
  const lastBy = new Map<RegionId, Check>();
  for (const c of checks) if (!lastBy.has(c.region)) lastBy.set(c.region, c);

  const pause = (): void => {
    if (!api || !need(role, "member")) return;
    if (m.managed === "code") {
      managedByFile();
      return;
    }
    // Read before the await: the seam hands back the live record, so `m.paused` flips under us.
    const next = !m.paused;
    const name = m.name;
    void (async () => {
      const result = await api.monitors.pause(m.id, next);
      if (!result.ok) return;
      toast(next ? TOAST.paused(name) : TOAST.resumed(name));
    })();
  };

  const remove = (): void => {
    if (!api || !need(role, "member")) return;
    if (m.managed === "code") {
      managedByFile();
      return;
    }
    void (async () => {
      if (!(await ask(CONFIRM.deleteText(m.name), CONFIRM.deleteOk))) return;
      const result = await api.monitors.remove(m.id);
      if (!result.ok) return;
      toast(TOAST.deleted);
      router.push(ROUTES.monitors);
    })();
  };

  // `ACT.rotate` is the one monitor action the source does not put behind `need("member")`.
  const rotate = (): void => {
    if (!api) return;
    void (async () => {
      if (!(await ask(CONFIRM.rotateText, CONFIRM.rotateOk))) return;
      const result = await api.monitors.rotateCheckin(m.id);
      if (!result.ok) return;
      toast(TOAST.rotated);
    })();
  };

  const actions = can(role, "member") ? (
    <>
      <Button small label={m.paused ? DETAIL.resume : DETAIL.pause} onClick={pause} />
      <Button small label={DETAIL.edit} onClick={() => openMonitorForm(api, role, m)} />
      <Button small kind="btn-d" label={DETAIL.remove} onClick={remove} />
    </>
  ) : null;

  const sub = (
    <>
      <Tag status={status} />
      <Chip label={TYPES[m.type][0]} />
      {m.target ? <span className="mono">{m.target}</span> : null}
      {m.group ? <Chip label={data.groupName} /> : null}
      {m.tags.map((t) => (
        <Chip key={t} label={`#${t}`} />
      ))}
      {m.managed === "code" ? <Chip label={DETAIL.managedByFile} icon="code" /> : null}
    </>
  );

  const rules: KeyValueRow[] = [
    [
      DETAIL.ruleEvery,
      every(m.interval) + (probed ? "" : DETAIL.ruleGrace(every(m.spec.grace_s ?? 0))),
    ],
  ];
  if (probed) rules.push([DETAIL.ruleTimeout, DETAIL.ruleSeconds(m.timeout)]);
  if (fast) rules.push([DETAIL.ruleAgreement, DETAIL.ruleHealthy(needN)]);
  if (fast) rules.push([DETAIL.ruleAlertAfter, DETAIL.ruleRounds(m.confirm)]);
  if (m.spec.slow_ms) {
    rules.push([DETAIL.ruleSlow, DETAIL.ruleSlowValue(num(m.spec.slow_ms), m.spec.slow_for ?? 3)]);
  }
  if (m.spec.early_warning) rules.push([DETAIL.ruleEarly, DETAIL.ruleEarlyValue]);
  const policyLink = <Link href={ROUTES.onCallPolicies}>{data.policyName}</Link>;
  rules.push([DETAIL.rulePolicy, policyLink]);
  rules.push([
    DETAIL.ruleMaintenance,
    win === undefined
      ? DETAIL.nonePlanned
      : win.state === "active"
        ? DETAIL.inWindow(dt(win.to, timeZone))
        : DETAIL.nextWindow(dt(win.from, timeZone)),
  ]);

  const regionValue = (c: Check | undefined): string =>
    c === undefined
      ? DETAIL.noResultYet
      : c.ok
        ? `${c.code || "ok"}, ${num(c.total)} ms`
        : errWord(c);

  return (
    <>
      <PageHead
        title={
          <>
            <Dot status={status} /> {m.name}
          </>
        }
        sub={sub}
        actions={actions}
      />

      {open ? (
        <AlertBanner
          href={incidentHref(open.id)}
          tone={open.severity === "warning" ? "warn" : undefined}
          left={
            <>
              <Tag status={open.acked ? "acknowledged" : "open"} />
              <b>{open.id}</b>
              {`${m.name} ${causeWords(open.cause)}. `}
              {DETAIL.openFor}
              <LiveDuration since={open.started} ssr={dur(now - open.started)} />.
            </>
          }
          right={DETAIL.openTheIncident}
        />
      ) : null}

      {m.status === "pending" && !m.paused ? <Note>{DETAIL.pendingNote}</Note> : null}

      <MonitorStats uptimes={uptimes} />

      <div className="cols">
        <Stack>
          {fast && series !== null ? (
            <Card
              title={DETAIL.responseTime}
              action={
                <Row>
                  <Segmented<"all" | RegionId>
                    value={chartRegion}
                    options={[
                      ["all", DETAIL.allRegions],
                      ...m.regions.map((r): readonly ["all" | RegionId, string] => [r, r]),
                    ]}
                    onChange={(value) => consoleStore.setUi({ creg: value })}
                  />
                  <Segmented<RangeKey>
                    value={range}
                    options={RANGES}
                    onChange={(value) => consoleStore.setUi({ range: value })}
                  />
                </Row>
              }
            >
              <div className="bb">
                <Plot series={series} rangeKey={range} />
              </div>
            </Card>
          ) : null}

          {probed ? (
            <Card title={DETAIL.recentChecks}>
              <ChecksTable checks={checks} paused={m.paused} now={now} timeZone={timeZone} />
            </Card>
          ) : null}

          <TypeCard monitor={m} beats={data.beats} timeZone={timeZone} onRotate={rotate} />
        </Stack>

        <Stack>
          {fast ? (
            <Card title={DETAIL.checkedFrom}>
              <div className="bb">
                {m.regions.map((r) => {
                  const c = lastBy.get(r);
                  return (
                    <RegionRow
                      key={r}
                      region={r}
                      value={regionValue(c)}
                      tone={c === undefined ? "" : c.ok ? "ok" : "bad"}
                    >
                      {REGIONS[r]}
                    </RegionRow>
                  );
                })}
                <Note style={{ marginTop: 12 }}>{DETAIL.regionNote}</Note>
              </div>
            </Card>
          ) : null}

          <Card title={DETAIL.judged}>
            <div className="bb">
              <KeyValue rows={rules} />
            </div>
          </Card>

          <Card title={DETAIL.incidents}>
            <Table
              columns={incidentColumns(timeZone)}
              rows={incidents}
              rowKey={(i) => i.id}
              href={(i) => incidentHref(i.id)}
              empty={{ text: DETAIL.noIncidents }}
            />
          </Card>
        </Stack>
      </div>
    </>
  );
}

/** 53 §6.5 (f) — the last five incidents for this monitor. "open" stays lowercase. */
const incidentColumns = (timeZone: string): readonly Column<Incident>[] => [
  {
    header: DETAIL.colIncident,
    cell: (i) => (
      <span className="nm">
        <Dot status={i.resolved ? "up" : i.severity === "warning" ? "degraded" : "down"} />
        <span>
          <b>{i.id}</b>
          <small>{cap(causeWords(i.cause))}</small>
        </span>
      </span>
    ),
  },
  { header: DETAIL.colStarted, cell: (i) => dt(i.started, timeZone) },
  {
    header: DETAIL.colLasted,
    cell: (i) => (i.resolved ? dur(i.resolved - i.started) : DETAIL.stillOpen),
    numeric: true,
  },
];
