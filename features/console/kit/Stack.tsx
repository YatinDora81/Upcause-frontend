import type { ReactElement, ReactNode } from "react";
import type { PrimitiveTag } from "@/components/kit";
import { cx } from "@/lib/cx";

export interface StackProps {
  readonly as?: PrimitiveTag;
  readonly className?: string;
  readonly children?: ReactNode;
}

/** 00 §6.2 — `.stack`, a 16px vertical grid that does not stretch its last child. */
export function Stack({ as: Tag = "div", className, children }: StackProps): ReactElement {
  return <Tag className={cx("stack", className)}>{children}</Tag>;
}
