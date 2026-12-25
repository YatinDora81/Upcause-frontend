"use client";

import { useSyncExternalStore, type ReactElement } from "react";
import { IDS } from "@/lib/a11y/ids";
import { cx } from "@/lib/cx";
import { toastStore } from "@/lib/store/toastStore";

/**
 * 50 §4.3 / 52 §1.22 — `<div id="toasts" role="status" aria-live="polite">`, a direct child of
 * `<body>`. The container must be in the server HTML and **empty** (§7.3): a live region only
 * announces nodes added after it is already in the document.
 *
 * The `<i>` is the tone dot and the `<span>` is the text — `.toast` is `align-items:baseline`,
 * so wrapping either one shifts the dot.
 */
export function Toaster(): ReactElement {
  const toasts = useSyncExternalStore(
    toastStore.subscribe,
    toastStore.getSnapshot,
    toastStore.getServerSnapshot,
  );

  return (
    <div id={IDS.toasts} role="status" aria-live="polite">
      {toasts.map((item) => (
        <div key={item.id} className={cx("toast", item.tone)}>
          <i />
          <span>{item.text}</span>
        </div>
      ))}
    </div>
  );
}
