import type { ReactElement } from "react";
import { Tag } from "@/components/kit";
import { Body, Section, SectionHead, Ticks, Wrap } from "@/features/site/kit";
import { EscalationSim } from "./EscalationSim";
import { ESCALATION_COPY } from "./escalation.data";
import { SIM_CARD, SIM_IDS } from "./sim-classes";

/**
 * 22 §2 — `#escalation`, "If nobody answers, it gets louder."
 *
 * A server component. The card keeps the `#sim` id because the backdrop hangs off it
 * (`#sim:has(.nd.ringing)::before`, 18 §7) and `:has()` only sees the state the client leaf
 * writes if the two share this element.
 */
export function EscalationSection(): ReactElement {
  return (
    <Section id="escalation" mark="Escalation">
      <Wrap>
        <SectionHead title={ESCALATION_COPY.title} lede={ESCALATION_COPY.lede} />
        <Body id={SIM_IDS.root} className={SIM_CARD}>
          <p className="sim-top">
            <span>{ESCALATION_COPY.policy}</span>
            <Tag status="active" text={ESCALATION_COPY.active} />
          </p>
          <EscalationSim />
        </Body>
        <Ticks className="tk3" items={ESCALATION_COPY.ticks} />
      </Wrap>
    </Section>
  );
}
