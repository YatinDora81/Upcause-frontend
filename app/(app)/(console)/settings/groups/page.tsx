import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/groups` — placeholder. Stream H replaces this one file with `<GroupsTab/>` (55 §C.8). */
export default function GroupsPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Groups and tags" description="Coming soon in this build." />
    </Box>
  );
}
