"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { ARIA } from "./strings";

export interface PasswordFieldProps {
  readonly id: string;
  readonly label: string;
  /** `current-password` on login, `new-password` on signup and reset. */
  readonly autoComplete: "current-password" | "new-password";
  /** The hint and the message, space-separated, exactly as the source wires them. */
  readonly describedBy: string;
  readonly invalid: boolean;
  /**
   * What follows `.auth-in` inside the same `.auth-f` grid: the signup and reset hint, or the
   * login pane's "Forgot password?" link, which CSS lifts back up to `grid-column:2;grid-row:1`.
   */
  readonly children?: ReactNode;
}

/**
 * 40 §3 — a label, the input, and the eye that reveals it. Used three times.
 *
 * The input is **uncontrolled**. The source reads `input.value` on submit and empties every
 * password field on close; here the pane is keyed on `state.generation`, so closing the dialog
 * remounts this component and the value and the reveal toggle go with it. A controlled field
 * would also mean the password lived in the reducer, which is the one place it has no business
 * being.
 *
 * `aria-pressed` is the whole reveal treatment: `.auth-eye[aria-pressed="true"] .auth-slash` is
 * what draws the line through the eye (40 §2.4).
 */
export function PasswordField({
  id,
  label,
  autoComplete,
  describedBy,
  invalid,
  children,
}: PasswordFieldProps): ReactElement {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="auth-f">
      <label htmlFor={id}>{label}</label>
      <div className="auth-in">
        <input
          id={id}
          name="password"
          type={revealed ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-describedby={describedBy}
          aria-invalid={invalid ? "true" : undefined}
        />
        <button
          className="auth-eye"
          type="button"
          aria-pressed={revealed}
          aria-label={revealed ? ARIA.hidePassword : ARIA.showPassword}
          onClick={() => setRevealed((on) => !on)}
        >
          {/* The eye is not in the site sprite — 20 §2.3 ships no such symbol — so it is inline,
              as the source has it. `.ic` is the authored sizing hook (40 §2.4). */}
          {/* eslint-disable-next-line no-restricted-syntax -- `\bic\b` matches this literal. */}
          <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="2.8" />
            <path className="auth-slash" d="M4.5 4.5l15 15" />
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
}
