"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type FormEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
} from "react";
import * as authApi from "@/lib/api/auth/client";
import { AFTER_AUTH } from "@/lib/config";
import {
  checkEmail,
  checkPassword,
  type AuthDispatch,
  type AuthState,
  type FieldCheck,
  type Pane,
} from "./authReducer";
import { useResendCooldown } from "./useResendCooldown";
import type { GoogleProps } from "./GoogleButton";
import { LoginPane } from "./panes/LoginPane";
import { SignupPane } from "./panes/SignupPane";
import { ForgotPane } from "./panes/ForgotPane";
import { CodePane } from "./panes/CodePane";
import { ResetPane } from "./panes/ResetPane";
import { DonePane } from "./panes/DonePane";
import {
  ARIA,
  ERRORS,
  HEADINGS,
  ID,
  SUBS,
  SUCCESS,
  authMessage,
  demoNote,
  doneSub,
  headingId,
} from "./strings";

/** The minimum password length per pane (40 §4.9): 1 on login, 8 where one is being chosen. */
const MIN_PASSWORD = { login: 1, strong: 8 } as const;

export interface AuthDialogProps {
  readonly state: AuthState;
  readonly dispatch: AuthDispatch;
}

/**
 * 40 §3 — the account dialog: six panes in one native `<dialog>`.
 *
 * Client, and necessarily so: `showModal()`, the `close` event, the backdrop hit test, focus
 * moves, the resend interval and seven `fetch`es. The **markup** is still server-rendered —
 * all six panes ship in the HTML, hidden, so the dialog has nothing to pop in and
 * `aria-describedby` always resolves (§7.7).
 *
 * `showModal()` through a ref, never `<dialog open>`: the attribute form is a non-modal dialog
 * with no backdrop, no focus trap and no inertness, and the ported CSS is written against
 * `.auth[open]`, `.auth::backdrop` and `html:has(.auth[open])`.
 *
 * Progressive enhancement is kept (40 §4.3): where `showModal` does not exist the effect below
 * does nothing, and `auth-openers` leaves `a[href="/login"]` alone, so the link navigates.
 */
