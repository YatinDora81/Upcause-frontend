import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/sso` — placeholder. Stream H replaces this one file with `<SsoTab/>` (55 §C.4). */
export default function SsoPage(): ReactElement {
  return (
    <Box as="section">
      <EmptyState title="Single sign-on" description="Coming soon in this build." />
    </Box>
  );
}
