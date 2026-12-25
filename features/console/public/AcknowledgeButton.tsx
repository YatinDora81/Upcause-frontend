// Client: the ONLY mutation on `/ack/[id]`. A GET must never acknowledge (53 §2.3).
"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/kit";
import { api } from "@/lib/api";
import { toast } from "@/lib/store";
import { ACK_COPY } from "./public.copy";

export interface AcknowledgeButtonProps {
  readonly id: string;
  /**
   * The server-rendered "Acknowledged." body (§7.1.4). The source's `render()` swapped the
   * whole view after `ACT.ack`, so the prompt's own heading has to go with it.
   */
  readonly settled: ReactNode;
  /** The prompt: `<h1>` and `<p class="lede">`, both server-rendered. */
  readonly children: ReactNode;
}

/** 53 §2.3–2.4 — `data-x="link"` is the ack channel; everywhere else the same action is `"console"`. */
export function AcknowledgeButton({
  id,
  settled,
  children,
}: AcknowledgeButtonProps): ReactElement {
  const [acked, setAcked] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = (): void => {
    if (busy) return;
    setBusy(true);
    void api()
      .incidents.acknowledge(id, "link")
      .then((result) => {
        setBusy(false);
        // 53 §2.4 — missing, resolved or already acknowledged returns silently.
        if (!result.ok) return;
        toast(ACK_COPY.toast, "ok");
        setAcked(true);
      });
  };

  if (acked) return <>{settled}</>;

  return (
    <>
      {children}
      <div>
        <Button kind="btn-f" label={ACK_COPY.button} disabled={busy} onClick={run} />
      </div>
      <p className="micro">{ACK_COPY.micro}</p>
    </>
  );
}
