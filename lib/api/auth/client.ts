/**
 * §5.10 — the second, smaller seam. 40 §4.5 verbatim in behaviour.
 *
 * `AUTH_API` is `""` in the shipped config, which is **demo mode**: every call is one 600 ms
 * timeout that resolves `{ ok: true }`. No jitter, no simulated failure, and `isDemo()` is what
 * puts the `.auth-demo` note on screen.
 *
 * Two rules the panes depend on and must not re-derive:
 *   • a 2xx whose body does not parse counts as SUCCESS;
 *   • a transport failure returns `status: 0`, which selects `FAILED` rather than the
 *     endpoint-specific message in `authMessage()`.
 */

import { AUTH_API } from "@/lib/config";
import type { Reason } from "./copy";

export type AuthResult = { ok: true } | { ok: false; status: number; error: string };

export type { Reason };

export const isDemo = (): boolean => !AUTH_API;

/** 40 §4.2: the fake request is exactly one 600 ms timeout, for every endpoint. */
const DEMO_DELAY_MS = 600;

/** The email check the dialog validates against, before anything is sent (40 §4.4). */
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Body {
  ok?: unknown;
  error?: unknown;
}

export async function call(path: string, data: unknown): Promise<AuthResult> {
  if (!AUTH_API) {
    await new Promise<void>((done) => setTimeout(done, DEMO_DELAY_MS));
    return { ok: true };
  }

  try {
    const res = await fetch(AUTH_API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    let parsed: unknown = null;
    try {
      parsed = (await res.json()) as unknown;
    } catch {
      parsed = null;
    }
    const body: Body | null =
      typeof parsed === "object" && parsed !== null ? (parsed as Body) : null;

    // Success is HTTP ok AND not `{ ok: false }` in the body. A non-JSON 2xx is a success.
    if (res.ok && body?.ok !== false) return { ok: true };

    return {
      ok: false,
      status: res.status,
      error: typeof body?.error === "string" ? body.error : "",
    };
  } catch {
    return { ok: false, status: 0, error: "" };
  }
}

export const login = (email: string, password: string) => call("/login", { email, password });

export const signup = (email: string, password: string, url: string) =>
  call("/signup", { email, password, url });

export const verify = (email: string, code: string, reason: Reason) =>
  call("/verify", { email, code, reason });

export const resend = (email: string, reason: Reason) => call("/resend", { email, reason });

export const forgot = (email: string) => call("/forgot", { email });

export const reset = (email: string, code: string, password: string) =>
  call("/reset", { email, code, password });

export const google = (credential: string, url: string) => call("/google", { credential, url });
