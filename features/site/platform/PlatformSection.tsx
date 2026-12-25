import type { ReactElement } from "react";
import { Body, Section, SectionHead, Wrap } from "@/features/site/kit";
import { ApiCard } from "./ApiCard";
import { CommandsCard } from "./CommandsCard";
import { IntegrationsCard } from "./IntegrationsCard";
import { RolesCard } from "./RolesCard";
import { SlaCard } from "./SlaCard";
import { SsoCard } from "./SsoCard";
import { StatusPagesCard } from "./StatusPagesCard";
import { PLATFORM_COPY, PLATFORM_IDS } from "./platform.data";

/**
 * 23 §1 — `#platform`, "For everyone the outage touches."
 *
 * A server component, like six and a half of the seven cards under it. DOM order is the grid
 * order: 7 + 5 columns, then 4 + 4 + 4, then 5 + 7 (11 §8), which the cards' own `.b5` / `.b7`
 * classes declare — nothing here positions anything.
 */
export function PlatformSection(): ReactElement {
  return (
    <Section id={PLATFORM_IDS.section} mark={PLATFORM_COPY.mark}>
      <Wrap>
        <SectionHead title={PLATFORM_COPY.title} lede={PLATFORM_COPY.lede} />
        <Body className="bento">
          <StatusPagesCard />
          <ApiCard />
          <SlaCard />
          <CommandsCard />
          <IntegrationsCard />
          <RolesCard />
          <SsoCard />
        </Body>
      </Wrap>
    </Section>
  );
}
