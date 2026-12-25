import type { ReactElement, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Icon, type IconName } from "./Icon";

export interface ChipProps {
  readonly label: ReactNode;
  readonly icon?: IconName;
  /** `"button"` is the console's `button.chip` (30px tall, hoverable) — 00 §6.2. */
  readonly as?: "span" | "button";
  readonly className?: string;
  /** Only meaningful with `as="button"`; supplying it makes the *caller* a client component. */
  readonly onClick?: () => void;
}

/** 52 §1.5 — `chip(t, i)`. */
export function Chip({ label, icon, as = "span", className, onClick }: ChipProps): ReactElement {
  const inner = (
    <>
      {icon === undefined ? null : <Icon name={icon} />}
      {label}
    </>
  );

  return as === "button" ? (
    <button type="button" className={cx("chip", className)} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <span className={cx("chip", className)}>{inner}</span>
  );
}
