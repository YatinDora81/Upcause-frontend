import { test, expect } from "bun:test";
import {
  atIndex,
  authReducer,
  backPane,
  checkEmail,
  checkPassword,
  initialAuthState,
  sanitiseCode,
  type AuthAction,
  type AuthState,
} from "@/features/auth/authReducer";

/** Fold a run of actions onto the initial state, the way the dialog would. */
const run = (...actions: readonly AuthAction[]): AuthState =>
  actions.reduce(authReducer, initialAuthState);

const OPEN: AuthAction = { type: "open", pane: "login", url: "", host: "" };

test("the dialog starts closed, on login, with nothing announced", () => {
  expect(initialAuthState.open).toBe(false);
  expect(initialAuthState.pane).toBe("login");
  expect(initialAuthState.announce).toBe("");
  expect(initialAuthState.doneTitle).toBe("You are in.");
});

test("open carries the start form's address and announces the heading", () => {
  const state = run({
    type: "open",
    pane: "signup",
    url: "https://acme.com/",
    host: "acme.com",
  });
  expect(state.open).toBe(true);
  expect(state.pane).toBe("signup");
  expect(state.url).toBe("https://acme.com/");
  expect(state.host).toBe("acme.com");
  expect(state.announce).toBe("Create your account");
});

test("a pane change clears the message and the invalid flag, and trims the email along", () => {
  const state = run(
    OPEN,
    { type: "email", value: "  someone@acme.com  " },
    { type: "flag", field: "email", text: "Enter your email." },
    { type: "goto", pane: "signup" },
  );
  expect(state.email).toBe("someone@acme.com");
  expect(state.message).toBeNull();
  expect(state.invalid).toBeNull();
});

test("a note lands on the new pane as a success message", () => {
  const state = run(OPEN, {
    type: "goto",
    pane: "login",
    note: "Password changed. Log in with the new one.",
  });
  expect(state.message).toEqual({ text: "Password changed. Log in with the new one.", ok: true });
  expect(state.announce).toBe("Log in to Upcause");
});

test("the code pane's heading depends on why the code was sent", () => {
  expect(run(OPEN, { type: "to-code", reason: "signup" }).announce).toBe("Confirm your email");
  expect(run(OPEN, { type: "to-code", reason: "reset" }).announce).toBe("Enter your reset code");
});

test("to-code empties the field it is about to ask for", () => {
  const state = run(
    OPEN,
    { type: "type-code", value: "1234" },
    { type: "to-code", reason: "reset" },
  );
  expect(state.typed).toBe("");
  expect(state.pane).toBe("code");
  expect(state.reason).toBe("reset");
});

test('"Use a different email" goes back to where the code was asked for', () => {
  expect(backPane("reset")).toBe("forgot");
  expect(backPane("signup")).toBe("signup");

  const resetting = run(OPEN, { type: "to-code", reason: "reset" }, { type: "back" });
  expect(resetting.pane).toBe("forgot");

  const signing = run(OPEN, { type: "to-code", reason: "signup" }, { type: "back" });
  expect(signing.pane).toBe("signup");
});

test("a verified reset code is held for the reset pane", () => {
  const state = run(
    OPEN,
    { type: "to-code", reason: "reset" },
    { type: "verified", code: "123456" },
  );
  expect(state.pane).toBe("reset");
  expect(state.code).toBe("123456");
});

test("entering writes the done pane's own heading and announces it", () => {
  const state = run(OPEN, { type: "entered", title: "You are logged in.", text: "" });
  expect(state.pane).toBe("done");
  expect(state.doneTitle).toBe("You are logged in.");
  expect(state.doneText).toBe("");
  expect(state.announce).toBe("You are logged in.");
});

test("typing in the code field keeps six digits and nothing else", () => {
  expect(sanitiseCode("12a34b")).toBe("1234");
  expect(sanitiseCode("1234567")).toBe("123456");
  expect(sanitiseCode(" 12 34 ")).toBe("1234");
  expect(run(OPEN, { type: "type-code", value: "9x8y7z6w5v4u" }).typed).toBe("987654");
});

test("a keystroke clears the red boxes and the message under them", () => {
  const state = run(
    OPEN,
    { type: "to-code", reason: "signup" },
    { type: "flag", field: "code", text: "Enter all 6 digits." },
    { type: "type-code", value: "1" },
  );
  expect(state.invalid).toBeNull();
  expect(state.message).toBeNull();
});

test("the ringed cell is the next empty one, and the last one when the code is full", () => {
  expect(atIndex("")).toBe(0);
  expect(atIndex("123")).toBe(3);
  expect(atIndex("12345")).toBe(5);
  expect(atIndex("123456")).toBe(5);
});

test("resending empties the field without touching the pane", () => {
  const state = run(
    OPEN,
    { type: "to-code", reason: "signup" },
    { type: "type-code", value: "123" },
    { type: "resent" },
  );
  expect(state.typed).toBe("");
  expect(state.pane).toBe("code");
});

test("an empty message clears the paragraph instead of rendering nothing", () => {
  const told = run(OPEN, { type: "tell", text: "A new code is on its way.", ok: true });
  expect(told.message).toEqual({ text: "A new code is on its way.", ok: true });
  expect(authReducer(told, { type: "tell", text: "" }).message).toBeNull();
});

test("closing forgets the code and the passwords, and remembers everything else", () => {
  const open = run(
    { type: "open", pane: "signup", url: "https://acme.com/", host: "acme.com" },
    { type: "email", value: "someone@acme.com" },
    { type: "to-code", reason: "reset" },
    { type: "type-code", value: "123456" },
    { type: "verified", code: "123456" },
  );
  const closed = authReducer(open, { type: "close" });

  expect(closed.open).toBe(false);
  expect(closed.typed).toBe("");
  expect(closed.code).toBe("");
  // The panes are keyed on this: a bump is what empties the password fields and the eye toggles.
  expect(closed.generation).toBe(open.generation + 1);

  expect(closed.email).toBe("someone@acme.com");
  expect(closed.pane).toBe("reset");
  expect(closed.url).toBe("https://acme.com/");
  expect(closed.host).toBe("acme.com");
  expect(closed.reason).toBe("reset");
});

test("the email check reads the trimmed value and names the two failures apart", () => {
  expect(checkEmail("  someone@acme.com ")).toEqual({ ok: true, value: "someone@acme.com" });
  expect(checkEmail("   ")).toEqual({
    ok: false,
    field: "email",
    text: "Enter your email.",
  });
  expect(checkEmail("someone@acme")).toEqual({
    ok: false,
    field: "email",
    text: "That does not look like an email address. Try something like you@your-site.com.",
  });
  expect(checkEmail("some one@acme.com").ok).toBe(false);
});

test("the password check is never trimmed and counts against its own minimum", () => {
  expect(checkPassword("  ", 1)).toEqual({ ok: true, value: "  " });
  expect(checkPassword("", 1)).toEqual({
    ok: false,
    field: "password",
    text: "Enter your password.",
  });
  expect(checkPassword("1234567", 8)).toEqual({
    ok: false,
    field: "password",
    text: "Use at least 8 characters.",
  });
  expect(checkPassword("12345678", 8).ok).toBe(true);
});

test("busy is dialog-wide and survives nothing else", () => {
  const busy = run(OPEN, { type: "busy", busy: true });
  expect(busy.busy).toBe(true);
  expect(authReducer(busy, { type: "busy", busy: false }).busy).toBe(false);
});
