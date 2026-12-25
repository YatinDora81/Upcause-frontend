// Client: `navigator.clipboard` and the toast it raises are both browser-only.
"use client";

import type { ElementType, ReactElement, ReactNode } from "react";
import { Button } from "@/components/kit";
import { cx } from "@/lib/cx";
import { toast } from "@/lib/store/toastStore";

type CopyTag = ElementType<{ className?: string; children?: ReactNode }>;

export interface CopyRowProps {
  /** Shown in the `<code>` and written to the clipboard — the source copies what it displays. */
  readonly value: string;
  /** The button's text. The source always writes "Copy". */
  readonly label?: string;
  /** `<p class="copy">` in 53 §6.7, `<span class="copy">` inside a `.note` in 55 §C.3.1. */
  readonly as?: CopyTag;
  /** Buttons that sit beside Copy, e.g. "Rotate". */
  readonly children?: ReactNode;
  readonly className?: string;
}

/**
 * 52 §4.5 — `ACT.copy`. The source's `try/catch` cannot catch a rejected `writeText` promise,
 * only a missing `navigator.clipboard`; that quirk is kept, so the fallback toast fires exactly
 * where it fired before. Both strings are verbatim, and the failure toast has **no** tone.
 */
export function CopyRow({
  value,
  label = "Copy",
  as: Tag = "p",
  children,
  className,
}: CopyRowProps): ReactElement {
  const copy = (): void => {
    try {
      void navigator.clipboard.writeText(value);
      toast("Copied.", "ok");
    } catch {
      toast("Copy it by hand: your browser blocked the clipboard.");
    }
  };

  return (
    <Tag className={cx("copy", className)}>
      <code>{value}</code>
      <Button label={label} icon="copy" small onClick={copy} />
      {children}
    </Tag>
  );
}
