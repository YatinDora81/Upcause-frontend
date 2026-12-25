import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { AckSkeleton, AcknowledgeView } from "@/features/console/public";

export const metadata: Metadata = { title: "Ack" };

/**
 * `/ack/[id]` — 53 §2. Static shell, one hole (§3).
 *
 * **Zero side effects on GET**: mail scanners open links, so the page only ever *reads*
 * `ack.snapshot()`, and `<AcknowledgeButton>` is the one thing that acknowledges — with
 * `via: "link"`. `params` resolves inside the boundary (§7.2.3), never at the top of the page.
 */
export default function AckPage({ params }: PageProps<"/ack/[id]">): ReactElement {
  return (
    <Suspense fallback={<AckSkeleton />}>
      {params.then(({ id }) => (
        <AcknowledgeView id={id} />
      ))}
    </Suspense>
  );
}
