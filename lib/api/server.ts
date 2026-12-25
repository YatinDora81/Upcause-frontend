/**
 * §5.7 — the **only** `use cache` in the app, and the only `server-only` module.
 *
 * Both readers take an already-resolved string. Never hand one an unresolved
 * `params`/`searchParams` promise: it hangs the build for ~54 s (§7.2.7). Nothing reachable from
 * inside these scopes may call `cookies()`, `headers()` or `draftMode()` — that combination
 * passes `next build` and dies under `next start` (§7.2.6).
 */

import "server-only"; // Next aliases this internally; no install needed
import { cacheLife, cacheTag } from "next/cache";
import { createApi } from "./index";
import { quantise, systemClock } from "@/lib/clock";
import type { Result } from "./contracts/result";
import type { AckSnapshotDto, PublicStatusSnapshotDto } from "./contracts/wire";

export async function getPublicStatusPage(
  slug: string,
): Promise<Result<PublicStatusSnapshotDto | null>> {
  "use cache"; // NO cookies()/headers() in here, ever — incl. transitively
  cacheLife("minutes"); // explicit lifetime, always
  cacheTag(`status-page:${slug}`); // slug is an already-RESOLVED string, never a promise
  // Date.now() inside a `use cache` scope is explicitly allowed under cacheComponents. [verified]
  return createApi(quantise(systemClock)).statusPages.publicPage(slug);
}

export async function getAckSnapshot(id: string): Promise<Result<AckSnapshotDto | null>> {
  "use cache";
  cacheLife("seconds"); // an ack must not be stale
  cacheTag(`incident:${id}`);
  return createApi(quantise(systemClock, 1_000)).ack.snapshot(id);
}
