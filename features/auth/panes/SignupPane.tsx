"use client";

import type { FormEvent, ReactElement } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import { GoogleButton, type GoogleProps } from "../GoogleButton";
import { PasswordField } from "../PasswordField";
import type { AuthMessage, InvalidField } from "../authReducer";
import {
  BUTTONS,
  EMAIL_PLACEHOLDER,
  FOOT,
  HEADINGS,
  ID,
  LABELS,
  LINKS,
  PASSWORD_HINT,
  SUBS,
  signupSub,
} from "../strings";

export interface SignupPaneProps {
  readonly hidden: boolean;
  readonly email: string;
  /** From `form[data-start]`. Empty unless the dialog was opened by "Start monitoring". */
  readonly host: string;
  readonly message: AuthMessage | null;
  readonly invalid: InvalidField;
  readonly busy: boolean;
  readonly google: GoogleProps;
  readonly onEmail: (value: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onLogin: () => void;
}

/**
 * 40 §3.2 — `form[data-view="signup"]`.
 *
 * The sub-copy has two forms (40 §4.8). The host is something the visitor typed, so it goes in
 * as a text child of `<b>`, never as HTML — that is the whole point of the source's `fill()`.
 */
export function SignupPane({
  hidden,
  email,
  host,
  message,
  invalid,
  busy,
  google,
  onEmail,
  onSubmit,
  onLogin,
}: SignupPaneProps): ReactElement {
  const sub = host === "" ? null : signupSub(host);

  return (
    <form className="auth-v" data-view="signup" noValidate hidden={hidden} onSubmit={onSubmit}>
      <div className="auth-hd">
        <h2 id={ID.hSignup}>{HEADINGS.signup}</h2>
        <p className="auth-sub">
          {sub === null ? (
            SUBS.signup
          ) : (
            <>
              {sub.before}
              <b>{sub.strong}</b>
              {sub.after}
            </>
          )}
        </p>
      </div>

      <GoogleButton {...google} active={!hidden} />

      <div className="auth-f">
        <label htmlFor={ID.signupEmail}>{LABELS.email}</label>
        <input
          id={ID.signupEmail}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={EMAIL_PLACEHOLDER}
          required
          aria-describedby={ID.signupMsg}
          aria-invalid={invalid === "email" ? "true" : undefined}
          value={email}
          onChange={(event) => onEmail(event.target.value)}
        />
      </div>

      <PasswordField
        id={ID.signupPassword}
        label={LABELS.password}
        autoComplete="new-password"
        describedBy={`${ID.signupHint} ${ID.signupMsg}`}
        invalid={invalid === "password"}
      >
        <p className="auth-hint" id={ID.signupHint}>
          {PASSWORD_HINT}
        </p>
      </PasswordField>

      <p className={cx("auth-msg", message?.ok && "ok")} id={ID.signupMsg} role="alert">
        {message?.text ?? ""}
      </p>

      <Button
        label={BUTTONS.signup}
        kind="btn-f"
        className="auth-go"
        type="submit"
        aria-busy={busy ? "true" : undefined}
      />

      <p className="auth-alt">
        {FOOT.login}
        <button className="auth-link" type="button" onClick={onLogin}>
          {LINKS.login}
        </button>
      </p>
    </form>
  );
}
