import type { Metadata } from "next";
import type { ReactElement } from "react";
import { BillingTab } from "@/features/console/settings";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.settings };

/** `/settings/billing` — plan, usage, invoices. A static shell. */
export default function SettingsBillingPage(): ReactElement {
  return <BillingTab />;
}
