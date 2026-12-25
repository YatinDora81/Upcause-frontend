import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings` — the Team tab. Stream H replaces this one file with `<TeamTab/>` (55 §C.1). */
export default function TeamPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Team" description="Coming soon in this build." />
    </Box>
  );
}
