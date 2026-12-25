"use client";

import { useState, type ReactElement } from "react";
import {
  Form,
  type FieldOption,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
} from "@/features/console/kit";
import type { Role, UpdateState } from "@/lib/api/contracts";
import { cap } from "@/lib/format/text";
import { closeDlg, need, openDlg, toast, useApi } from "@/lib/store";
import { COPY, UPDATE_INCIDENTS, UPDATE_STATES } from "./status-pages.copy";

const NONE: FormErrorMap = {};

/** The incident id/name pairs the "About incident" select is built from. */
export interface UpdateIncident {
  readonly id: string;
  readonly name: string;
}

export interface UpdateFormProps {
  readonly pageId: string;
  /** Already newest-first; the select takes the first eight. */
  readonly incidents: readonly UpdateIncident[];
}

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const isState = (value: string): value is UpdateState =>
  (UPDATE_STATES as readonly string[]).includes(value);

/**
 * 54 §12.1 — "Post an update". The body rule ("1 to 5000 characters.") is the seam's; the
 * title is optional and the incident link may be `""`.
 */
export function UpdateForm({ pageId, incidents }: UpdateFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const incidentOptions: readonly FieldOption[] = [
    ["", COPY.update.noIncident],
    ...incidents
      .slice(0, UPDATE_INCIDENTS)
      .map((i): FieldOption => [i.id, COPY.update.incidentOption(i.id, i.name)]),
  ];

  const fields: readonly FieldSpec[] = [
    {
      kind: "select",
      name: "state",
      label: COPY.update.state,
      options: UPDATE_STATES.map((s): FieldOption => [s, cap(s)]),
      value: "investigating",
      width: "half",
    },
    {
      kind: "select",
      name: "inc",
      label: COPY.update.incident,
      options: incidentOptions,
      // No call site passes `data-x`, so nothing is preselected and "None" wins (54 §12.1).
      width: "half",
    },
    {
      kind: "input",
      name: "title",
      label: COPY.update.titleField,
      placeholder: COPY.update.titlePlaceholder,
    },
    {
      kind: "textarea",
      name: "body",
      label: COPY.update.body,
      placeholder: COPY.update.bodyPlaceholder,
    },
  ];

  const submit = (values: FormValues): void => {
    if (!api) return;
    const raw = str(values, "state");
    void (async () => {
      const result = await api.statusPages.postUpdate(pageId, {
        state: isState(raw) ? raw : "investigating",
        title: str(values, "title"),
        body: str(values, "body"),
        inc: str(values, "inc"),
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(COPY.update.posted(result.data.subscribers), "ok");
    })();
  };

  return (
    <Form
      name="update"
      fields={fields}
      submitLabel={COPY.update.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
      extra={<input type="hidden" name="id" value={pageId} readOnly />}
    />
  );
}

/** `ACT["new-update"]` — member+, opened wide. */
export function openUpdateForm(
  role: Role | undefined,
  pageId: string,
  incidents: readonly UpdateIncident[],
): void {
  if (!need(role, "member")) return;
  openDlg(COPY.update.title, <UpdateForm pageId={pageId} incidents={incidents} />, { wide: true });
}
