import type { Metadata } from "next";
import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.assistant };

/** `/assistant` — placeholder. Stream H replaces this one file with `<AssistantView/>` (55 §B). */
export default function AssistantPage(): ReactElement {
  return (
    <>
      <PageHead title={LABEL.assistant} />
      <Box as="section">
        <EmptyState title={LABEL.assistant} description="Coming soon in this build." />
      </Box>
    </>
  );
}
