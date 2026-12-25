import type { Metadata } from "next";
import type { ReactElement } from "react";
import { IncidentDetailView } from "@/features/console/incidents";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.incidents };

/**
 * `/incidents/[id]` (53 §8).
 *
 * The page **does not await `params`** and takes no props: §7.2.3 keeps the console detail
 * routes fully static, and the client view reads the id with `useParams()`. Awaiting here
 * would turn the whole shell into a request-time render.
 */
export default function IncidentDetailPage(): ReactElement {
  return <IncidentDetailView />;
}
