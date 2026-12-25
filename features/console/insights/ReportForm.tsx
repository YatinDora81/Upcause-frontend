"use client";

import { useState, type ReactElement } from "react";
import type { ReportCadence, Role } from "@/lib/api/contracts";
import { Form, type FieldSpec, type FormErrorMap, type FormValues } from "@/features/console/kit";
import { systemClock } from "@/lib/clock";
import { closeDlg, need, openDlg, toast, useApi } from "@/lib/store";
import { parseSendAt, splitRecipients } from "./insights-math";
import { REPORTS } from "./insights.copy";

const NONE: FormErrorMap = {};

export interface ReportFormProps {
  /** `me().email` — the default recipient (55 §A.5.4). */
  readonly email: string;
}

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

/**
 * 55 §A.5.4–5 — the `report` form, opened by `new-report` and committed through
 * `reports.create` (`POST /v1/reports`).
 *
 * The "1 to 20 email addresses." rule is the seam's, not the view's: the loose
 * `/^\S+@\S+\.\S+$/` regex and the count live behind it, and the returned `fields` map drives
 * the `.errm` slot. The timezone is `Intl`'s, which is why this is a client component.
 */
export function ReportForm({ email }: ReportFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const fields: readonly FieldSpec[] = [
    {
      kind: "select",
      name: "cadence",
      label: REPORTS.fieldCadence,
      options: [
        ["weekly", REPORTS.cadenceWeekly],
        ["monthly", REPORTS.cadenceMonthly],
      ],
      value: "weekly",
      width: "half",
    },
    {
      kind: "input",
      name: "at",
      label: REPORTS.fieldAt,
      type: "time",
      value: "09:00",
      width: "half",
    },
    {
      kind: "input",
      name: "to",
      label: REPORTS.fieldTo,
      value: email,
      hint: REPORTS.recipientsHint,
    },
  ];

  const submit = (values: FormValues): void => {
    if (!api) return;
    const cadence: ReportCadence = str(values, "cadence") === "monthly" ? "monthly" : "weekly";
    void (async () => {
      const result = await api.reports.create({
        cadence,
        tz: systemClock.timeZone(),
        send_at: parseSendAt(str(values, "at")),
        recipients: splitRecipients(str(values, "to")),
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      // 52 §1.17 `done()` — close, then the "ok" toast. The audit row is the seam's.
      closeDlg();
      toast(REPORTS.scheduled, "ok");
    })();
  };

  return (
    <Form
      name="report"
      fields={fields}
      submitLabel={REPORTS.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
    />
  );
}

/** `ACT["new-report"]` — admin only, and the denial toast is `need()`'s own (55 §A.5.4). */
export function openReportForm(role: Role | undefined, email: string): void {
  if (need(role, "admin")) openDlg(REPORTS.dialogTitle, <ReportForm email={email} />);
}
