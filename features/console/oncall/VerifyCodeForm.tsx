"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { dropCode } from "./ContactForms";
import { ONCALL_COPY } from "./oncall.copy";

export interface VerifyCodeFormProps {
  readonly contactId: string;
}

/**
 * 54 §10.4 — the inline verify form that replaces the State cell while a code is outstanding.
 *
 * The attempt counter lives behind the seam with the code itself; the fifth wrong try answers
 * `rate_limited`, which burns the code and drops the form back to "Send me a code".
 */
export function VerifyCodeForm({ contactId }: VerifyCodeFormProps): ReactElement {
  const api = useApi();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    void (async () => {
      const result = await api.oncall.verifyContact(contactId, code);
      if (!result.ok) {
        if (result.error.code === "rate_limited") {
          dropCode(contactId);
          toast(result.error.message, "bad");
          return;
        }
        // "That is not the code. 4 tries left." — and "1 tries left." at the fourth, as written.
        setError(result.error.fields?.["code"] ?? result.error.message);
        return;
      }
      dropCode(contactId);
      toast(ONCALL_COPY.contacts.verified, "ok");
    })();
  };

  const errorId = `vc-${contactId}-err`;

  return (
    <form className="row" data-form="verify" noValidate onSubmit={submit}>
      <input type="hidden" name="id" value={contactId} readOnly />
      <input
        className="in sm6"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder={ONCALL_COPY.contacts.codePlaceholder}
        aria-label={ONCALL_COPY.contacts.codeLabel}
        aria-invalid={error === "" ? undefined : true}
        aria-describedby={errorId}
        value={code}
        onChange={(event) => setCode(event.target.value)}
      />
      <Button type="submit" kind="btn-f" small label={ONCALL_COPY.contacts.verify} />
      <span className="errm" id={errorId} data-err="code">
        {error}
      </span>
    </form>
  );
}
