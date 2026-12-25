"use client";

import type { FormEvent, ReactElement } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import { GoogleButton, type GoogleProps } from "../GoogleButton";
import { PasswordField } from "../PasswordField";
import type { AuthMessage, InvalidField } from "../authReducer";
import { BUTTONS, EMAIL_PLACEHOLDER, FOOT, HEADINGS, ID, LABELS, LINKS } from "../strings";

export interface LoginPaneProps {
  readonly hidden: boolean;
  readonly email: string;
  readonly message: AuthMessage | null;
  readonly invalid: InvalidField;
  readonly busy: boolean;
  readonly google: GoogleProps;
  readonly onEmail: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onForgot: () => void;
  readonly onSignup: () => void;
}

/** 40 §3.1 — `form[data-view="login"]`, the pane the dialog opens on. */
export function LoginPane({
  hidden,
  email,
  message,
  invalid,
  busy,
  google,
  onEmail,
  onSubmit,
  onForgot,
  onSignup,
}: LoginPaneProps): ReactElement {
  return (
    <form className="auth-v" data-view="login" noValidate hidden={hidden} onSubmit={onSubmit}>
      <div className="auth-hd">
        <h2 id={ID.hLogin}>{HEADINGS.login}</h2>
      </div>

      <GoogleButton {...google} active={!hidden} />

      <div className="auth-f">
        <label htmlFor={ID.loginEmail}>{LABELS.email}</label>
        <input
          id={ID.loginEmail}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={EMAIL_PLACEHOLDER}
          required
          aria-describedby={ID.loginMsg}
          aria-invalid={invalid === "email" ? "true" : undefined}
          value={email}
          onChange={(event) => onEmail(event.target.value)}
        />
      </div>

      <PasswordField
        id={ID.loginPassword}
        label={LABELS.password}
        autoComplete="current-password"
        describedBy={ID.loginMsg}
        invalid={invalid === "password"}
      >
        <button className="auth-link" type="button" onClick={onForgot}>
          {LINKS.forgot}
        </button>
      </PasswordField>

      <p className={cx("auth-msg", message?.ok && "ok")} id={ID.loginMsg} role="alert">
        {message?.text ?? ""}
      </p>

      <Button
        label={BUTTONS.login}
        kind="btn-f"
        className="auth-go"
        type="submit"
        aria-busy={busy ? "true" : undefined}
      />

      <p className="auth-alt">
        {FOOT.signup}
        <button className="auth-link" type="button" onClick={onSignup}>
          {LINKS.createAccount}
        </button>
      </p>
    </form>
  );
}
