"use client";

import { useSyncExternalStore, type ReactElement } from "react";
import { createPortal } from "react-dom";
import { closeDlg, confirmDlg, dialogStore } from "@/lib/store/dialogStore";
import { ConfirmDialog } from "./ConfirmDialog";
import { Dialog } from "./Dialog";

/**
 * 50 §6.1 / 52 §1.21 — `#dlg` is a sibling of `#root`, not a descendant, so it is portaled to
 * `document.body`. There is no server branch to guard: the store's server snapshot is `null`,
 * so the portal is only ever reached from a client event.
 */
export function DialogHost(): ReactElement | null {
  const entry = useSyncExternalStore(
    dialogStore.subscribe,
    dialogStore.getSnapshot,
    dialogStore.getServerSnapshot,
  );

  if (!entry) return null;

  return createPortal(
    <Dialog title={entry.title} wide={entry.wide} keepFocus={entry.keepFocus} onClose={closeDlg}>
      {entry.kind === "confirm" ? (
        <ConfirmDialog
          text={entry.text}
          okLabel={entry.okLabel}
          onConfirm={confirmDlg}
          onCancel={closeDlg}
        />
      ) : (
        entry.node
      )}
    </Dialog>,
    document.body,
  );
}
