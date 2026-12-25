"use client";

import { useEffect, useRef, type ReactElement } from "react";
import { Button } from "@/components/kit";

export interface ConfirmDialogProps {
  readonly text: string;
  readonly okLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * 52 §1.21 — the body of `ask()`. The title ("Are you sure?") belongs to `<Dialog>`; the
 * destructive answer is `btn-d` and Cancel is the focused, safe default.
 */
export function ConfirmDialog({
  text,
  okLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps): ReactElement {
  const actions = useRef<HTMLDivElement>(null);

  // React applies `autoFocus` imperatively at mount, while the <dialog> is still `display:none`
  // and `focus()` is a no-op, and `showModal()` then focuses the close button instead. Passive
  // effects run after `<Dialog>`'s layout effect, so the safe choice wins here.
  useEffect(() => {
    const cancel = actions.current?.lastElementChild;
    if (cancel instanceof HTMLElement) cancel.focus();
  }, []);

  return (
    <>
      <p className="lede2">{text}</p>
      <div className="fa" ref={actions}>
        <Button kind="btn-d" label={okLabel} onClick={onConfirm} />
        <Button kind="btn-t" label="Cancel" autoFocus onClick={onCancel} />
      </div>
    </>
  );
}
