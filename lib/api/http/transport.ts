/**
 * A `Result`-returning `fetch`. It never throws, never rejects, and never leaks a `Response`
 * past its own boundary — §5's first invariant is that the contracts are transport-free, so this
 * file is the only one in `lib/api/` that knows `fetch` exists.
 *
 * It is isomorphic on purpose: `lib/api/server.ts` calls the same seam from inside a `use cache`
 * scope, so nothing here may touch `window`, `document`, `cookies()` or `headers()`.
 */

import type { ErrorCode, Result } from "../contracts/result";
import { err, ok } from "../contracts/result";

export type QueryValue = string | number | boolean | undefined;
export type Query = Readonly<Record<string, QueryValue>>;

export interface Transport {
  get<T>(path: string, query?: Query): Promise<Result<T>>;
  post<T>(path: string, body?: unknown, query?: Query): Promise<Result<T>>;
  patch<T>(path: string, body?: unknown): Promise<Result<T>>;
  put<T>(path: string, body?: unknown): Promise<Result<T>>;
  del<T>(path: string, query?: Query): Promise<Result<T>>;
}

/** Statuses with a named `ErrorCode`. Anything else: 5xx → `server`, the rest → `unknown`. */
const BY_STATUS: Readonly<Record<number, ErrorCode>> = {
  400: "validation",
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  422: "validation",
  429: "rate_limited",
  501: "not_implemented",
};

export const codeForStatus = (status: number): ErrorCode => {
  if (status === 0) return "network";
  const named = BY_STATUS[status];
  if (named !== undefined) return named;
  return status >= 500 ? "server" : "unknown";
};

interface Problem {
  message?: unknown;
  error?: unknown;
  fields?: unknown;
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");

const fieldsOf = (value: unknown): Record<string, string> | undefined => {
  if (typeof value !== "object" || value === null) return undefined;
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof raw === "string") out[key] = raw;
  }
  return Object.keys(out).length > 0 ? out : undefined;
};

const search = (query?: Query): string => {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
};

export function createTransport(baseUrl: string): Transport {
  const root = baseUrl.replace(/\/+$/, "");

  async function send<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Query,
  ): Promise<Result<T>> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const init: RequestInit = { method, headers, credentials: "include" };
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
      init.body = JSON.stringify(body);
    }

    let response: Response;
    try {
      response = await fetch(root + path + search(query), init);
    } catch {
      // status 0 is the contract's "the transport itself failed" (§5.1).
      return err("network", 0);
    }

    let raw = "";
    try {
      raw = await response.text();
    } catch {
      raw = "";
    }

    let parsed: unknown = undefined;
    if (raw !== "") {
      try {
        parsed = JSON.parse(raw) as unknown;
      } catch {
        parsed = undefined;
      }
    }

    if (!response.ok) {
      const problem: Problem =
        typeof parsed === "object" && parsed !== null ? (parsed as Problem) : {};
      return err(
        codeForStatus(response.status),
        response.status,
        text(problem.message) || text(problem.error),
        fieldsOf(problem.fields),
      );
    }

    // 204 and an empty 200 both mean `Result<void>`; everything else is the parsed body.
    return ok(parsed as T);
  }

  return {
    get: <T>(path: string, query?: Query) => send<T>("GET", path, undefined, query),
    post: <T>(path: string, body?: unknown, query?: Query) =>
      send<T>("POST", path, body ?? {}, query),
    patch: <T>(path: string, body?: unknown) => send<T>("PATCH", path, body ?? {}),
    put: <T>(path: string, body?: unknown) => send<T>("PUT", path, body ?? {}),
    del: <T>(path: string, query?: Query) => send<T>("DELETE", path, undefined, query),
  };
}
