/**
 * 51 §1 — the two deterministic number sources the whole demo data set is built from.
 *
 * The implementations moved to `lib/hash.ts` so the views can share them: `lib/api/mock/**` is
 * import-banned outside the seam, and three slices were otherwise forced to keep their own
 * copies of FNV-1a. Re-exported here so the engine's own call sites still read as engine code.
 *
 * The same seed must produce the same numbers forever: that is what makes the synthetic checks,
 * the charts and the ledger's delivery jitter stable across renders, across reloads, and between
 * the server and the browser. `Math.random()` appears nowhere under `lib/api/mock/**` (§5.8).
 */

export { hash, noise } from "@/lib/hash";
