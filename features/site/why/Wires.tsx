import type { ReactElement } from "react";
import { WIRES } from "./why.data";

/**
 * 21 §2.5 — four thin lines from rows of the alert out to the four questions. Decorative, so
 * the whole `<svg>` is `aria-hidden`; `.wires` is repositioned and then hidden outright at the
 * narrow breakpoints.
 *
 * One `<path>` with five subpaths and three `<circle>`s: only three of the five anchors get a
 * dot. `preserveAspectRatio` is deliberately not set.
 */
export function Wires(): ReactElement {
  return (
    <svg className="wires" viewBox="0 0 110 480" aria-hidden="true">
      <path d={WIRES.path} />
      {WIRES.dots.map((y) => (
        <circle cx="0" cy={y} r="2.5" key={y} />
      ))}
    </svg>
  );
}
