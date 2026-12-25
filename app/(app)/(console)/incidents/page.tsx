import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.incidents };

/** `/incidents` — placeholder. Stream F replaces this one file with `<IncidentsView/>` (53 §7). */
export default function IncidentsPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.incidents} />
      <Box as="section">
        <EmptyState title={LABEL.incidents} description="Coming soon in this build." />
      </Box>
    </>
  );
}