export function AuthDialog({ state, dispatch }: AuthDialogProps): ReactElement {
  const box = useRef<HTMLDialogElement>(null);
  /** 40 §4.4 `working`. A ref, not state: the guard is read inside async jobs. */
  const working = useRef(false);
  /** 40 §4.11 — a drag that starts inside the dialog must not close it. */
  const pressedOutside = useRef(false);
  const cooldown = useResendCooldown();

  useEffect(() => {
    const dialog = box.current;
    if (!dialog || typeof dialog.showModal !== "function") return;
    if (state.open && !dialog.open) dialog.showModal();
    else if (!state.open && dialog.open) dialog.close();
  }, [state.open]);

  // 40 §4.6 `focusIn()` — the first empty field, else the first field, else the main button.
  // Keyed on the pane so it runs after the `hidden` attributes have committed (§7.6).
  useEffect(() => {
    const dialog = box.current;
    if (!state.open || !dialog) return;
    const pane = dialog.querySelector<HTMLElement>(`[data-view="${state.pane}"]`);
    if (!pane) return;
    const fields = Array.from(pane.querySelectorAll<HTMLInputElement>("input:not([readonly])"));
    const target =
      fields.find((field) => field.value === "") ??
      fields[0] ??
      pane.querySelector<HTMLElement>(".auth-go");
    target?.focus();
  }, [state.open, state.pane]);

  const close = useCallback((): void => {
    const dialog = box.current;
    // The `close` event runs the cleanup; dispatch directly only if there is no dialog to close.
    if (dialog?.open === true) dialog.close();
    else dispatch({ type: "close" });
  }, [dispatch]);

  /** 40 §4.12 — Esc, the ✕, the backdrop and "Done" all land here, because they all close. */
  const stopCooldown = cooldown.stop;
  const onClose = useCallback((): void => {
    stopCooldown();
    dispatch({ type: "close" });
  }, [stopCooldown, dispatch]);

  /** 40 §4.9 `run()` — one job at a time, `aria-busy` on the pane's own button. */
  const run = useCallback(
    async (job: () => Promise<void>): Promise<void> => {
      if (working.current) return;
      working.current = true;
      dispatch({ type: "busy", busy: true });
      try {
        await job();
      } finally {
        working.current = false;
        dispatch({ type: "busy", busy: false });
      }
    },
    [dispatch],
  );

  /** 40 §4.6 `enter()`. A full navigation: `AFTER_AUTH` is the other root layout (§1.2). */
  const enter = useCallback(
    (title: string, text: string): void => {
      if (AFTER_AUTH) {
        window.location.href = AFTER_AUTH;
        return;
      }
      dispatch({ type: "entered", title, text });
    },
    [dispatch],
  );

  const tell = useCallback(
    (text: string, ok = false): void => dispatch({ type: "tell", text, ok }),
    [dispatch],
  );

  const field = (form: HTMLFormElement, name: string): HTMLInputElement | null => {
    const found = form.elements.namedItem(name);
    return found instanceof HTMLInputElement ? found : null;
  };

  /** Flag one control and say why, then pull focus back to it — 40 §4.9. */
  const flag = (form: HTMLFormElement, check: Extract<FieldCheck, { ok: false }>): void => {
    dispatch({ type: "flag", field: check.field, text: check.text });
    field(form, check.field)?.focus();
  };

  /**
   * Validation is short-circuited exactly as the source is: the password is only looked at once
   * the email has passed, so one submit can never flag two fields.
   */
  const credentials = (
    form: HTMLFormElement,
    min: number,
  ): { readonly email: string; readonly password: string } | null => {
    const email = checkEmail(state.email);
    if (!email.ok) {
      flag(form, email);
      return null;
    }
    const password = checkPassword(field(form, "password")?.value ?? "", min);
    if (!password.ok) {
      flag(form, password);
      return null;
    }
    dispatch({ type: "email", value: email.value });
    return { email: email.value, password: password.value };
  };

  /** 40 §4.10 `toCode()` — the cooldown starts with the pane, before anything is resent. */
  const toCode = (reason: "signup" | "reset"): void => {
    dispatch({ type: "to-code", reason });
    cooldown.start();
  };

  const submitLogin = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const entered = credentials(event.currentTarget, MIN_PASSWORD.login);
    if (entered === null) return;
    void run(async () => {
      const out = await authApi.login(entered.email, entered.password);
      if (out.ok) {
        enter(HEADINGS.doneLogin, SUBS.doneLogin);
        return;
      }
      tell(authMessage(out.status, out.error, ERRORS.loginRejected));
    });
  };

  const submitSignup = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const entered = credentials(event.currentTarget, MIN_PASSWORD.strong);
    if (entered === null) return;
    void run(async () => {
      const out = await authApi.signup(entered.email, entered.password, state.url);
      if (out.ok) {
        toCode("signup");
        return;
      }
      tell(authMessage(out.status, out.error));
    });
  };

  const submitForgot = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const form = event.currentTarget;
    const email = checkEmail(state.email);
    if (!email.ok) {
      flag(form, email);
      return;
    }
    dispatch({ type: "email", value: email.value });
    void run(async () => {
      const out = await authApi.forgot(email.value);
      if (out.ok) {
        toCode("reset");
        return;
      }
      tell(authMessage(out.status, out.error));
    });
  };

  const submitReset = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const form = event.currentTarget;
    const password = checkPassword(field(form, "password")?.value ?? "", MIN_PASSWORD.strong);
    if (!password.ok) {
      flag(form, password);
      return;
    }
    void run(async () => {
      const out = await authApi.reset(state.email, state.code, password.value);
      if (out.ok) {
        dispatch({ type: "goto", pane: "login", note: SUCCESS.passwordChanged });
        return;
      }
      tell(authMessage(out.status, out.error));
    });
  };

  const codeField = (): HTMLInputElement | null =>
    box.current?.querySelector<HTMLInputElement>(`#${ID.code}`) ?? null;

  /** 40 §4.10 `checkCode()`. `digits` is passed in: the sixth keystroke submits before state. */
  const checkCode = (digits: string): void => {
    if (digits.length < 6) {
      dispatch({ type: "flag", field: "code", text: ERRORS.shortCode });
      codeField()?.focus();
      return;
    }
    void run(async () => {
      const out = await authApi.verify(state.email, digits, state.reason);
      if (!out.ok) {
        dispatch({
          type: "flag",
          field: "code",
          text: authMessage(out.status, out.error, ERRORS.codeRejected),
        });
        const input = codeField();
        input?.focus();
        input?.select();
        return;
      }
      if (state.reason === "reset") {
        dispatch({ type: "verified", code: digits });
        return;
      }
      enter(HEADINGS.done, doneSub(state.email, state.host));
    });
  };

  /** Resend deliberately bypasses `run()`: no `aria-busy`, and the field clears at once. */
  const onResend = (): void => {
    if (working.current || cooldown.waiting) return;
    cooldown.start();
    dispatch({ type: "resent" });
    codeField()?.focus();
    void (async () => {
      const out = await authApi.resend(state.email, state.reason);
      tell(out.ok ? SUCCESS.resend : authMessage(out.status, out.error), out.ok);
    })();
  };

  const onCredential = useCallback(
    (credential: string): void => {
      void (async () => {
        const out = await authApi.google(credential, state.url);
        if (out.ok) {
          enter(HEADINGS.done, SUBS.doneLogin);
          return;
        }
        tell(authMessage(out.status, out.error));
      })();
    },
    [enter, state.url, tell],
  );

  const google: GoogleProps = { open: state.open, onNotice: tell, onCredential };

  const onPointerDown = (event: PointerEvent<HTMLDialogElement>): void => {
    const dialog = box.current;
    if (!dialog) return;
    const area = dialog.getBoundingClientRect();
    pressedOutside.current =
      event.target === dialog &&
      (event.clientX < area.left ||
        event.clientX > area.right ||
        event.clientY < area.top ||
        event.clientY > area.bottom);
  };

  const onBackdropClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target === box.current && pressedOutside.current) close();
  };

  /** Only the pane on screen carries the message, the invalid flag and the spinner. */
  const on = (
    pane: Pane,
  ): {
    readonly hidden: boolean;
    readonly message: AuthState["message"];
    readonly invalid: AuthState["invalid"];
    readonly busy: boolean;
  } => {
    const here = state.pane === pane;
    return {
      hidden: !here,
      message: here ? state.message : null,
      invalid: here ? state.invalid : null,
      busy: here && state.busy,
    };
  };

  return (
    <dialog
      ref={box}
      className="auth"
      id={ID.dialog}
      aria-labelledby={headingId(state.pane)}
      onClose={onClose}
      onPointerDown={onPointerDown}
      onClick={onBackdropClick}
    >
      <p className="sr" role="status">
        {state.announce}
      </p>

      {/* 40 §3 — the brand mark, which here is `.mark.auth-mark`; `components/brand/Mark`
          takes no className, so the two paths are inline exactly as the source has them. */}
      <span className="mark auth-mark" aria-hidden="true">
        <svg className="mark-u" viewBox="10 4 28 42">
          <path d="M15 24v8a9 9 0 0 0 18 0v-8" />
        </svg>
        <svg className="mark-hat" viewBox="10 4 28 42">
          <path d="M17 14.5 24 8.5l7 6" />
        </svg>
      </span>

      <LoginPane
        key={`login-${state.generation}`}
        {...on("login")}
        email={state.email}
        google={google}
        onEmail={(value) => dispatch({ type: "email", value })}
        onSubmit={submitLogin}
        onForgot={() => dispatch({ type: "goto", pane: "forgot" })}
        onSignup={() => dispatch({ type: "goto", pane: "signup" })}
      />

      <SignupPane
        key={`signup-${state.generation}`}
        {...on("signup")}
        email={state.email}
        host={state.host}
        google={google}
        onEmail={(value) => dispatch({ type: "email", value })}
        onSubmit={submitSignup}
        onLogin={() => dispatch({ type: "goto", pane: "login" })}
      />

      <ForgotPane
        key={`forgot-${state.generation}`}
        {...on("forgot")}
        email={state.email}
        onEmail={(value) => dispatch({ type: "email", value })}
        onSubmit={submitForgot}
        onLogin={() => dispatch({ type: "goto", pane: "login" })}
      />

      <CodePane
        key={`code-${state.generation}`}
        {...on("code")}
        reason={state.reason}
        email={state.email}
        typed={state.typed}
        bad={state.pane === "code" && state.invalid === "code"}
        cooldown={cooldown}
        onTyped={(value) => dispatch({ type: "type-code", value })}
        onComplete={checkCode}
        onSubmit={(event) => {
          event.preventDefault();
          checkCode(state.typed);
        }}
        onResend={onResend}
        onBack={() => dispatch({ type: "back" })}
      />

      <ResetPane
        key={`reset-${state.generation}`}
        {...on("reset")}
        email={state.email}
        onSubmit={submitReset}
      />

      <DonePane
        key={`done-${state.generation}`}
        hidden={state.pane !== "done"}
        title={state.doneTitle}
        text={state.doneText}
        onClose={close}
      />

      <p className="auth-demo" hidden={!authApi.isDemo()}>
        {demoNote(state.pane)}
      </p>

      <button className="auth-x" type="button" aria-label={ARIA.close} onClick={close}>
        {/* No `x` symbol in the marketing sprite (20 §2.3) — inline, as the source has it. */}
        {/* eslint-disable-next-line no-restricted-syntax -- `\bic\b` matches this literal. */}
        <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" />
        </svg>
      </button>
    </dialog>
  );
}
