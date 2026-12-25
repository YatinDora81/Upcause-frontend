import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights/reports` — placeholder. Stream H replaces this one file with `<ReportsView/>` (55 §A.5). */
export default function ReportsPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Reports" description="Coming soon in this build." />
    </Box>
  );
}
