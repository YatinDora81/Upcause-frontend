/**
 * 40 §6 — the account dialog's state machine, pure and unit-tested.
 *
 * The vanilla source keeps this in six closure variables plus the DOM (`state`, `working`,
 * `code.value`, the `hidden` attributes, every `.auth-msg`'s text, every `aria-invalid`).
 * Here it is one reducer, because `show()` (40 §4.7) is ten mutations that must happen
 * together — clear every message, strip every `aria-invalid`, carry the email across, rewrite
 * `aria-labelledby`, announce the new heading — and a half-applied `show()` is the bug this
 * file exists to make impossible.
 *
 * Nothing here touches the DOM, the clock or the network. Focus, `showModal()`, the resend
 * timer and the `call()` round trips are the component's job.
 */

import { EMAIL_RE } from "@/lib/api/auth/client";
import { ERRORS, HEADINGS, headingOf, shortPassword, type Pane, type Reason } from "./strings";

export type { Pane, Reason };

/** The pane's one `role="alert"` paragraph. `ok` is `tell()`'s third argument: `.auth-msg.ok`. */
export interface AuthMessage {
  readonly text: string;
  readonly ok: boolean;
}

/** Which control carries `aria-invalid="true"`; `"code"` is the `.auth-code.bad` ring. */
export type InvalidField = "email" | "password" | "code" | null;

export interface AuthState {
  /** Mirrors `dialog.open`. The component drives `showModal()` / `close()` from it. */
  readonly open: boolean;
  readonly pane: Pane;
  /** Carried from pane to pane, and deliberately **not** cleared on close (40 §4.12). */
  readonly email: string;
  /** Both set only by the `form[data-start]` opener. */
  readonly url: string;
  readonly host: string;
  readonly reason: Reason;
  /** The six-digit buffer the code field shows. */
  readonly typed: string;
  /** The **verified** code, held only between `code` and `reset`; cleared on close. */
  readonly code: string;
  readonly message: AuthMessage | null;
  readonly invalid: InvalidField;
  /** The dialog-wide `working` flag: one job in flight at a time. */
  readonly busy: boolean;
  readonly doneTitle: string;
  readonly doneText: string;
  /** What the `role="status"` region holds. Empty until the first open, so it never SSRs text. */
  readonly announce: string;
  /** Bumped on close; the panes are keyed on it, which is what empties the password fields. */
  readonly generation: number;
}

export type AuthAction =
  /** `open(name, ctx)` — 40 §4.8. */
  | { readonly type: "open"; readonly pane: Pane; readonly url: string; readonly host: string }
  /** `show(name, note)` — 40 §4.7. A `note` lands as a **success** message on the new pane. */
  | { readonly type: "goto"; readonly pane: Pane; readonly note?: string }
  /** "Use a different email" — `forgot` when resetting, `signup` otherwise. */
  | { readonly type: "back" }
  | { readonly type: "email"; readonly value: string }
  | { readonly type: "type-code"; readonly value: string }
  /** `toCode(reason)` — 40 §4.10. */
  | { readonly type: "to-code"; readonly reason: Reason }
  /** `/verify` accepted a reset code: hold it and move to `reset`. */
  | { readonly type: "verified"; readonly code: string }
  /** `enter(title, text)` with no `AFTER_AUTH` — the `done` pane. */
  | { readonly type: "entered"; readonly title: string; readonly text: string }
  /** A failed client-side check: flag the field and say why. */
  | { readonly type: "flag"; readonly field: Exclude<InvalidField, null>; readonly text: string }
  /** `tell(v, text, good)`. An empty `text` clears the paragraph. */
  | { readonly type: "tell"; readonly text: string; readonly ok?: boolean }
  | { readonly type: "busy"; readonly busy: boolean }
  /** "Send a new code": the field is emptied before the request goes out. */
  | { readonly type: "resent" }
  | { readonly type: "close" };

