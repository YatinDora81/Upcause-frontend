import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";

export interface CardProps {
  readonly title: ReactNode;
  readonly action?: ReactNode;
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * 52 §1.9 — `card(title, body, action)`. `header.bh` is always emitted, action or not.
 *
 * `children` is the body **unwrapped**: the caller decides between `div.bb`, `div.scroll` and
 * `div.sum-top`, because `.box>.scroll:first-child` / `:last-child` round the card's corners off
 * the real child list and any extra wrapper silently kills the radius (50 §3.8).
 */
export function Card({ title, action, className, children }: CardProps): ReactElement {
  return (
    <section className={cx("box", className)}>
      <header className="bh">
        <h2>{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}
