import type { ReactElement } from "react";
import { Section, SectionHead, Wrap } from "@/features/site/kit";
import { DemoStage } from "./DemoStage";
import { HOW_COPY } from "./how.data";

/**
 * 21 §1 — "One night, minute by minute."
 *
 * A server shell. Only `<DemoStage>` is a client component, so the heading, the lede and the
 * section chrome ship as markup with no JavaScript behind them.
 *
 * `first` is the modifier for the first content section after the hero. Both ids exist and
 * both matter: the section is `#how`, but every "How it works" nav link points at `#demo`,
 * the stage inside it (21 §4.1).
 *
 * 21 §1.12, carried over from the source: TRUST SLOT. Put one real customer quote or real
 * logos **after** this section when you have them. Do not invent them.
 */
export function HowSection(): ReactElement {
  return (
    <Section id="how" mark={HOW_COPY.mark} first>
      <Wrap>
        <SectionHead title={HOW_COPY.title} lede={HOW_COPY.lede} />
        <DemoStage />
      </Wrap>
    </Section>
  );
}
