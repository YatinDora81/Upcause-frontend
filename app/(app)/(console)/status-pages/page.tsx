import type { Metadata } from "next";
import type { ReactElement } from "react";
import { StatusPagesView } from "@/features/console/status-pages";
import { LABEL } from "@/lib/constants/nav";

/** §3 rule 6 — the `"%s · Upcause"` template lives on `(app)/layout.tsx`. Never `generateMetadata`. */
export const metadata: Metadata = { title: LABEL["status-pages"] };

/**
 * `/status-pages` — 54 §12.1, the admin side. The public page is `/status/[slug]`.
 *
 * A static shell: the page is prerendered and the store-driven body renders client-side
 * (§7.2), so there is nothing async here and nothing to await.
 */
export default function StatusPagesPage(): ReactElement {
  return <StatusPagesView />;
}
