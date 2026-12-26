import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SitesView } from "@/features/console/monitors";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.monitors };

/**
 * `/monitors/sites` — certificate and domain expiry, watched once per site (§12).
 * A static route, so it wins over `/monitors/[id]`.
 */
export default function MonitorSitesPage(): ReactElement {
  return <SitesView />;
}
