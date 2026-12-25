"use client";

import type { FormEvent, ReactElement } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import { CodeInput } from "../CodeInput";
import type { AuthMessage, Reason } from "../authReducer";
import type { ResendCooldown } from "../useResendCooldown";
import { BUTTONS, HEADINGS, ID, LINKS, codeSub } from "../strings";

export interface CodePaneProps {
  readonly hidden: boolean;
  readonly reason: Reason;
  readonly email: string;
  readonly typed: string;
  /** `.auth-code.bad` — a short or rejected code. */
  readonly bad: boolean;
  readonly message: AuthMessage | null;
  readonly busy: boolean;
  readonly cooldown: ResendCooldown;
  readonly onTyped: (next: string) => void;
  readonly onComplete: (code: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  readonly onResend: () => void;
  readonly onBack: () => void;
}

/**
 * 40 §3.4 — `form[data-view="code"]`, reached from signup and from forgot.
 *
 * Heading and sub-copy both depend on why the code was sent; the email in the sub is a text
 * child of `<b>`, never HTML.
 */
export function CodePane({
  hidden,
  reason,
  email,
  typed,
  bad,
  message,
  busy,
  cooldown,
  onTyped,
  onComplete,
  onSubmit,
  onResend,
  onBack,
}: CodePaneProps): ReactElement {
  const sub = codeSub(reason, email);

  return (
    <form className="auth-v" data-view="code" noValidate hidden={hidden} onSubmit={onSubmit}>
      <div className="auth-hd">
        <h2 id={ID.hCode}>{reason === "reset" ? HEADINGS.codeReset : HEADINGS.codeSignup}</h2>
        {/* Empty until there is an address to name, as the source's markup is (40 §3.4);
            `.auth-sub:empty{display:none}` is what keeps the gap closed. */}
        <p className="auth-sub">
          {email === "" ? null : (
            <>
              {sub.before}
              <b>{sub.strong}</b>
              {sub.after}
            </>
          )}
        </p>
      </div>

      <CodeInput
        value={typed}
        bad={bad}
        describedBy={ID.codeMsg}
        onChange={onTyped}
        onComplete={onComplete}
      />

      <p className={cx("auth-msg", message?.ok && "ok")} id={ID.codeMsg} role="alert">
        {message?.text ?? ""}
      </p>

      <Button
        label={BUTTONS.code}
        kind="btn-f"
        className="auth-go"
        type="submit"
        aria-busy={busy ? "true" : undefined}
      />

      <p className="auth-alt two">
        <button className="auth-link" type="button" disabled={cooldown.waiting} onClick={onResend}>
          {cooldown.label}
        </button>
        <button className="auth-link" type="button" onClick={onBack}>
          {LINKS.differentEmail}
        </button>
      </p>
    </form>
  );
}
