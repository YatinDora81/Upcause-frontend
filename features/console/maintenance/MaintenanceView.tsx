"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, Button, Tag } from "@/components/kit";
import { PageHead, Table, type Column } from "@/features/console/kit";
import type { Group, Monitor, Role, WindowOccurrence } from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { dt, hms } from "@/lib/format/time";
import { can } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { MAINTENANCE_COPY, repeatText, scopeText, stateText, stateTone } from "./maintenance.copy";
import { openWindowForm } from "./WindowForm";

interface ViewData {
  readonly role: Role;
  /** Already advanced by `winNow` behind the seam — the view never steps a repeat itself. */
  readonly windows: readonly WindowOccurrence[];
  readonly groups: readonly Group[];
  readonly monitors: readonly Monitor[];
  readonly timeZone: string;
}

/**
 * 54 §11.2 — Maintenance.
 *
 * §7.3: the first client render reads a `null` snapshot, exactly as the server did, so the
 * skeleton below is the prerendered body and hydration cannot mismatch.
 */
export function MaintenanceView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [windows, groups, monitors, session] = await Promise.all([
        api.maintenance.list(),
        api.groups.list(),
        api.monitors.list(),
        api.session.me(),
      ]);
      if (!live || !windows.ok || !groups.ok || !monitors.ok || !session.ok) return;
      setData({
        role: session.data.user.role,
        windows: windows.data,
        groups: groups.data,
        monitors: monitors.data.items,
        // §7.2.5 — the clock is read in an effect, never during render.
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const role = data?.role;
  const member = can(role, "member");

  const newWindow = (): void => {
    if (!data) return;
    openWindowForm(role, { groups: data.groups, monitors: data.monitors });
  };

  /** `ACT["del-window"]` — no confirm and no role check, unlike every other destructive
   *  action in this range (54 §11.2). Only the button is member-gated. */
  const remove = (w: WindowOccurrence): void => {
    if (!api) return;
    void (async () => {
      const result = await api.maintenance.remove(w.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(MAINTENANCE_COPY.deleted, "ok");
    })();
  };

  const newButton = (
    <Button small kind="btn-f" icon="plus" label={MAINTENANCE_COPY.newWindow} onClick={newWindow} />
  );

  const columns: readonly Column<WindowOccurrence>[] = [
    {
      header: MAINTENANCE_COPY.columns.covers,
      cell: (w) => (
        <>
          <b>{scopeText(w, data?.groups ?? [], data?.monitors ?? [])}</b>
          {w.note ? (
            <>
              <br />
              <span className="lab">{w.note}</span>
            </>
          ) : null}
        </>
      ),
    },
    {
      header: MAINTENANCE_COPY.columns.when,
      cell: (w) =>
        `${dt(w.from, data?.timeZone ?? "UTC")} to ${hms(w.to, data?.timeZone ?? "UTC").slice(0, 5)}`,
    },
    {
      header: MAINTENANCE_COPY.columns.repeats,
      cell: (w) => repeatText(w.repeat),
      className: "hide-s",
    },
    { header: MAINTENANCE_COPY.columns.timezone, cell: (w) => w.tz, className: "hide-s" },
    {
      header: MAINTENANCE_COPY.columns.state,
      cell: (w) => <Tag status={stateTone(w.state)} text={stateText(w.state)} />,
    },
    {
      header: MAINTENANCE_COPY.columns.actions,
      cell: (w) =>
        member ? (
          <Button small kind="btn-d" label={MAINTENANCE_COPY.remove} onClick={() => remove(w)} />
        ) : null,
    },
  ];

  return (
    <>
      <PageHead
        title={MAINTENANCE_COPY.title}
        sub={MAINTENANCE_COPY.lede}
        actions={member ? newButton : null}
      />
      {!snapshot || data === null ? (
        <Skeleton height="320px" radius="var(--r4)" />
      ) : (
        <Box as="section">
          <Table
            columns={columns}
            rows={data.windows}
            rowKey={(w) => w.id}
            empty={{
              title: MAINTENANCE_COPY.empty.title,
              description: MAINTENANCE_COPY.empty.description,
              action: member ? newButton : undefined,
            }}
          />
        </Box>
      )}
    </>
  );
}
