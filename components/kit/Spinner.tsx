import type { ReactElement } from "react";
import { cx } from "@/lib/cx";

export interface SpinnerProps {
  /** The source uses `<i>` everywhere except inside a `.tag`, where it is a `<span>`. */
  readonly as?: "i" | "span";
  readonly className?: string;
}

/**
 * 00 §6.1 — `.spin`. Purely decorative and unlabelled, as authored: every call site pairs it
 * with its own visible text ("Sending…", "Collecting evidence from three regions…").
 */
export function Spinner({ as: Tag = "i", className }: SpinnerProps): ReactElement {
  return <Tag className={cx("spin", className)} />;
}
