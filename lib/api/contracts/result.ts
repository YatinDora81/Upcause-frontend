/**
 * §5.1. **Errors are returned, never thrown.**
 *
 * A thrown error loses its prototype and its custom properties crossing a `use cache` / RSC
 * serialization boundary (`nextjs-16-notes.md` §1); the auth layer needs a three-way,
 * status-dependent message fallback; and a `need('member')` denial is expected control flow.
 */

export type ErrorCode =
  | "network" // the transport itself failed; status === 0
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "rate_limited"
  | "server"
  | "not_implemented"
  | "unknown";

export interface ApiError {
  readonly code: ErrorCode;
  /** HTTP status. 0 means the network failed — this selects FAILED in the auth copy fallback. */
  readonly status: number;
  /** Server-supplied, already user-presentable. "" when absent. Never a stack trace. */
  readonly message: string;
  /** Field-level problems keyed by form field name; "_" is the form-level slot. */
  readonly fields?: Readonly<Record<string, string>>;
}

export type Ok<T> = { readonly ok: true; readonly data: T };
export type Err = { readonly ok: false; readonly error: ApiError };
export type Result<T> = Ok<T> | Err;

export const ok = <T>(data: T): Ok<T> => ({ ok: true, data });

export const err = (
  code: ErrorCode,
  status: number,
  message = "",
  fields?: Record<string, string>,
): Err => ({ ok: false, error: { code, status, message, fields } });

export const isOk = <T>(r: Result<T>): r is Ok<T> => r.ok;

export interface Page<T> {
  readonly items: readonly T[];
  readonly cursor: string | null;
  readonly total: number;
}
