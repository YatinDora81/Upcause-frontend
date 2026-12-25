"use client";

import { useState, type ReactElement } from "react";
import {
  Form,
  Note,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
} from "@/features/console/kit";
import type { IntegrationInput, IntegrationKind, Role } from "@/lib/api/contracts";
import { KIND_LABEL } from "@/lib/constants/channels";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { COPY } from "./integrations.copy";

const NONE: FormErrorMap = {};

const str = (values: FormValues, name: string): string => {
  const value = values[name];
  return typeof value === "string" ? value : "";
};

const isKind = (value: string): value is IntegrationKind => Object.hasOwn(KIND_LABEL, value);

/** 54 §11.1 — `show:"kind=…"` is what hides the five provider-specific fields. */
const FIELDS: readonly FieldSpec[] = [
  {
    kind: "select",
    name: "kind",
    label: COPY.form.kind,
    value: "slack_app",
    options: Object.entries(KIND_LABEL),
  },
  // `iname`, not `name`: the source avoids the clash with `form.elements.name`.
  { kind: "input", name: "iname", label: COPY.form.name, placeholder: COPY.form.namePlaceholder },
  {
    kind: "input",
    name: "token",
    label: COPY.form.token,
    type: "password",
    placeholder: COPY.form.tokenPlaceholder,
    hint: COPY.form.tokenHint,
    showWhen: { field: "kind", in: ["slack_app"] },
  },
  {
    kind: "input",
    name: "channel",
    label: COPY.form.channel,
    placeholder: COPY.form.channelPlaceholder,
    showWhen: { field: "kind", in: ["slack_app"] },
  },
  {
    kind: "input",
    name: "url",
    label: COPY.form.url,
    placeholder: COPY.form.urlPlaceholder,
    showWhen: { field: "kind", in: ["discord", "webhook"] },
  },
  {
    kind: "input",
    name: "secret",
    label: COPY.form.secret,
    type: "password",
    hint: COPY.form.secretHint,
    showWhen: { field: "kind", in: ["webhook"] },
  },
  {
    kind: "input",
    name: "chat_id",
    label: COPY.form.chatId,
    hint: COPY.form.chatIdHint,
    showWhen: { field: "kind", in: ["telegram_chat"] },
  },
];

const readInput = (values: FormValues): IntegrationInput | null => {
  const kind = str(values, "kind");
  if (!isKind(kind)) return null;
  const name = str(values, "iname");
  if (kind === "slack_app") {
    return { kind, name, token: str(values, "token"), channel: str(values, "channel") };
  }
  if (kind === "discord") return { kind, name, url: str(values, "url") };
  if (kind === "webhook") {
    return { kind, name, url: str(values, "url"), secret: str(values, "secret") };
  }
  return { kind, name, chat_id: str(values, "chat_id") };
};

/**
 * 54 §11.1 — "Add an integration". Every rule lives behind `integrations.create`, so the form
 * submits the whole document and renders the field map the seam hands back.
 */
export function IntegrationForm(): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const submit = (values: FormValues): void => {
    const input = readInput(values);
    if (!api || input === null) return;
    void (async () => {
      const result = await api.integrations.create(input);
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      closeDlg();
      toast(COPY.toast.added, "ok");
    })();
  };

  return (
    <Form
      name="integration"
      fields={FIELDS}
      submitLabel={COPY.form.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
      extra={<Note>{COPY.form.sealed}</Note>}
    />
  );
}

/** `ACT["new-integration"]` — admin only, and the denial toast is `need()`'s own. */
export function openIntegrationForm(role: Role | undefined): void {
  if (need(role, "admin")) openDlg(COPY.form.title, <IntegrationForm />);
}
