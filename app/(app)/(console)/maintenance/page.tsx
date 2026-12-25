import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MaintenanceView } from "@/features/console/maintenance";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.maintenance };

/**
 * `/maintenance` — 54 §11.2. A static shell (§7.2): the header, the table and the window
 * dialog all read the store, so the whole body is the client view.
 */
export default function MaintenancePage(): ReactElement {
  return <MaintenanceView />;
}
