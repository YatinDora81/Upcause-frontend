"use client";

import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import type { ApiScope, Role } from "@/lib/api/contracts";
import { consoleStore } from "@/lib/store/consoleStore";
import { need } from "@/lib/store/permissions";
import { useApi } from "@/lib/store/useConsole";
import { KEY_SCOPES } from "./settings.copy";

export interface KeyFormProps {
  /** `me().role` — the actor `need("admin")` is asked about. */
  readonly role: Role | undefined;
}

/**
 * 55 §C.3.3 — `FORMS.key`. Admin-gated. There is **no** success toast: the one-time secret
 * note above the cards is the feedback.
 */
export function KeyForm({ role }: KeyFormProps): ReactElement {
  const api = useApi();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiScope>("read");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!need(role, "admin")) return;
    if (!api) return;
    void (async () => {
      const result = await api.keys.create({ name, scope });
      if (!result.ok) {
        setError(result.error.fields?.["kname"] ?? "Say what will use it.");
        nameRef.current?.focus();
        return;
      }
      setError("");
      // The source's `render()` rebuilds the row, so both controls go back to their defaults.
      setName("");
      setScope("read");
      consoleStore.setUi({ secret: result.data.secret });
    })();
  };

  return (
    <div className="bb">
      <form className="row" data-form="key" noValidate onSubmit={submit}>
        <input
          ref={nameRef}
          className="in q"
          name="kname"
          id="key-n"
          placeholder="What will use it"
          aria-label="Key name"
          aria-invalid={error === "" ? undefined : true}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          className="in sel"
          name="scope"
          aria-label="What it may do"
          value={scope}
          onChange={(e) => setScope(e.target.value as ApiScope)}
        >
          {KEY_SCOPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button type="submit" kind="btn-f" small label="Create key" />
        <span className="errm" data-err="kname" style={{ flex: "1 1 100%" }}>
          {error}
        </span>
      </form>
    </div>
  );
}
