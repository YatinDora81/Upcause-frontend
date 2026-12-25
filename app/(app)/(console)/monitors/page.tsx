import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

/** §3 rule 6 — the `"%s · Upcause"` template lives on `(app)/layout.tsx`. Never `generateMetadata`. */
export const metadata: Metadata = { title: LABEL.monitors };

/**
 * `/monitors` — placeholder. Stream F replaces this one file with `<MonitorsView/>` (53 §4).
 *
 * A static shell: the page is prerendered and the store-driven body renders client-side
 * (§7.2), so there is nothing async here and nothing to await.
 */
export default function MonitorsPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.monitors} />
      <Box as="section">
        <EmptyState title={LABEL.monitors} description="Coming soon in this build." />
      </Box>
    </>
  );
}
