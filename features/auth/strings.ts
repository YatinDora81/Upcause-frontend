/**
 * 40 §5 — the feature's whole text and id surface, in one import.
 *
 * The string table itself already lives in `lib/api/auth/copy.ts` (architecture §5.10), beside
 * the `call()` layer that shares its `FAILED` / `authMessage()` fallback. It is re-exported here
 * rather than copied, so there is still exactly one place a sentence can be wrong, and a pane
 * imports one module instead of two.
 *
 * What is added here is the part the DOM owns: the six pane names, the element ids the source
 * hard-codes into `for` / `aria-describedby` / `aria-labelledby`, and the heading lookup that
 * `show()` used to do by reading `one("h2", v).textContent` (40 §4.7 step 9).
 */

import { HEADINGS, type Reason } from "@/lib/api/auth/copy";

export * from "@/lib/api/auth/copy";

/** 40 §6 — the six views, in source order. */
export const PANES = ["login", "signup", "forgot", "code", "reset", "done"] as const;

export type Pane = (typeof PANES)[number];

/** Panes that carry a password field, and therefore a `PasswordField` to reset on close. */
export type PasswordPane = Extract<Pane, "login" | "signup" | "reset">;

/**
 * Every id in the block, verbatim (40 §3). They are a contract with the ported CSS and with
 * `aria-describedby`, so they are written out rather than generated: `useId()` would produce a
 * different string on every render tree and break the hand-authored wiring.
 */
export const ID = {
  dialog: "auth",

  /** `aria-labelledby` points at one of these; `show()` rewrote it on every pane change. */
  hLogin: "auth-h-login",
  hSignup: "auth-h-signup",
  hForgot: "auth-h-forgot",
  hCode: "auth-h-code",
  hReset: "auth-h-reset",
  hDone: "auth-h-done",

  loginEmail: "auth-login-email",
  loginPassword: "auth-login-pw",
  loginMsg: "auth-login-msg",

  signupEmail: "auth-signup-email",
  signupPassword: "auth-signup-pw",
  signupHint: "auth-signup-hint",
  signupMsg: "auth-signup-msg",

  forgotEmail: "auth-forgot-email",
  forgotMsg: "auth-forgot-msg",

  code: "auth-code",
  codeMsg: "auth-code-msg",

  resetPassword: "auth-reset-pw",
  resetHint: "auth-reset-hint",
  resetMsg: "auth-reset-msg",
} as const;

const HEADING_IDS: Readonly<Record<Pane, string>> = {
  login: ID.hLogin,
  signup: ID.hSignup,
  forgot: ID.hForgot,
  code: ID.hCode,
  reset: ID.hReset,
  done: ID.hDone,
};

/** The `<dialog aria-labelledby>` value — a derived string, never a mutated attribute (§7.2). */
export const headingId = (pane: Pane): string => HEADING_IDS[pane];

/**
 * The pane's `<h2>`. Two of the six are not constants: the code pane's heading depends on why
 * the code was sent, and the done pane's is whatever `enter()` was given.
 */
export function headingOf(pane: Pane, reason: Reason, doneTitle: string): string {
  switch (pane) {
    case "login":
      return HEADINGS.login;
    case "signup":
      return HEADINGS.signup;
    case "forgot":
      return HEADINGS.forgot;
    case "code":
      return reason === "reset" ? HEADINGS.codeReset : HEADINGS.codeSignup;
    case "reset":
      return HEADINGS.reset;
    case "done":
      return doneTitle;
  }
}
