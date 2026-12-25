import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call/contacts` — placeholder. Stream G replaces this one file with `<ContactsView/>` (54 §10.4). */
export default function ContactsPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="My contacts" description="Coming soon in this build." />
    </Box>
  );
}
