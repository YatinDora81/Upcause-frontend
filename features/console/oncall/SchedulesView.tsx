"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, Button } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import type { Override, Policy, Role, Schedule, Shift, TeamMember } from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { ask } from "@/lib/store/dialogStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { openOverrideForm } from "./OverrideForm";
import { openScheduleForm } from "./ScheduleForm";
import { ScheduleCard } from "./ScheduleCard";
import { ONCALL_COPY } from "./oncall.copy";

interface Shifts {
  readonly current: Shift | null;
  readonly next: readonly Shift[];
}

interface ViewData {
  readonly role: Role;
  readonly me: string;
  readonly users: readonly TeamMember[];
  readonly schedules: readonly Schedule[];
  readonly policies: readonly Policy[];
  readonly shifts: Readonly<Record<string, Shifts>>;
  readonly timeZone: string;
}

/**
 * 54 §10.2 — a policy step still targeting this schedule blocks the delete, and the source
 * warns **before** the confirm. `oncall.deleteSchedule` re-checks and stays the authority; this
 * only restores the order, over the `policies` the view already holds (entry 50's pattern).
 */
const inUse = (policies: readonly Policy[], id: string): boolean =>
  policies.some((p) =>
    p.steps.some((s) => s.targets.some((g) => g.kind === "schedule" && g.id === id)),
  );

/**
 * 54 §10.2 — On-call → Schedules.
 *
 * Every shift comes from `oncall.shiftAt`; the rotation maths is never recomputed here. §7.3:
 * the first client render reads a `null` snapshot, exactly as the server did.
 */
export function SchedulesView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [schedules, policies, members, session] = await Promise.all([
        api.oncall.schedules(),
        api.oncall.policies(),
        api.team.members(),
        api.session.me(),
      ]);
      if (!live || !schedules.ok || !policies.ok || !members.ok || !session.ok) return;

      // §7.2.5 — the clock is read in an effect, never during render.
      const t = systemClock.now();
      const shifts: Record<string, Shifts> = {};
      for (const sc of schedules.data) {
        const at = await api.oncall.shiftAt(sc.id, t);
        const current = at.ok ? at.data : null;
        const next: Shift[] = [];
        // 54 §10.2: four are computed, three are rendered. `+1000` steps past the boundary.
        let p = current?.to ?? t;
        for (let k = 0; k < 4; k++) {
          const step = await api.oncall.shiftAt(sc.id, p + 1000);
          if (!step.ok || step.data === null) break;
          next.push(step.data);
          p = step.data.to;
        }
        shifts[sc.id] = { current, next };
      }
      if (!live) return;

      setData({
        role: session.data.user.role,
        me: session.data.user.id,
        users: members.data,
        schedules: schedules.data,
        policies: policies.data,
        shifts,
        timeZone: systemClock.timeZone(),
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const role = data?.role;

  const newSchedule = (): void => {
    if (!data) return;
    openScheduleForm(role, data.users, data.me);
  };

  const addOverride = (sc: Schedule): void => {
    if (!data) return;
    openOverrideForm(role, sc.id, data.users, data.me);
  };

  const remove = (sc: Schedule): void => {
    if (!api || !data) return;
    if (!need(role, "member")) return;
    if (inUse(data.policies, sc.id)) {
      toast("In use: a policy step still targets this schedule.", "warn");
      return;
    }
    void (async () => {
      const confirmed = await ask(
        ONCALL_COPY.schedules.confirm.text,
        ONCALL_COPY.schedules.confirm.ok,
      );
      if (!confirmed) return;
      const result = await api.oncall.deleteSchedule(sc.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(ONCALL_COPY.schedules.deleted, "ok");
    })();
  };

  /** `ACT["del-override"]` — no confirm and no role check, unlike every other delete here. */
  const removeOverride = (sc: Schedule, o: Override): void => {
    if (!api) return;
    void (async () => {
      const result = await api.oncall.deleteOverride(sc.id, o.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      toast(ONCALL_COPY.schedules.overrideRemoved, "ok");
    })();
  };

  if (!snapshot || data === null) {
    return <Skeleton height="320px" radius="var(--r4)" />;
  }

  const newButton = (
    <Button
      small
      kind="btn-f"
      icon="plus"
      label={ONCALL_COPY.schedules.newSchedule}
      onClick={newSchedule}
    />
  );

  return (
    <>
      {/* 54 §10.1 puts this in `head()`'s top-right. The shared `on-call/layout.tsx` owns
          `PageHead`, is a Server Component and cannot be role-gated, so the action sits at
          the top of the tab body. See deviations.md 2026-12-25 §62. */}
      {can(role, "member") ? (
        <div className="row" style={{ justifyContent: "flex-end" }}>
          {newButton}
        </div>
      ) : null}

      {data.schedules.length === 0 ? (
        <Box as="section">
          <EmptyState
            title={ONCALL_COPY.schedules.empty.title}
            description={ONCALL_COPY.schedules.empty.description}
            // Deliberately NOT role-gated, unlike the maintenance and status-page empty
            // states; `new-schedule` calls `need("member")` itself (54 §10.2).
            action={newButton}
          />
        </Box>
      ) : (
        data.schedules.map((sc) => (
          <ScheduleCard
            key={sc.id}
            schedule={sc}
            current={data.shifts[sc.id]?.current ?? null}
            next={data.shifts[sc.id]?.next ?? []}
            users={data.users}
            timeZone={data.timeZone}
            onAddOverride={addOverride}
            onDelete={remove}
            onRemoveOverride={removeOverride}
          />
        ))
      )}
    </>
  );
}
