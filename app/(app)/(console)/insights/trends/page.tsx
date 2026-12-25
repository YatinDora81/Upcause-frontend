import type { Metadata } from "next";
import type { ReactElement } from "react";
import { TrendsView } from "@/features/console/insights";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights/trends` — a static shell; the twelve weeks are a client read (55 §A.3). */
export default function TrendsPage(): ReactElement {
  return <TrendsView />;
}
