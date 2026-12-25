import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/keys` — placeholder. Stream H replaces this one file with `<KeysTab/>` (55 §C.2). */
export default function KeysPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="API keys" description="Coming soon in this build." />
    </Box>
  );
}
