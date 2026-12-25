"use client";

import { useEffect, useState, type CSSProperties, type ReactElement } from "react";
import type { Report, ReportIncidentRow, ReportPreview, Role } from "@/lib/api/contracts";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/kit";
import { Card, Table, type Column } from "@/features/console/kit";
import { systemClock } from "@/lib/clock";
import { pct } from "@/lib/format/number";
import { dt, dur } from "@/lib/format/time";
import { can, openDlg, toast, useApi, useConsole } from "@/lib/store";
import { openReportForm } from "./ReportForm";
import { sendAtLabel } from "./insights-math";
import { REPORTS } from "./insights.copy";

/** The source writes this one-off alignment inline; the frozen CSS has no class for it. */
const END: CSSProperties = { justifyContent: "flex-end" };
const PREVIEW_NOTE: CSSProperties = { marginTop: "12px" };

interface ViewData {
  readonly role: Role;
  readonly email: string;
  readonly reports: readonly Report[];
  readonly timeZone: string;
}

/**
 * 55 §A.5.7 — the mail body. Its incident window is deliberately NOT the Insights one: the seam
 * filters `started > t - days*DAY` with a strict `>`, no upper bound, and **no** quiet filter,
 * while Overview and Trends use a half-open `[from, to)` that drops quiet incidents.
 * Architecture §10.3 item 8 — reproduced, not unified.
 */
function ReportPreviewBody({
  preview,
  timeZone,
}: {
  readonly preview: ReportPreview;
  readonly timeZone: string;
}): ReactElement {
  const columns: readonly Column<ReportIncidentRow>[] = [
    { header: REPORTS.colIncident, cell: (i) => i.name },
    { header: REPORTS.colStarted, cell: (i) => dt(i.started, timeZone) },
    {
      header: REPORTS.colLasted,
      cell: (i) => (i.lasted === null ? REPORTS.open : dur(i.lasted)),
      numeric: true,
    },
  ];

  return (
    <>
      <p className="lede2">
        {REPORTS.previewLede(preview.days)}
        <b>{pct(preview.uptime, 3)}</b>
        {REPORTS.previewUptime}
        <b>{preview.incidents.length}</b>
        {REPORTS.previewIncidents(preview.incidents.length)}
        <b>{dur(preview.downtime)}</b>
        {REPORTS.previewDowntime}
      </p>
      <Table
        columns={columns}
        rows={preview.incidents}
        rowKey={(i) => i.id}
        empty={{ text: REPORTS.previewEmpty }}
      />
      <p className="lab" style={PREVIEW_NOTE}>
        {REPORTS.previewFootnote}
      </p>
    </>
  );
}

function ReportsSkeleton(): ReactElement {
  return <Skeleton label="Loading scheduled reports" height="260px" radius="var(--r4)" />;
}

/**
 * 55 §A.5 — Insights → Reports.
 *
 * The "New report" button lives in the empty state until there is a row, and only then moves
 * below the card — and the footer variant is the plain outlined button, not `btn-f`.
 */
export function ReportsView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    const read = (): void => {
      // §7.2.5 — the machine's zone is read in an effect, never during render.
      const timeZone = systemClock.timeZone();
      void (async () => {
        const [reports, session] = await Promise.all([api.reports.list(), api.session.me()]);
        if (!live || !reports.ok || !session.ok) return;
        setData({
          role: session.data.user.role,
          email: session.data.user.email,
          reports: reports.data,
          timeZone,
        });
      })();
    };
    read();
    const stop = api.subscribe(read);
    return () => {
      live = false;
      stop();
    };
  }, [api]);

  // §7.3 — the server render and the first client render both land here.
  if (!snap || !api || !data) return <ReportsSkeleton />;

  const preview = (r: Report): void => {
    void (async () => {
      const result = await api.reports.preview(r.id);
      if (!result.ok) return;
      openDlg(
        REPORTS.previewTitle(result.data.cadence),
        <ReportPreviewBody preview={result.data} timeZone={data.timeZone} />,
        { wide: true },
      );
    })();
  };

  // 55 §A.5.6 — no confirm and no `need()`: the handler is ungated, only the button is gated.
  // Architecture §10.3 item 8.
  const remove = (r: Report): void => {
    void api.reports.remove(r.id).then((result) => {
      if (result.ok) toast(REPORTS.deleted, "ok");
    });
  };

  const admin = can(data.role, "admin");
  const newButton = (kind: "btn-f" | undefined): ReactElement => (
    <Button
      small
      kind={kind}
      icon="plus"
      label={REPORTS.newReport}
      onClick={() => openReportForm(data.role, data.email)}
    />
  );

  const columns: readonly Column<Report>[] = [
    {
      header: REPORTS.colSends,
      cell: (r) => (
        <>
          <b>{r.cadence === "weekly" ? REPORTS.weekly : REPORTS.monthly}</b>
          {REPORTS.at}
          {sendAtLabel(r.send_at)}
        </>
      ),
    },
    { header: REPORTS.colTimezone, cell: (r) => r.tz, className: "hide-s" },
    { header: REPORTS.colTo, cell: (r) => r.recipients.join(", ") },
    {
      header: REPORTS.colLastSent,
      cell: (r) => (r.last ? dt(r.last, data.timeZone) : REPORTS.neverSent),
      className: "hide-s",
    },
    {
      header: "",
      cell: (r) => (
        <div className="row" style={END}>
          <Button small label={REPORTS.preview} onClick={() => preview(r)} />
          {admin ? (
            <Button small kind="btn-d" label={REPORTS.delete} onClick={() => remove(r)} />
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <>
      <Card title={REPORTS.title}>
        <Table
          columns={columns}
          rows={data.reports}
          rowKey={(r) => r.id}
          empty={{
            title: REPORTS.emptyTitle,
            description: REPORTS.emptyText,
            action: admin ? newButton("btn-f") : undefined,
          }}
        />
      </Card>
      {admin && data.reports.length > 0 ? newButton(undefined) : null}
    </>
  );
}
