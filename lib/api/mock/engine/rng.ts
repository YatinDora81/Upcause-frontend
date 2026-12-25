/**
 * 51 §1 — the two deterministic number sources the whole demo data set is built from.
 *
 * Ported byte-for-byte. The same seed must produce the same numbers forever: that is what makes
 * the synthetic checks, the charts and the ledger's delivery jitter stable across renders, across
 * reloads, and between the server and the browser. `Math.random()` appears nowhere under
 * `lib/api/mock/**` (§5.8).
 */

/** FNV-1a, 32 bit, returned unsigned. */
export const hash = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** The same number for the same seed — a float in `[0, 1)`. */
export const noise = (n: number): number => {
  let t = (n + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
