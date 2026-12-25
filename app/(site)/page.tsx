import type { ReactElement } from "react";
import { ChannelsSection } from "@/features/site/channels";
import { CoverageSection } from "@/features/site/coverage";
import { EscalationSection } from "@/features/site/escalation";
import { FaqSection } from "@/features/site/faq";
import { FeaturesSection } from "@/features/site/features-grid";
import { Hero } from "@/features/site/hero";
import { HowSection } from "@/features/site/how";
import { NeverSection } from "@/features/site/never";
import { PlatformSection } from "@/features/site/platform";
import { SetupSection } from "@/features/site/setup";
import { TonightSection } from "@/features/site/tonight";
import { WhySection } from "@/features/site/why";
import { IDS } from "@/lib/a11y/ids";

/**
 * `/` — the marketing page: twelve top-level blocks in A's order (A 1320–2507).
 *
 * A Server Component with no client code of its own, and no `<Suspense>` anywhere beneath it.
 * The page is fully static by design (§7.2): a boundary appearing on this route would mean a
 * runtime read had leaked into one of the sections.
 *
 * Nothing here wraps the sections. `<main>` is the backdrop's own host — `counter-reset:sec`
 * for the numbered rules and `main::before` for the two rails (12 §18) — so the four CSS
 * backdrop layers need no markup at all, and the fifth, the halftone horizon, is a leaf inside
 * `#tonight`. `.sec` and its `data-mark` are emitted by each section's own `Section`.
 *
 * `#tonight` is the one block whose `.wrap` sits *outside* its section element, so
 * `TonightSection` renders its own wrapper and this file renders the component bare, like the
 * other eleven.
 */
export default function HomePage(): ReactElement {
  return (
    <main id={IDS.main}>
      <Hero />
      <HowSection />
      <WhySection />
      <ChannelsSection />
      <EscalationSection />
      <FeaturesSection />
      <CoverageSection />
      <PlatformSection />
      <NeverSection />
      <SetupSection />
      <FaqSection />
      <TonightSection />
    </main>
  );
}
