"use client";

import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";

/**
 * 55 §C.8.2 — `FORMS.group`. Ungated, like the source. The two messages and the case-sensitive
 * duplicate check live in the engine; this form only shows what it returns.
 */
export function GroupForm(): ReactElement {
  const api = useApi();
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    void (async () => {
      const result = await api.groups.create({ name });
      if (!result.ok) {
        setError(result.error.fields?.["gname"] ?? "1 to 100 characters.");
        nameRef.current?.focus();
        return;
      }
      setError("");
      setName("");
      toast("Group added.", "ok");
    })();
  };

  return (
    <div className="bb">
      <form className="row" data-form="group" noValidate onSubmit={submit}>
        <input
          ref={nameRef}
          className="in q"
          name="gname"
          id="grp-n"
          placeholder="Shop"
          aria-label="Group name"
          aria-invalid={error === "" ? undefined : true}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Button type="submit" kind="btn-f" small label="Add group" />
        <span className="errm" data-err="gname" style={{ flex: "1 1 100%" }}>
          {error}
        </span>
      </form>
    </div>
  );
}
