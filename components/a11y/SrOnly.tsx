import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface SrOnlyProps {
  readonly as?: "span" | "p" | "div";
  readonly id?: string;
  readonly className?: string;
  readonly children?: ReactNode;
}

/** 00 §5.1 — `.sr`: off-screen but in the accessibility tree, and never `display:none`. */
export function SrOnly({ as: Tag = "span", id, className, children }: SrOnlyProps): ReactElement {
  return (
    <Tag id={id} className={cx("sr", className)}>
      {children}
    </Tag>
  );
}
