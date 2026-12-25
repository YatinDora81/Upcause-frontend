"use client";

import { useLayoutEffect, useRef, type ReactElement, type ReactNode } from "react";
import { Icon } from "@/components/kit";
import { IDS } from "@/lib/a11y/ids";

export interface DialogProps {
  readonly title: string;
  /** `dialog.wide` — 720px instead of 560px (50 §4.2). */
  readonly wide?: boolean;
  /** 52 §1.21 `keep` — re-render the open dialog without moving focus. */
  readonly keepFocus?: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

/** 52 §1.21 — "the first enabled input/select/textarea". */
const FIELD = "input:not([type=hidden]):not([readonly]),select,textarea";

/**
 * 52 §1.21 — the one `<dialog id="dlg">`, opened with the native modal API so the backdrop,
 * the top layer, the focus trap and Escape all come from the platform.
 *
 * `open` is never a prop: setting the attribute produces a non-modal dialog with no backdrop
 * and no focus trap. The element is opened imperatively and closed by unmounting.
 */
export function Dialog({
  title,
  wide = false,
  keepFocus = false,
  onClose,
  children,
}: DialogProps): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      // Leaves the top layer deliberately, before React detaches the node.
      if (el.open) el.close();
    };
  }, []);

  // Once, after `showModal()`. The source re-ran this on every `openDlg` because it rebuilt the
  // body with `innerHTML`; React keeps the body mounted, so a re-focus would only steal the
  // caret from whatever the user is typing in (§7.1.8).
  useLayoutEffect(() => {
    if (keepFocus) return;
    const el = ref.current;
    if (!el) return;
    const target =
      el.querySelector<HTMLElement>("[autofocus]") ?? el.querySelector<HTMLElement>(FIELD);
    target?.focus();
  }, [keepFocus]);

  return (
    <dialog
      id={IDS.dialog}
      ref={ref}
      className={wide ? "wide" : undefined}
      aria-labelledby={IDS.dialogTitle}
      /**
       * Escape is handled through `cancel`, never `close`.
       *
       * `el.close()` fires `close` as a *queued task*, so the cleanup below — which closes the
       * element before React detaches it — would deliver a `close` event one task later and
       * clear the store entry. Under StrictMode's double-invoked layout effect that lands
       * after the second `showModal()`, which is why no dialog in the console could open.
       * `cancel` fires only for a user dismissal and never for a programmatic close.
       */
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      // 52 §8 — only a click that lands on the dialog element itself is the backdrop.
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dh">
        <h2 id={IDS.dialogTitle}>{title}</h2>
        <button className="x" type="button" aria-label="Close" onClick={onClose}>
          <Icon name="x" />
        </button>
      </div>
      <div className="db">{children}</div>
    </dialog>
  );
}
