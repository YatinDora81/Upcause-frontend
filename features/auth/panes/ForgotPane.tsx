"use client";

import type { FormEvent, ReactElement } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import type { AuthMessage, InvalidField } from "../authReducer";
import { BUTTONS, EMAIL_PLACEHOLDER, HEADINGS, ID, LABELS, LINKS, SUBS } from "../strings";

export interface ForgotPaneProps {
  readonly hidden: boolean;
  readonly email: string;
  readonly message: AuthMessage | null;
  readonly invalid: InvalidField;
  readonly busy: boolean;
  readonly onEmail: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onLogin: () => void;
}

/** 40 §3.3 — `form[data-view="forgot"]`. No Google block: this pane is about one address. */
export function ForgotPane({
  hidden,
  email,
  message,
  invalid,
  busy,
  onEmail,
  onSubmit,
  onLogin,
}: ForgotPaneProps): ReactElement {
  return (
    <form className="auth-v" data-view="forgot" noValidate hidden={hidden} onSubmit={onSubmit}>
      <div className="auth-hd">
        <h2 id={ID.hForgot}>{HEADINGS.forgot}</h2>
        <p className="auth-sub">{SUBS.forgot}</p>
      </div>

      <div className="auth-f">
        <label htmlFor={ID.forgotEmail}>{LABELS.email}</label>
        <input
          id={ID.forgotEmail}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={EMAIL_PLACEHOLDER}
          required
          aria-describedby={ID.forgotMsg}
          aria-invalid={invalid === "email" ? "true" : undefined}
          value={email}
          onChange={(event) => onEmail(event.target.value)}
        />
      </div>

      <p className={cx("auth-msg", message?.ok && "ok")} id={ID.forgotMsg} role="alert">
        {message?.text ?? ""}
      </p>

      <Button
        label={BUTTONS.forgot}
        kind="btn-f"
        className="auth-go"
        type="submit"
        aria-busy={busy ? "true" : undefined}
      />

      <p className="auth-alt">
        <button className="auth-link" type="button" onClick={onLogin}>
          {LINKS.backToLogin}
        </button>
      </p>
    </form>
  );
}
