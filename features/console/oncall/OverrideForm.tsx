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

export interface OverrideFormProps {
  readonly scheduleId: string;
  readonly users: readonly TeamMember[];
  readonly me: string;
}

const fieldsOf = (props: OverrideFormProps): readonly FieldSpec[] => [
  {
    kind: "select",
    name: "user",
    label: ONCALL_COPY.overrideForm.user,
    value: props.me,
    options: props.users.map((u): FieldOption => [u.id, u.name]),
  },
  {
    kind: "input",
    name: "from",
    label: ONCALL_COPY.overrideForm.from,
    type: "datetime-local",
    width: "half",
  },
  {
    kind: "input",
    name: "to",
    label: ONCALL_COPY.overrideForm.to,
    type: "datetime-local",
    width: "half",
  },
];

/**
 * 54 §10.2 — "Add an override". The one rule is behind `oncall.addOverride`, which attaches its
 * message to **`to`** even when `from` is the bad value.
 */
export function OverrideForm(props: OverrideFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const submit = (values: FormValues): void => {
    if (!api) return;
    void (async () => {
      const result = await api.oncall.addOverride(props.scheduleId, {
        user: str(values, "user"),
        from: new Date(str(values, "from")).getTime(),
        to: new Date(str(values, "to")).getTime(),
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(ONCALL_COPY.overrideForm.added, "ok");
    })();
  };

  return (
    <Form
      name="override"
      fields={fieldsOf(props)}
      submitLabel={ONCALL_COPY.overrideForm.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
      // The source carries the schedule id through a hidden input; kept for DOM parity.
      extra={<input type="hidden" name="id" value={props.scheduleId} readOnly />}
    />
  );
}

/** `ACT["new-override"]` — member only. */
export function openOverrideForm(
  role: Role | undefined,
  scheduleId: string,
  users: readonly TeamMember[],
  me: string,
): void {
  if (!need(role, "member")) return;
  openDlg(
    ONCALL_COPY.overrideForm.title,
    <OverrideForm scheduleId={scheduleId} users={users} me={me} />,
  );
}
