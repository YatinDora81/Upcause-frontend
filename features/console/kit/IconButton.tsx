// Client: every call site passes an `onClick`, and `.theme`/`.iconb`/`.x` exist only to be pressed.
"use client";

import type { ButtonHTMLAttributes, ReactElement } from "react";
import { Icon, type IconName } from "@/components/kit";
import { cx } from "@/lib/cx";

/** 00 §6.2 — one rule paints all three; only `.theme` adds the inset hairline. */
export type IconButtonVariant = "theme" | "icon" | "close";

const CLASS: Readonly<Record<IconButtonVariant, string>> = {
  theme: "theme",
  icon: "iconb",
  close: "x",
};

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "children" | "type" | "aria-label"
> {
  readonly variant: IconButtonVariant;
  readonly icon: IconName;
  /** Required: the button has no text, so this is its whole accessible name. */
  readonly label: string;
  readonly className?: string;
}

/** 00 §6.2 — the 32×32 square icon button: theme toggle, sidebar overflow, dialog close. */
export function IconButton({
  variant,
  icon,
  label,
  className,
  ...rest
}: IconButtonProps): ReactElement {
  return (
    <button {...rest} type="button" className={cx(CLASS[variant], className)} aria-label={label}>
      <Icon name={icon} />
    </button>
  );
}
