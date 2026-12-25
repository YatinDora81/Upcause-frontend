"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import {
  Field,
  readFormValues,
  specValue,
  useFormErrors,
  type FieldSpec,
  type FormValue,
  type FormValues,
} from "@/features/console/kit";
import type { Role, SsoConnection } from "@/lib/api/contracts";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { SSO_ENFORCED_LABEL } from "./settings.copy";

export interface SsoFormProps {
  /** `db.sso || {}` — the stored connection, never including the secret. */
  readonly connection: SsoConnection | null;
  /** `plan().sso`. False disables the submit and adds the source's inline `opacity:.5`. */
  readonly enabled: boolean;
  readonly role: Role | undefined;
}

const text = (v: FormValue | undefined): string => (typeof v === "string" ? v : "");
const list = (v: FormValue | undefined): readonly string[] =>
  typeof v === "string" ? [v] : (v ?? []);

/** 55 §C.5.2 — the five fields, in DOM order. */
const specsFor = (c: SsoConnection | null): readonly FieldSpec[] => [
  {
    kind: "input",
    name: "issuer",
    label: "Issuer",
    value: c?.issuer ?? "",
    placeholder: "https://login.example.com",
  },
  {
    kind: "input",
    name: "client_id",
    label: "Client id",
    value: c?.client_id ?? "",
    width: "half",
  },
  {
    kind: "input",
    name: "client_secret",
    label: "Client secret",
    type: "password",
    // The stored secret is never echoed back; the placeholder is the only hint it exists.
    placeholder: c?.issuer ? "Leave empty to keep the stored one" : "",
    width: "half",
  },
  {
    kind: "input",
    name: "domains",
    label: "Email domains that may sign in",
    value: (c?.domains ?? []).join(", "),
    placeholder: "example.com",
  },
  {
    kind: "checks",
    name: "enforced",
    label: "Passwords",
    options: [["1", SSO_ENFORCED_LABEL]],
    value: c?.enforced ? ["1"] : [],
  },
];

/**
 * 55 §C.5.3 — `FORMS.sso`. Owner-only, every error reported together, and `client_secret`
 * accepted and discarded. The kit's `Form` is not used here: this one has a single-button
 * `.fa` with no Cancel, and the submit is disabled when the plan has no SSO.
 */
export function SsoForm({ connection, enabled, role }: SsoFormProps): ReactElement {
  const api = useApi();
  const specs = specsFor(connection);
  const { errors, setErrors, focusFirst, formRef } = useFormErrors();
  const [values, setValues] = useState<FormValues>(() =>
    Object.fromEntries(specs.map((spec) => [spec.name, specValue(spec)])),
  );

  const change = (name: string, next: FormValue): void =>
    setValues((prev) => ({ ...prev, [name]: next }));

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!need(role, "owner")) return;
    if (!api) return;
    const v = readFormValues(event.currentTarget);
    void (async () => {
      const result = await api.sso.put({
        issuer: text(v["issuer"]),
        client_id: text(v["client_id"]),
        client_secret: text(v["client_secret"]),
        domains: text(v["domains"]).split(","),
        enforced: list(v["enforced"]).length > 0,
      });
      if (!result.ok) {
        const fields = result.error.fields ?? {};
        setErrors(fields);
        focusFirst(fields);
        return;
      }
      setErrors({});
      toast("Connection saved.", "ok");
    })();
  };

  return (
    <div className="bb">
      <form ref={formRef} className="f" data-form="sso" noValidate onSubmit={submit}>
        {specs.map((spec) => (
          <Field
            key={spec.name}
            spec={spec}
            value={values[spec.name] ?? specValue(spec)}
            error={errors[spec.name] ?? ""}
            onChange={change}
          />
        ))}
        <p className="errm" data-err="_" role="alert">
          {errors["_"] ?? ""}
        </p>
        <div className="fa">
          {/* 55 §C.5.2 — the source's own `disabled` plus inline `opacity:.5`. */}
          <Button
            type="submit"
            kind="btn-f"
            label="Save connection"
            disabled={!enabled}
            style={enabled ? undefined : { opacity: 0.5 }}
          />
        </div>
      </form>
    </div>
  );
}
