import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights` — the Overview tab. Stream H replaces this one file with `<OverviewView/>` (55 §A.2). */
export default function InsightsOverviewPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Overview" description="Coming soon in this build." />
    </Box>
  );
}
