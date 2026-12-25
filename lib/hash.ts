/**
 * The two deterministic number sources the demo data is built from (51 §1), ported byte for byte.
 *
 * They live in `lib/` rather than beside the mock engine because both the engine and the views
 * need them, and `lib/api/mock/**` is import-banned outside the seam. Keeping one copy is what
 * guarantees a seed produces the same numbers in the engine, in a component, on the server and
 * in the browser — the moment there are two implementations that stops being true.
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
