"use client";

import type { FormEvent, ReactElement } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import { PasswordField } from "../PasswordField";
import type { AuthMessage, InvalidField } from "../authReducer";
import { BUTTONS, HEADINGS, ID, LABELS, PASSWORD_HINT } from "../strings";

export interface ResetPaneProps {
  readonly hidden: boolean;
  /** Only the hidden username field uses it; the visible field is the new password. */
  readonly email: string;
  readonly message: AuthMessage | null;
  readonly invalid: InvalidField;
  readonly busy: boolean;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/**
 * 40 §3.5 — `form[data-view="reset"]`. No foot strip: the only way on is a new password.
 *
 * The `readonly` username input is for password managers, which will not offer to save a new
 * password without an account to attach it to. `readonly` is also load-bearing in code:
 * `focusIn()` picks the first `input:not([readonly])`, so this one can never take focus.
 */
export function ResetPane({
  hidden,
  email,
  message,
  invalid,
  busy,
  onSubmit,
}: ResetPaneProps): ReactElement {
  return (
    <form className="auth-v" data-view="reset" noValidate hidden={hidden} onSubmit={onSubmit}>
      <div className="auth-hd">
        <h2 id={ID.hReset}>{HEADINGS.reset}</h2>
      </div>

      <input
        className="sr"
        name="email"
        type="email"
        autoComplete="username"
        tabIndex={-1}
        aria-hidden="true"
        readOnly
        value={email}
      />

      <PasswordField
        id={ID.resetPassword}
        label={LABELS.newPassword}
        autoComplete="new-password"
        describedBy={`${ID.resetHint} ${ID.resetMsg}`}
        invalid={invalid === "password"}
      >
        <p className="auth-hint" id={ID.resetHint}>
          {PASSWORD_HINT}
        </p>
      </PasswordField>

      <p className={cx("auth-msg", message?.ok && "ok")} id={ID.resetMsg} role="alert">
        {message?.text ?? ""}
      </p>

      <Button
        label={BUTTONS.reset}
        kind="btn-f"
        className="auth-go"
        type="submit"
        aria-busy={busy ? "true" : undefined}
      />
    </form>
  );
}
