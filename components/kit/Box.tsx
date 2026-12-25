import type { ElementType, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

/**
 * A host element for a primitive that only ever sets `className` and `children`. Every
 * intrinsic element's props are optional, so this resolves to "any HTML tag, or a component
 * that takes these two" — which is what `as` means here, without reaching for `any`.
 */
export type PrimitiveTag = ElementType<{ className?: string; children?: ReactNode }>;

export interface BoxProps {
  readonly as?: PrimitiveTag;
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * 00 §6.1 — a section card: one colour and a hairline. Flat here on purpose; the console's
 * top-edge highlight is added by `styles/app/01-base.css`, not by a variant prop.
 */
export function Box({ as: Tag = "div", className, children }: BoxProps): ReactElement {
  return <Tag className={cx("box", className)}>{children}</Tag>;
}
