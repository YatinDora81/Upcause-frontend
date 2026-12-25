"use client";

import { useRef, useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import type { Role } from "@/lib/api/contracts";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { INVITE_ROLES, INVITE_ROLE_DEFAULT } from "./settings.copy";

/**
 * 55 §C.2.5 — `FORMS["invite-member"]`. No member row is created: the invitation is sent and
 * audited. The handler carries no permission gate — the whole card is admin-only markup.
 */
export function InviteForm(): ReactElement {
  const api = useApi();
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Exclude<Role, "owner">>(INVITE_ROLE_DEFAULT);
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    const sent = email.trim();
    void (async () => {
      const result = await api.team.invite({ email, role });
      if (!result.ok) {
        setError(result.error.fields?.["email"] ?? "That is not an email address.");
        emailRef.current?.focus();
        return;
      }
      setError("");
      // The source's `render()` rebuilds the row from scratch, so both controls go back to
      // their defaults after a successful send.
      setEmail("");
      setRole(INVITE_ROLE_DEFAULT);
      toast(`Invitation sent to ${sent}.`, "ok");
    })();
  };

  return (
    <div className="bb">
      <form className="row" data-form="invite-member" noValidate onSubmit={submit}>
        <input
          ref={emailRef}
          className="in q"
          name="email"
          id="inv-e"
          type="email"
          placeholder="name@example.com"
          aria-label="Email to invite"
          aria-invalid={error === "" ? undefined : true}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <select
          className="in sel"
          name="role"
          aria-label="Role"
          value={role}
          onChange={(e) => setRole(e.target.value as Exclude<Role, "owner">)}
        >
          {INVITE_ROLES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button type="submit" kind="btn-f" small label="Send invite" />
        {/* 55 §D.4 — the source's own `flex:1 1 100%`, so the message wraps onto its own line. */}
        <span className="errm" data-err="email" style={{ flex: "1 1 100%" }}>
          {error}
        </span>
      </form>
      <p className="hint" style={{ marginTop: 8 }}>
        The link is valid for 7 days and works once.
      </p>
    </div>
  );
}
