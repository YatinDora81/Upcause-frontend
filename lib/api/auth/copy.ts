/**
 * 40 §5 — the complete string table for the account dialog, verbatim.
 *
 * Every user-visible string in the auth block lives here and nowhere else, so a pane can only
 * get the copy wrong by importing the wrong key. The composed strings are functions because the
 * source builds them from a typed value: `fill(el, before, strong, after)` renders the middle
 * part as a text node inside `<b>`, never as HTML (40 §4.6) — so each returns its parts, and the
 * pane writes `{before}<b>{strong}</b>{after}`.
 */

export type Reason = "signup" | "reset";

/** Three parts of a sentence with one `<b>`-wrapped value the person typed. */
export interface Filled {
  readonly before: string;
  readonly strong: string;
  readonly after: string;
}

export const HEADINGS = {
  login: "Log in to Upcause",
  signup: "Create your account",
  forgot: "Reset your password",
  /** code pane, `reason === "signup"`. */
  codeSignup: "Confirm your email",
  /** code pane, `reason === "reset"`. */
  codeReset: "Enter your reset code",
  reset: "Choose a new password",
  /** done pane, default and after verify. */
  done: "You are in.",
  /** done pane, after login. */
  doneLogin: "You are logged in.",
} as const;

export const SUBS = {
  signup: "Alerts start with this email. You can add more channels later.",
  forgot: "Enter your email and we will send you a 6-digit code.",
  /** done pane after login or Google: deliberately empty. */
  doneLogin: "",
} as const;

/** signup sub when the "Start monitoring" form supplied a host. */
export const signupSub = (host: string): Filled => ({
  before: "Your first monitor: ",
  strong: host,
  after: ". Alerts start with this email.",
});

export const codeSub = (reason: Reason, email: string): Filled =>
  reason === "reset"
    ? {
        before: "If ",
        strong: email,
        after: " has an account, a 6-digit code is on its way. Enter it to choose a new password.",
      }
    : { before: "Enter the 6-digit code we sent to ", strong: email, after: "." };

/** done sub after verify. `host` is "" unless the dialog was opened from the start form. */
export const doneSub = (email: string, host: string): string =>
  "Your email is confirmed. Alerts will go to " +
  email +
  "." +
  (host ? " Your first monitor is " + host + "." : "");

export const LABELS = {
  email: "Email",
  password: "Password",
  newPassword: "New password",
  code: "6-digit code",
} as const;

export const EMAIL_PLACEHOLDER = "you@company.com";

/** The hint under the password field on signup and reset. */
export const PASSWORD_HINT = "At least 8 characters.";

export const BUTTONS = {
  login: "Log in",
  signup: "Create account",
  forgot: "Send code",
  code: "Confirm",
  reset: "Save password",
  done: "Done",
} as const;

export const LINKS = {
  forgot: "Forgot password?",
  createAccount: "Create an account",
  login: "Log in",
  backToLogin: "Back to log in",
  resend: "Send a new code",
  differentEmail: "Use a different email",
} as const;

export const FOOT = {
  /** login pane, before the `Create an account` link. */
  signup: "New to Upcause? ",
  /** signup pane, before the `Log in` link. */
  login: "Already have an account? ",
} as const;

export const GOOGLE_BUTTON = "Continue with Google";
export const DIVIDER = "or";

export const ARIA = {
  showPassword: "Show password",
  hidePassword: "Hide password",
  close: "Close",
} as const;

/** `status: 0` (the network failed) always selects this, never an endpoint message (40 §4.5). */
export const FAILED = "That did not go through. Check your connection and try again.";

export const ERRORS = {
  emptyEmail: "Enter your email.",
  badEmail: "That does not look like an email address. Try something like you@your-site.com.",
  emptyPassword: "Enter your password.",
  shortCode: "Enter all 6 digits.",
  loginRejected: "That email and password do not match. Check both, or reset your password.",
  codeRejected: "That code did not match. Check the email, or send a new one.",
  googleNotConnected:
    "Google sign-in is not connected yet. Set GOOGLE_CLIENT_ID in the page script.",
  googleFailed: "Google sign-in could not load. Check your connection, or use your email.",
} as const;

/** Built as `"Use at least " + min + " characters."`; `min` is 8 on signup and reset. */
export const shortPassword = (min: number): string => "Use at least " + min + " characters.";

export const SUCCESS = {
  resend: "A new code is on its way.",
  passwordChanged: "Password changed. Log in with the new one.",
} as const;

/** The `.auth-demo` note. Shown only while `AUTH_API` is "". */
export const demoNote = (pane: string): string =>
  "Demo. No account is created and no email is sent." +
  (pane === "code" ? " Any 6 digits work." : "");

/** 30 seconds, counting down; `"Send a new code"` again at zero. */
export const resendLabel = (secondsLeft: number): string =>
  secondsLeft > 0 ? "Send a new code in 0:" + String(secondsLeft).padStart(2, "0") : LINKS.resend;

/**
 * The three-way fallback, once, so no pane can forget it (§5.10): a server-supplied message
 * wins; otherwise an endpoint-specific message, but only when the server actually answered;
 * a `status` of 0 means the transport failed, and that always reads as `FAILED`.
 *
 * `rejected` is omitted on `/signup`, `/forgot`, `/reset`, `/resend` and `/google`, which have no
 * endpoint-specific line of their own.
 */
export const authMessage = (status: number, error: string, rejected = ""): string =>
  error || (status ? rejected || FAILED : FAILED);
