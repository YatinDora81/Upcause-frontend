"use client";

import { useState, type ReactElement } from "react";
import { Button } from "@/components/kit";
import {
  Form,
  KeyValue,
  type FieldSpec,
  type FormErrorMap,
  type FormValues,
  type KeyValueRow,
} from "@/features/console/kit";
import type { Role } from "@/lib/api/contracts";
import { closeDlg, need, openDlg, toast, useApi } from "@/lib/store";
import { COPY } from "./status-pages.copy";

const NONE: FormErrorMap = {};

const FIELDS: readonly FieldSpec[] = [
  {
    kind: "input",
    name: "host",
    label: COPY.domain.host,
    placeholder: COPY.domain.hostPlaceholder,
  },
];

export interface DnsRecordProps {
  readonly host: string;
  readonly token: string;
}

/**
 * 54 §12.1 — the second dialog, "Create this DNS record". It replaces the add-domain dialog
 * rather than stacking on it: one dialog is open at a time (52 §1.21).
 */
export function DnsRecord({ host, token }: DnsRecordProps): ReactElement {
  const recordName = <code>{COPY.domain.recordName(host)}</code>;
  const recordValue = <code>{token}</code>;
  const rows: readonly KeyValueRow[] = [
    [COPY.domain.type, COPY.domain.typeValue],
    [COPY.domain.name, recordName],
    [COPY.domain.value, recordValue],
  ];

  // 52 §4.5 `ACT.copy` — the `try/catch` cannot catch a rejected `writeText`, only a missing
  // `navigator.clipboard`. The quirk is kept so the fallback toast fires where it fired before.
  const copy = (): void => {
    try {
      void navigator.clipboard.writeText(token);
      toast("Copied.", "ok");
    } catch {
      toast("Copy it by hand: your browser blocked the clipboard.");
    }
  };

  return (
    <>
      <p className="lede2">{COPY.domain.dnsLede}</p>
      <KeyValue rows={rows} />
      <div className="fa">
        <Button small icon="copy" label={COPY.domain.copy} onClick={copy} />
        <Button small kind="btn-t" label={COPY.domain.done} onClick={closeDlg} />
      </div>
    </>
  );
}

export interface DomainFormProps {
  readonly pageId: string;
}

/**
 * 54 §12.1 — "Use your own domain". The plan gate ("A status page on your own domain needs the
 * pro plan.") arrives as the form-level `_` key, so it lands in the `.errm[data-err="_"]` slot
 * exactly as `fail(f, { _: … })` did.
 */
export function DomainForm({ pageId }: DomainFormProps): ReactElement {
  const api = useApi();
  const [errors, setErrors] = useState<FormErrorMap>(NONE);

  const submit = (values: FormValues): void => {
    if (!api) return;
    const raw = values["host"];
    void (async () => {
      const result = await api.statusPages.addDomain(pageId, {
        host: typeof raw === "string" ? raw : "",
      });
      if (!result.ok) {
        setErrors(result.error.fields ?? { _: result.error.message });
        return;
      }
      const added = result.data.domains[result.data.domains.length - 1];
      if (!added) {
        closeDlg();
        return;
      }
      openDlg(COPY.domain.dnsTitle, <DnsRecord host={added.host} token={added.token} />);
    })();
  };

  return (
    <Form
      name="domain"
      fields={FIELDS}
      submitLabel={COPY.domain.submit}
      errors={errors}
      onSubmit={submit}
      onCancel={closeDlg}
      extra={<input type="hidden" name="id" value={pageId} readOnly />}
    />
  );
}

/** `ACT["new-domain"]` — admin only, and the denial toast is `need()`'s own. */
export function openDomainForm(role: Role | undefined, pageId: string): void {
  if (need(role, "admin")) openDlg(COPY.domain.title, <DomainForm pageId={pageId} />);
}
