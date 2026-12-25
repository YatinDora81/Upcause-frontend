import type { Metadata } from "next";
import type { ReactElement } from "react";
import { AssistantView } from "@/features/console/assistant";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.assistant };

/**
 * `/assistant` — a static shell (§7.2). The transcript, the team's switch and the token meter
 * are all store state, so the whole body is the client view (55 §B).
 */
export default function AssistantPage(): ReactElement {
  return <AssistantView />;
}
