import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { getAckSnapshot } from "@/lib/api/server";
import { IDS } from "@/lib/a11y/ids";
import { causeWords } from "@/lib/format/text";
import { AcknowledgeButton } from "./AcknowledgeButton";
import { ACK_COPY } from "./public.copy";

/** 53 §2.2 — also what the page swaps to once the button has run. */
function Settled(): ReactElement {
  return (
    <>
      <h1>{ACK_COPY.settledTitle}</h1>
      <p className="lede">{ACK_COPY.settledLede}</p>
    </>
  );
}

/** The fallback for the route's one hole; `loading.tsx` renders the same thing. */
export function AckSkeleton(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <Skeleton label="Loading this alert" width="260px" height="34px" />
      <Skeleton lines={2} />
      <Skeleton width="160px" height="38px" radius="var(--r2)" />
    </main>
  );
}

export interface AcknowledgeViewProps {
  readonly id: string;
}

/**
 * 53 §2 — `/ack/[id]`, inside `bare(…)` with no `wide` flag: the 440px column.
 *
 * **Zero side effects on GET.** `ack.snapshot()` is a read, and the only writer on this route
 * is `<AcknowledgeButton/>`. Mail scanners open links; the microcopy says exactly that.
 */
export async function AcknowledgeView({ id }: AcknowledgeViewProps): Promise<ReactElement> {
  const result = await getAckSnapshot(id);
  const snapshot = result.ok ? result.data : null;

  return (
    <main className="bare-in" id={IDS.main}>
      {snapshot === null ? (
        <h1>{ACK_COPY.invalid}</h1>
      ) : snapshot.settled ? (
        <Settled />
      ) : (
        <AcknowledgeButton id={snapshot.id} settled={<Settled />}>
          <h1>{ACK_COPY.question}</h1>
          <p className="lede">
            {`${snapshot.name} ${causeWords(snapshot.cause)}${ACK_COPY.ledeTail}`}
          </p>
        </AcknowledgeButton>
      )}
    </main>
  );
}
