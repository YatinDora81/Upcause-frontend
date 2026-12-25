import type { CSSProperties } from "react";

export type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

/**
 * The only sanctioned way to pass custom properties through React's style prop (§4.7).
 *
 * `style={{ "--p": .143 } satisfies CSSVars}` does not work: `satisfies` preserves
 * object-literal freshness, so excess-property checking still rejects `--p` (TS2353).
 */
export const vars = (v: CSSVars): CSSProperties => v;
