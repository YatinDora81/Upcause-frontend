"use client";

import type { ReactElement } from "react";
import { Button } from "@/components/kit";
import { Card, Row } from "@/features/console/kit";
import type { Override, Schedule, Shift, TeamMember } from "@/lib/api/contracts";
import { dt } from "@/lib/format/time";
import { NextShift } from "./NextShift";
import { ONCALL_COPY, personName, rotationLine } from "./oncall.copy";

/** 54 §10.2 — `.rg` is a three-column grid by default; the overrides list overrides it inline. */
const OVERRIDE_GRID = { gridTemplateColumns: "minmax(0,1fr) auto" } as const;

export interface ScheduleCardProps {
  readonly schedule: Schedule;
  readonly current: Shift | null;
  readonly next: readonly Shift[];
  readonly users: readonly TeamMember[];
  readonly timeZone: string;
  readonly onAddOverride: (schedule: Schedule) => void;
  readonly onDelete: (schedule: Schedule) => void;
  readonly onRemoveOverride: (schedule: Schedule, override: Override) => void;
}

/** 54 §10.2 — one card per schedule. */
export function ScheduleCard({
  schedule,
  current,
  next,
  users,
  timeZone,
  onAddOverride,
  onDelete,
  onRemoveOverride,
}: ScheduleCardProps): ReactElement {
  return (
    <Card
      title={schedule.name}
      // Not role-gated in the markup: a viewer sees both, and the actions reject with need().
      action={
        <Row>
          <Button
            small
            label={ONCALL_COPY.schedules.addOverride}
            onClick={() => onAddOverride(schedule)}
          />
          <Button
            small
            kind="btn-d"
            label={ONCALL_COPY.schedules.del}
            onClick={() => onDelete(schedule)}
          />
        </Row>
      }
    >
      <div className="bb stack">
        <NextShift
          current={current}
          next={next}
          days={schedule.days}
          users={users}
          timeZone={timeZone}
        />
        <p className="lab">
          {rotationLine(
            schedule.members.map((id) => personName(id, users)),
            schedule.days,
            schedule.handoff,
            schedule.tz,
          )}
        </p>
        {schedule.overrides.length > 0 ? (
          <div>
            <h3>{ONCALL_COPY.schedules.overridesHeading}</h3>
            {schedule.overrides.map((o) => (
              <div className="rg" style={OVERRIDE_GRID} key={o.id}>
                <span>
                  <b>{personName(o.user, users)}</b>
                  {ONCALL_COPY.schedules.covers}
                  {dt(o.from, timeZone)}
                  {ONCALL_COPY.schedules.to}
                  {dt(o.to, timeZone)}
                </span>
                <Button
                  small
                  kind="btn-d"
                  label={ONCALL_COPY.schedules.remove}
                  onClick={() => onRemoveOverride(schedule, o)}
                />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Card>
  );
}
