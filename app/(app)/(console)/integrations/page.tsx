import type { Metadata } from "next";
import type { ReactElement } from "react";
import { IntegrationsView } from "@/features/console/integrations";
import { LABEL } from "@/lib/constants/nav";

/** §3 rule 6 — the `"%s · Upcause"` template lives on `(app)/layout.tsx`. Never `generateMetadata`. */
export const metadata: Metadata = { title: LABEL.integrations };

/**
 * `/integrations` — 54 §11.1.
 *
 * A static shell: the page is prerendered and the store-driven body renders client-side
 * (§7.2), so there is nothing async here and nothing to await.
 */
export default function IntegrationsPage(): ReactElement {
  return <IntegrationsView />;
}
