import type { ReactElement } from "react";
import { cx } from "@/lib/cx";
import { vars, type CSSVars } from "@/lib/css-vars";
import { SrOnly } from "@/components/a11y/SrOnly";
import s from "./Skeleton.module.css";

export interface SkeletonProps {
  /** Any CSS length. Defaults to the full width of the container. */
  readonly width?: string;
  /** Any CSS length. Defaults to one line of body text. */
  readonly height?: string;
  /** Any CSS length, including a token: `radius="var(--r3)"`. */
  readonly radius?: string;
  /** Above 1 this draws a paragraph — n bars, the last one short. */
  readonly lines?: number;
  /**
   * Turns the block into the route's single polite announcement. Set it on the **first**
   * skeleton in a `loading.tsx` and nowhere else: §4.10 allows one live region per document,
   * and every unlabelled skeleton is `aria-hidden` so it never reaches the accessibility tree.
   */
  readonly label?: string;
  readonly className?: string;
}

/**
 * A loading placeholder. Net-new — the design has no skeleton, it has `.empty` states — so it
 * is a CSS Module built from tokens (§4.6) and carries no design class name.
 */
export function Skeleton({
  width,
  height,
  radius,
  lines = 1,
  label,
  className,
}: SkeletonProps): ReactElement {
  const style: CSSVars = {};
  if (width !== undefined) style["--sk-w"] = width;
  if (height !== undefined) style["--sk-h"] = height;
  if (radius !== undefined) style["--sk-r"] = radius;

  const count = Math.max(1, Math.trunc(lines));
  const decorative = label === undefined;

  return (
    <span
      className={cx(s["stack"], className)}
      style={vars(style)}
      role={decorative ? undefined : "status"}
      aria-hidden={decorative ? true : undefined}
    >
      {decorative ? null : <SrOnly>{label}</SrOnly>}
      {Array.from({ length: count }, (_unused, i) => (
        <span key={i} className={s["bar"]} />
      ))}
    </span>
  );
}
