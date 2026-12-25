import type { Metadata } from "next";
import type { ReactElement } from "react";
import { AuditTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/audit` — the Audit log tab (55 §C.6). A static shell. */
export default function SettingsAuditPage(): ReactElement {
  return <AuditTab />;
}
