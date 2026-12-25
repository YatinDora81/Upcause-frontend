import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights/trends` — placeholder. Stream H replaces this one file with `<TrendsView/>` (55 §A.3). */
export default function TrendsPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Trends" description="Coming soon in this build." />
    </Box>
  );
}
