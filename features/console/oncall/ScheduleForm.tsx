"use client";

import { useState, type ReactElement } from "react";
import {
  Form,
  type FieldOption,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
} from "@/features/console/kit";
import type { Role, TeamMember } from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { ymd } from "@/lib/format/time";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { ONCALL_COPY } from "./oncall.copy";

const NONE: FormErrorMap = {};

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const list = (values: FormValues, name: string): string[] => {
  const value = values[name];
  if (value === undefined) return [];
  return typeof value === "string" ? [value] : [...value];
};

export interface ScheduleFormProps {
  readonly users: readonly TeamMember[];
  /** `db.me` — the one member checked by default. */
  readonly me: string;
  /** `Intl.DateTimeFormat().resolvedOptions().timeZone`, read in the opening handler. */
  readonly tz: string;
  /** `ymd(new Date())`. */
  readonly today: string;
}

const fieldsOf = (props: ScheduleFormProps): readonly FieldSpec[] => [
  {
    kind: "input",
    name: "name",
    label: ONCALL_COPY.scheduleForm.name,
    value: ONCALL_COPY.scheduleForm.namePreset,
  },
  { kind: "input", name: "tz", label: ONCALL_COPY.scheduleForm.tz, value: props.tz },
  {
    kind: "input",
    name: "start",
    label: ONCALL_COPY.scheduleForm.start,
    type: "date",
    value: props.today,
    width: "half",
  },
  {
    kind: "input",
    name: "handoff",
    label: ONCALL_COPY.scheduleForm.handoff,
    type: "time",
    value: ONCALL_COPY.scheduleForm.handoffPreset,
    width: "half",
  },
  {
    kind: "input",
    name: "days",
    label: ONCALL_COPY.scheduleForm.days,
    type: "number",
    value: ONCALL_COPY.scheduleForm.daysPreset,
    width: "half",
  },
  {
    kind: "checks",
    name: "members",
    label: ONCALL_COPY.scheduleForm.members,
    value: [props.me],
    options: props.users.map((u): FieldOption => [u.id, u.name]),
  },
];

/**
 * 54 §10.2 — "New schedule". `handoff` is submitted as **minutes since local midnight**; every
 * rule (including `isNaN(hm[0])` → "A time like 09:00.") lives behind `oncall.putSchedule`.
 */
export function ScheduleForm(props: ScheduleFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const submit = (values: FormValues): void => {
    if (!api) return;
    const [hours = Number.NaN, minutes = 0] = str(values, "handoff").split(":").map(Number);

    void (async () => {
      const result = await api.oncall.putSchedule({
        name: str(values, "name"),
        tz: str(values, "tz"),
        start: str(values, "start"),
        handoff: hours * 60 + (minutes || 0),
        days: Number(str(values, "days")),
        members: list(values, "members"),
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(ONCALL_COPY.scheduleForm.created, "ok");
    })();
  };

  return (
    <Form
      name="schedule"
      fields={fieldsOf(props)}
      submitLabel={ONCALL_COPY.scheduleForm.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
    />
  );
}

/** `ACT["new-schedule"]` — member only; the denial toast is `need()`'s own. */
export function openScheduleForm(
  role: Role | undefined,
  users: readonly TeamMember[],
  me: string,
): void {
  if (!need(role, "member")) return;
  const tz = systemClock.timeZone();
  openDlg(
    ONCALL_COPY.scheduleForm.title,
    <ScheduleForm users={users} me={me} tz={tz} today={ymd(systemClock.now(), tz)} />,
  );
}
