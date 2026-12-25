import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL["status-pages"] };

/** `/status-pages` — placeholder. Stream G replaces this one file with `<StatusPagesView/>` (54 §12.1). */
export default function StatusPagesPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL["status-pages"]} />
      <Box as="section">
        <EmptyState title={LABEL["status-pages"]} description="Coming soon in this build." />
      </Box>
    </>
  );
}
