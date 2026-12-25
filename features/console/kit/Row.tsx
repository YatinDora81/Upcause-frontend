import type { ReactElement, ReactNode } from "react";
import type { PrimitiveTag } from "@/components/kit";
import { cx } from "@/lib/cx";

export interface RowProps {
  readonly as?: PrimitiveTag;
  /** `.sb` — `justify-content:space-between` (00 §6.2). */
  readonly between?: boolean;
  readonly className?: string;
  readonly children?: ReactNode;
}

/** 00 §6.2 — `.row`, the horizontal cluster: wrap, centre, 8px gap. */
export function Row({
  as: Tag = "div",
  between = false,
  className,
  children,
}: RowProps): ReactElement {
  return <Tag className={cx("row", between && "sb", className)}>{children}</Tag>;
}
