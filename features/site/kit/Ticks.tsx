import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface TicksProps {
  readonly items: readonly ReactNode[];
  /** `tk3` on the escalation list, `asserts` on the API card (A lines 2069, 2175). */
  readonly className?: string;
}

/**
 * 00 §6.1 — `.ticks`. The checkmark is `li::before`: a 10×6 box with only its bottom and left
 * borders, rotated −45°. No sprite icon, no character, nothing in the accessibility tree.
 */
export function Ticks({ items, className }: TicksProps): ReactElement {
  return (
    <ul className={cx("ticks", className)}>
      {/* The items are arbitrary nodes (some carry `<code>`), so the index is the only key. */}
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
