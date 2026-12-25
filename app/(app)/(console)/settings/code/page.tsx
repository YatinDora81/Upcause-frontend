import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/code` — placeholder. Stream H replaces this one file with `<CodeTab/>` (55 §C.3). */
export default function CodePage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Monitors as code" description="Coming soon in this build." />
    </Box>
  );
}
