// ────────────────────────────────────────────────────────────────────────────
//  THE API SEAM. This is the only file that changes when the backend exists.
//
//  Today : NEXT_PUBLIC_API_URL is "" → the in-memory mock.
//  Later : set NEXT_PUBLIC_API_URL → createHttpApi takes over. Nothing else moves,
//          because every caller is typed against UpcauseApi, not against either impl.
//
//  `@/lib/api/mock/*` and `@/lib/api/http/*` are import-banned everywhere else (eslint).
// ────────────────────────────────────────────────────────────────────────────
import type { UpcauseApi } from "./contracts/api";
import { env } from "@/lib/env";
import { systemClock, type Clock } from "@/lib/clock";
import { createMockApi } from "./mock/createMockApi";
import { createHttpApi } from "./http/createHttpApi";

export function createApi(clock: Clock = systemClock): UpcauseApi {
  return env.NEXT_PUBLIC_API_URL
    ? createHttpApi({ baseUrl: env.NEXT_PUBLIC_API_URL, clock })
    : createMockApi({ clock });
}

/** Lazily constructed process-wide instance. Lazy because createMockApi() seeds from the
 *  clock, and that must never happen at module-evaluation time on the server. */
let singleton: UpcauseApi | null = null;
export const api = (): UpcauseApi => (singleton ??= createApi());

export type { UpcauseApi } from "./contracts/api";
export * from "./contracts";
