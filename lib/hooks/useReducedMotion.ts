"use client";

import { useMediaQuery } from "./useMediaQuery";

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * The replacement for the source's module-scope `reduce` constant.
 *
 * Only for JS-driven motion; declarative animation is already killed by the global
 * `@media (prefers-reduced-motion: reduce)` block in each surface's stylesheet. The 10 s
 * escalation simulator deliberately ignores this, as in the source (§4.10).
 */
export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCED_MOTION_QUERY);
}
