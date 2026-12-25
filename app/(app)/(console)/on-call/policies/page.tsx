import type { Metadata } from "next";
import type { ReactElement } from "react";
import { PoliciesView } from "@/features/console/oncall";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call/policies` — 54 §10.3. No empty state: zero policies renders nothing. */
export default function PoliciesPage(): ReactElement {
  return <PoliciesView />;
}