/** `useReducer`'s dispatch, named so the panes do not all import React's `Dispatch`. */
export type AuthDispatch = (action: AuthAction) => void;

export const initialAuthState: AuthState = {
  open: false,
  pane: "login",
  email: "",
  url: "",
  host: "",
  reason: "signup",
  typed: "",
  code: "",
  message: null,
  invalid: null,
  busy: false,
  doneTitle: HEADINGS.done,
  doneText: "",
  announce: "",
  generation: 0,
};

/** `paintCode()` — digits only, six at most (40 §4.10). */
export const sanitiseCode = (raw: string): string => raw.replace(/\D/g, "").slice(0, 6);

/** The ringed cell: the next empty one, and the last one once six digits are in. */
export const atIndex = (typed: string): number => Math.min(typed.length, 5);

/** `[data-auth-back]` — 40 §4.11. */
export const backPane = (reason: Reason): Pane => (reason === "reset" ? "forgot" : "signup");

export type FieldCheck =
  | { readonly ok: true; readonly value: string }
  | { readonly ok: false; readonly field: "email" | "password"; readonly text: string };

/**
 * `emailOf(v)` — 40 §4.9. The **trimmed** value is what is tested and what is kept; an empty
 * field and a mistyped one get different sentences.
 */
export function checkEmail(raw: string): FieldCheck {
  const value = raw.trim();
  if (EMAIL_RE.test(value)) return { ok: true, value };
  return { ok: false, field: "email", text: value ? ERRORS.badEmail : ERRORS.emptyEmail };
}

/**
 * `passOf(v, min)` — 40 §4.9. The raw value, **never** trimmed: a password may legitimately
 * start or end with a space. `min` is 1 on login and 8 on signup and reset.
 */
export function checkPassword(raw: string, min: number): FieldCheck {
  if (raw.length >= min) return { ok: true, value: raw };
  return {
    ok: false,
    field: "password",
    text: min > 1 ? shortPassword(min) : ERRORS.emptyPassword,
  };
}

/** Everything `show()` does that is state: 40 §4.7 steps 1–2, 4–5, 7 and 9. */
function goto(state: AuthState, pane: Pane, note?: string): AuthState {
  return {
    ...state,
    pane,
    // Step 1 — "the email follows you from view to view", trimmed as it is harvested.
    email: state.email.trim(),
    message: note === undefined ? null : { text: note, ok: true },
    invalid: null,
    announce: headingOf(pane, state.reason, state.doneTitle),
  };
}

export function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "open":
      return { ...goto(state, action.pane), open: true, url: action.url, host: action.host };

    case "goto":
      return goto(state, action.pane, action.note);

    case "back":
      return goto(state, backPane(state.reason));

    case "email":
      return { ...state, email: action.value };

    case "type-code":
      // `paintCode()` clears `.bad`, and the input listener clears the message with it.
      return { ...state, typed: sanitiseCode(action.value), message: null, invalid: null };

    case "to-code": {
      const next: AuthState = { ...state, reason: action.reason, typed: "" };
      return goto(next, "code");
    }

    case "verified":
      return { ...goto(state, "reset"), code: action.code };

    case "entered": {
      const next: AuthState = { ...state, doneTitle: action.title, doneText: action.text };
      return goto(next, "done");
    }

    case "flag":
      return { ...state, invalid: action.field, message: { text: action.text, ok: false } };

    case "tell":
      return {
        ...state,
        message: action.text === "" ? null : { text: action.text, ok: action.ok === true },
      };

    case "busy":
      return { ...state, busy: action.busy };

    case "resent":
      return { ...state, typed: "", message: null, invalid: null };

    case "close":
      // 40 §4.12 — the timer, the passwords, the reveal toggles and the code are forgotten.
      // The email, the pane, the url, the host and the reason are not.
      return { ...state, open: false, typed: "", code: "", generation: state.generation + 1 };
  }
}
