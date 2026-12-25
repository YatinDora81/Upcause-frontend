import type { Metadata } from "next";
import type { ReactElement } from "react";
import { EmptyState } from "@/features/console/kit";
import { IDS } from "@/lib/a11y/ids";

export const metadata: Metadata = { title: "Ack" };

/**
 * `/ack/[id]` — placeholder. Stream I replaces this one file with `<AcknowledgeView/>` (53 §2).
 *
 * **Zero side effects on GET**, now and after it is filled in: mail scanners open links, so
 * only `<AcknowledgeButton>` ever acknowledges, and it does so with `via: "link"`. The real
 * version keeps the shell static and resolves `params` inside the `<Suspense>` boundary
 * `loading.tsx` provides (§7.2.3).
 */
export default function AckPage(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <EmptyState text="Coming soon in this build." />
    </main>
  );
}
