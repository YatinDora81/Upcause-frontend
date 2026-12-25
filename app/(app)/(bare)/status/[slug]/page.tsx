import type { Metadata } from "next";
import { Suspense, type ReactElement } from "react";
import { PublicStatusPage, StatusSkeleton } from "@/features/console/public";

export const metadata: Metadata = { title: "Status" };

/**
 * `/status/[slug]` — 54 §12.2. Static shell, one hole (§3).
 *
 * §7.2.3's sanctioned shape for a bare public route: the page itself is synchronous, and
 * `params` is resolved **inside** the boundary, so the resolved string — never the promise
 * (§7.2.7) — reaches `lib/api/server.ts`'s `use cache` reader. An unknown slug renders the
 * design's own not-found body and must **not** call `notFound()`: a streamed hole answers
 * HTTP 200 anyway (§3 rule 2).
 */
export default function StatusPage({ params }: PageProps<"/status/[slug]">): ReactElement {
  return (
    <Suspense fallback={<StatusSkeleton />}>
      {params.then(({ slug }) => (
        <PublicStatusPage slug={slug} />
      ))}
    </Suspense>
  );
}
