import type { ElementType, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** `#setup`'s body is an `<ol>`, so the host element has to carry an `id` as well. */
export type BodyTag = ElementType<{ className?: string; id?: string; children?: ReactNode }>;

export interface BodyProps {
  readonly as?: BodyTag;
  readonly id?: string;
  /** `bento`, `cards`, `rules box`, `stage is-down paused` — the layout the body actually uses. */
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * 00 §6.1 — `.body{margin-top:clamp(36px,5vw,60px)}`, the gap between a section head and its
 * content. A **class**, not the element: every call site composes it onto a node that already
 * has a layout class, which is why `className` comes first in the join.
 */
export function Body({ as: Tag = "div", id, className, children }: BodyProps): ReactElement {
  return (
    <Tag id={id} className={cx(className, "body")}>
      {children}
    </Tag>
  );
}
