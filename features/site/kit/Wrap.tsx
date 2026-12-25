import type { ReactElement, ReactNode } from "react";
import type { PrimitiveTag } from "@/components/kit";
import { cx } from "@/lib/cx";

export interface WrapProps {
  readonly as?: PrimitiveTag;
  /** `split` on `#faq`, `hero-copy` and `hv hv-pixel` on the hero (20 §5.1). */
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * 00 §6.1 — `.wrap{width:min(100% - 40px,1160px);margin-inline:auto}`.
 *
 * The marketing page's only measure. It is deliberately **not** folded into `Section`: `#tonight`
 * puts its `.wrap` outside the section element, and `#faq` needs `.wrap.split` (23 §5.0).
 */
export function Wrap({ as: Tag = "div", className, children }: WrapProps): ReactElement {
  return <Tag className={cx("wrap", className)}>{children}</Tag>;
}
