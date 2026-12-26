import type { Metadata } from "next";
import type { ReactElement } from "react";
import { ConsoleProvider } from "@/features/console/providers";
import { DialogHost } from "@/features/console/overlays";
import { PlansView } from "@/features/console/public";

export const metadata: Metadata = { title: "Plans" };

/**
 * `/plans` — design v4 §19. Bare chrome, but checkout needs the console store, so the provider
 * and the dialog host mount here rather than in the `(bare)` layout.
 */
export default function PlansPage(): ReactElement {
  return (
    <ConsoleProvider>
      <PlansView />
      <DialogHost />
    </ConsoleProvider>
  );
}
