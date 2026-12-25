import type { ReactElement } from "react";
import { Box, Tile } from "@/components/kit";
import { Body, Section, SectionHead, Wrap } from "@/features/site/kit";
import { CauseCard } from "./CauseCard";
import { CostCalculator } from "./CostCalculator";
import { DeployCard } from "./DeployCard";
import { HealRow } from "./HealRow";
import { PostmortemCard } from "./PostmortemCard";
import { RegionVote } from "./RegionVote";
import { FEATURES_COPY, HEAL } from "./features.data";
import { CALC_COPY } from "./calc.data";
import { VOTE_COPY } from "./vote.data";

/**
 * 22 §3 — `#features`, the six question cards.
 *
 * A server component, and so is every `.fc-b` below: the three interactive cards are islands
 * around their screen only (`RegionVote`, `CostCalculator`, `HealRow`), never around the card,
 * so the kicker / heading / body of all six ship as markup.
 *
 * The head has no lede — the only one of the nine sections that does not.
 */
export function FeaturesSection(): ReactElement {
  return (
    <Section id="features" mark={FEATURES_COPY.mark}>
      <Wrap>
        <SectionHead title={FEATURES_COPY.title} />
        <Body className="cards">
          <Box as="article" className="fc c7">
            <RegionVote />
            <div className="fc-b">
              <span className="lab">{VOTE_COPY.kicker}</span>
              <h3>{VOTE_COPY.title}</h3>
              <p>{VOTE_COPY.body}</p>
            </div>
          </Box>

          <CauseCard />
          <DeployCard />

          <Box as="article" className="fc c7">
            <CostCalculator />
            <div className="fc-b">
              <span className="lab">{CALC_COPY.kicker}</span>
              <h3>{CALC_COPY.title}</h3>
              <p>{CALC_COPY.body}</p>
            </div>
          </Box>

          <Box as="article" className="fc c7">
            <Tile className="ui">
              <div className="ui-top">
                <span className="lab">{HEAL.tag}</span>
                <span className="mono">{HEAL.state}</span>
              </div>
              <HealRow />
              {HEAL.rows.map((label) => (
                <div className="hrow" key={label}>
                  <span>{label}</span>
                  <span className="lab">{HEAL.ready}</span>
                </div>
              ))}
            </Tile>
            <div className="fc-b">
              <span className="lab">{HEAL.kicker}</span>
              <h3>{HEAL.title}</h3>
              <p>{HEAL.body}</p>
            </div>
          </Box>

          <PostmortemCard />
        </Body>
      </Wrap>
    </Section>
  );
}
