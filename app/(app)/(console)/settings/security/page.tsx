import type { Metadata } from "next";
import type { ReactElement } from "react";
import { SecurityTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/security` — SSO domains and API keys. A static shell. */
export default function SettingsSecurityPage(): ReactElement {
  return <SecurityTab />;
}
