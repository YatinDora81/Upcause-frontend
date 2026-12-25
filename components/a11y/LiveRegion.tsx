"use client";

import { useCallback, useState, type ReactElement, type ReactNode } from "react";
import { AnnounceContext, type Announce } from "@/lib/hooks/useAnnounce";
import { IDS } from "@/lib/a11y/ids";

export interface LiveRegionProps {
  /** The rest of the document. Server subtrees pass straight through as a prop. */
  readonly children?: ReactNode;
  readonly id?: string;
}

/**
 * 20 §1 — `<p class="sr" id="live" role="status"></p>`, the second child of `<body>` on `(site)`,
 * and the provider every `useAnnounce()` caller resolves to.
 *
 * `role="status"` alone, exactly as authored: it already implies `aria-live="polite"`, and the
 * node must be **empty on the server** (§7.3) so the first announcement is a change, not initial
 * content a screen reader skips.
 */
export function LiveRegion({ children, id = IDS.live }: LiveRegionProps): ReactElement {
  const [message, setMessage] = useState("");
  const announce = useCallback<Announce>((text) => setMessage(text), []);

  return (
    <>
      <p className="sr" id={id} role="status">
        {message}
      </p>
      <AnnounceContext value={announce}>{children}</AnnounceContext>
    </>
  );
}
