import type { ReactElement } from "react";
import { DialogHost } from "@/features/console/overlays";
import { ConsoleProvider, FirstRunDialog, SimulationClock } from "@/features/console/providers";
import { Banners, Scrim, Sidebar, TopBar } from "@/features/console/shell";
import { IDS } from "@/lib/a11y/ids";

/**
 * 52 §2, 50 §3 — the console frame, in the source's exact DOM order:
 *
 *     div.app > aside.side#side + div.scrim + div.main > header.top + main.page#main
 *
 * `.scrim` is `.side`'s **immediate** next sibling and nothing may come between them: the only
 * rule that ever shows it is the adjacent-sibling selector `.side.open+.scrim` (50 §R3).
 * `.main` has no CSS of its own — it exists because the second grid column holds two blocks.
 *
 * `ConsoleProvider` sits here rather than in `(app)/layout.tsx` so the three `(bare)` routes
 * never ship the store (§7.1.2). `DialogHost` portals `#dlg` to `document.body`, so its
 * position in this tree is irrelevant to the DOM and relevant only to the chunk.
 */
export default function ConsoleLayout({ children }: LayoutProps<"/">): ReactElement {
  return (
    <ConsoleProvider>
      <div className="app">
        <Sidebar />
        <Scrim />
        <div className="main">
          <TopBar />
          <main className="page" id={IDS.main}>
            <Banners />
            {children}
          </main>
        </div>
      </div>
      <DialogHost />
      <SimulationClock />
      <FirstRunDialog />
    </ConsoleProvider>
  );
}
