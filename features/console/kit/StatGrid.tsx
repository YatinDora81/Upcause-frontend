import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface StatGridProps {
  readonly className?: string;
  readonly children?: ReactNode;
}

/** 50 §3.5 — `.stats`, `auto-fit minmax(180px,1fr)`. The column count is intrinsic; there is
 *  deliberately no breakpoint. */
export function StatGrid({ className, children }: StatGridProps): ReactElement {
  return <div className={cx("stats", className)}>{children}</div>;
}
