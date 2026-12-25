import type { Metadata } from "next";
import type { ReactElement } from "react";
import { EmptyState } from "@/features/console/kit";
import { IDS } from "@/lib/a11y/ids";

export const metadata: Metadata = { title: "Status" };

/**
 * `/status/[slug]` — placeholder. Stream I replaces this one file with `<PublicStatusPage/>`
 * (54 §12.2).
 *
 * The shape it must take is §7.2.3's: keep the shell static and resolve `params` **inside** a
 * `<Suspense>`, whose body calls the `'use cache'` reader in `lib/api/server.ts`
 * (`cacheLife("minutes")`, `cacheTag("status-page:" + slug)`). An unknown slug renders the
 * design's own not-found body and must **not** call `notFound()` — from inside a streamed hole
 * that returns HTTP 200 anyway (§3 rule 2).
 *
 * This placeholder reads nothing, so it needs no boundary; `loading.tsx` is already in place
 * for the version that does.
 */
export default function StatusPage(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <EmptyState text="Coming soon in this build." />
    </main>
  );
}
