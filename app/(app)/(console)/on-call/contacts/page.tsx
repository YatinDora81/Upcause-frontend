import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ContactsView } from "@/features/console/oncall";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL["on-call"] };

/** `/on-call/contacts` — 54 §10.4. A static shell; the two columns read the store (§7.2). */
export default function ContactsPage(): ReactElement {
  return <ContactsView />;
}
