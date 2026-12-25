import type { Metadata } from "next";
import type { ReactElement } from "react";
import { IncidentsView } from "@/features/console/incidents";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.incidents };

/**
 * `/incidents` — a static shell (§7.2). The stat row, the state filter and the table all read
 * the store, so the whole body is the client view (53 §7).
 */
export default function IncidentsPage(): ReactElement {
  return <IncidentsView />;
}
