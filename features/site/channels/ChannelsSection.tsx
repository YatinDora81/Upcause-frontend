import type { ReactElement } from "react";
import { Body, Section, SectionHead, Wrap } from "@/features/site/kit";
import { ChannelSwitcher } from "./ChannelSwitcher";
import { ChannelTimeline } from "./ChannelTimeline";
import { CHANNELS_COPY } from "./channels.data";

/**
 * 22 §1 — `#channels`, "One alert. Every place it can reach you."
 *
 * A server component: the shell, the head and the timeline ship as markup. `#ch` is load-bearing
 * — `#ch::before` paints the section's glow (18 §6) — so the id stays on the bento, not on the
 * section.
 */
export function ChannelsSection(): ReactElement {
  return (
    <Section id="channels" mark="Alert channels">
      <Wrap>
        <SectionHead title={CHANNELS_COPY.title} lede={CHANNELS_COPY.lede} />
        <Body id="ch" className="bento">
          <ChannelSwitcher />
          <ChannelTimeline />
        </Body>
      </Wrap>
    </Section>
  );
}
