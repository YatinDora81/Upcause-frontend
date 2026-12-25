import type { ReactElement } from "react";
import { BareHeader } from "@/features/console/shell";

/**
 * 52 §3 / 50 §5.1 — `bare(inner, wide)`: `div.bare > header.bare-top` and nothing else.
 *
 * No store, no sidebar, no breadcrumb, no palette, no Demo. `ConsoleProvider` deliberately
 * lives one group over, in `(console)/layout.tsx`, so `/plans`, `/status/[slug]` and
 * `/ack/[id]` never ship the mock store (§7.1.2).
 *
 * The `wide` flag is per route, so each page renders its own
 * `<main class="bare-in [wide]" id="main">` rather than the layout guessing.
 */
export default function BareLayout({ children }: LayoutProps<"/">): ReactElement {
  return (
    <div className="bare">
      <BareHeader />
      {children}
    </div>
  );
}
