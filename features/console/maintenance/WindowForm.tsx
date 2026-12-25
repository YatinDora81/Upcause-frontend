"use client";

import { useState, type ReactElement } from "react";
import {
  Form,
  type FieldOption,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
} from "@/features/console/kit";
import type {
  Group,
  MaintenanceRepeat,
  MaintenanceScope,
  Monitor,
  Ms,
  Role,
} from "@/lib/api/contracts";
import { systemClock } from "@/lib/clock";
import { DAY, HOUR, MIN, hms, ymd } from "@/lib/format/time";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { MAINTENANCE_COPY, REPEAT_OPTIONS, SCOPE_OPTIONS } from "./maintenance.copy";

const NONE: FormErrorMap = {};

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const isScope = (v: string): v is MaintenanceScope =>
  v === "all" || v === "group" || v === "tag" || v === "monitor";

const isRepeat = (v: string): v is MaintenanceRepeat =>
  v === "none" || v === "daily" || v === "weekly" || v === "monthly";

/**
 * 54 §11.2 — `t.setMinutes(0, 0, 0)`. Flooring the epoch to the hour is not the same thing in a
 * zone whose offset is `:30` or `:45`, so the minutes and seconds are read off the wall clock.
 */
const onTheHour = (at: Ms, timeZone: string): Ms => {
  const [, minute = "0", second = "0"] = hms(at, timeZone).split(":");
  return at - (Number(minute) * MIN + Number(second) * 1000 + (at % 1000));
};

/** 54 §11.2 — `loc(d)`: the `datetime-local` value for a local wall-clock hour. */
const localValue = (at: Ms, timeZone: string): string =>
  `${ymd(at, timeZone)}T${hms(at, timeZone).slice(0, 2)}:00`;

export interface WindowFormProps {
  readonly groups: readonly FieldOption[];
  readonly tags: readonly FieldOption[];
  readonly monitors: readonly FieldOption[];
  /** Tomorrow, on the hour, as a `datetime-local` value. */
  readonly from: string;
  /** One hour after `from`. */
  readonly to: string;
}

/** 54 §11.2 — the eight fields, in DOM order. `show:` hides the three scope pickers. */
const fieldsOf = (props: WindowFormProps): readonly FieldSpec[] => [
  {
    kind: "select",
    name: "scope",
    label: MAINTENANCE_COPY.labels.scope,
    value: "all",
    options: SCOPE_OPTIONS,
  },
  {
    kind: "select",
    name: "g",
    label: MAINTENANCE_COPY.labels.group,
    options: props.groups,
    showWhen: { field: "scope", in: ["group"] },
  },
  {
    kind: "select",
    name: "t",
    label: MAINTENANCE_COPY.labels.tag,
    options: props.tags,
    showWhen: { field: "scope", in: ["tag"] },
  },
  {
    kind: "select",
    name: "m",
    label: MAINTENANCE_COPY.labels.monitor,
    options: props.monitors,
    showWhen: { field: "scope", in: ["monitor"] },
  },
  {
    kind: "input",
    name: "from",
    label: MAINTENANCE_COPY.labels.from,
    type: "datetime-local",
    value: props.from,
    width: "half",
  },
  {
    kind: "input",
    name: "to",
    label: MAINTENANCE_COPY.labels.to,
    type: "datetime-local",
    value: props.to,
    width: "half",
  },
  {
    kind: "select",
    name: "repeat",
    label: MAINTENANCE_COPY.labels.repeat,
    value: "none",
    options: REPEAT_OPTIONS,
  },
  {
    kind: "input",
    name: "note",
    label: MAINTENANCE_COPY.labels.note,
    placeholder: MAINTENANCE_COPY.notePlaceholder,
  },
];

/**
 * 54 §11.2 — "New maintenance window". The two rules (`to` after `from` and at most seven days,
 * and "there is nothing of that kind to pick yet") live behind `maintenance.create`, so the form
 * submits the whole document and renders the field map the seam hands back.
 */
export function WindowForm(props: WindowFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const submit = (values: FormValues): void => {
    if (!api) return;
    const scope = str(values, "scope");
    const repeat = str(values, "repeat");
    if (!isScope(scope) || !isRepeat(repeat)) return;
    // `{ group: v.g, tag: v.t, monitor: v.m }[v.scope] || ""` — a hidden picker still submits.
    const sid =
      scope === "group"
        ? str(values, "g")
        : scope === "tag"
          ? str(values, "t")
          : scope === "monitor"
            ? str(values, "m")
            : "";

    void (async () => {
      const result = await api.maintenance.create({
        scope,
        sid,
        from: new Date(str(values, "from")).getTime(),
        to: new Date(str(values, "to")).getTime(),
        repeat,
        tz: systemClock.timeZone(),
        note: str(values, "note"),
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(MAINTENANCE_COPY.created, "ok");
    })();
  };

  return (
    <Form
      name="window"
      fields={fieldsOf(props)}
      submitLabel={MAINTENANCE_COPY.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
    />
  );
}

export interface WindowFormLists {
  readonly groups: readonly Group[];
  readonly monitors: readonly Monitor[];
}

/** `ACT["new-window"]` — member only; the two default instants are read in the handler (§7.2.5). */
export function openWindowForm(role: Role | undefined, lists: WindowFormLists): void {
  if (!need(role, "member")) return;
  const timeZone = systemClock.timeZone();
  const start = onTheHour(systemClock.now() + DAY, timeZone);
  const tags = [...new Set(lists.monitors.flatMap((m) => m.tags))];

  openDlg(
    MAINTENANCE_COPY.dialogTitle,
    <WindowForm
      groups={lists.groups.map((g): FieldOption => [g.id, g.name])}
      tags={tags.map((t): FieldOption => [t, "#" + t])}
      monitors={lists.monitors.map((m): FieldOption => [m.id, m.name])}
      from={localValue(start, timeZone)}
      to={localValue(start + HOUR, timeZone)}
    />,
  );
}
