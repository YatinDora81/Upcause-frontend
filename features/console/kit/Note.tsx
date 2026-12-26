import type { CSSProperties, ElementType, ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

/** `PrimitiveTag` from the shared kit carries no `style`; these call sites need one. */
type StyledTag = ElementType<{
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}>;

export interface NoteProps {
  /** `<p>` everywhere except 53 §4.3's `<div class="note bad">` inside the filter bar. */
  readonly as?: StyledTag;
  readonly tone?: "bad" | "warn" | "ok";
  readonly className?: string;
  /**
   * The source writes one-off geometry straight onto the element
   * (`style="margin-top:12px"`, `style="flex:1 1 100%"`); those call sites have no class.
   */
  readonly style?: CSSProperties;
  readonly children?: ReactNode;
}

/** 00 §6.2 — `.note`, the inline explanation block. `.note.bad` is the only modifier. */
export function Note({ as: Tag = "p", tone, className, style, children }: NoteProps): ReactElement {
  return (
    <Tag className={cx("note", tone, className)} style={style}>
      {children}
    </Tag>
  );
}
