import type { Metadata } from "next";
import type { ReactElement } from "react";
import { MapView } from "@/features/console/insights";
import { LABEL } from "@/lib/constants/nav";

export const metadata: Metadata = { title: LABEL.insights };

/** `/insights/map` — a static shell; the region rollup is a client read (55 §A.4). */
export default function MapPage(): ReactElement {
  return <MapView />;
}
