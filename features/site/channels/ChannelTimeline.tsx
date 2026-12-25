import type { ReactElement } from "react";
import { Box, Icon, Tile } from "@/components/kit";
import { BrandChip } from "./BrandLogo";
import { CHANNELS_COPY, CLS, TIMELINE } from "./channels.data";

/**
 * 22 §1.5 — the third bento card: who was told, and when.
 *
 * Static: nothing here changes when a channel is picked. The `<time>` elements carry no
 * `datetime` attribute, as authored — they are times of day inside a story, not machine dates,
 * and inventing a date would be inventing the day the outage happened.
 */
export function ChannelTimeline(): ReactElement {
  return (
    <Box as="article" className="bc b5">
      <div className="bc-v">
        <Tile as="ol" className={CLS.timeline}>
          {TIMELINE.map((entry) => (
            <li key={entry.time} className={entry.late === true ? "late" : undefined}>
              <time>{entry.time}</time>
              <div>
                <b>{entry.who}</b>
                {entry.chips === undefined ? null : (
                  <p className="nd-ch">
                    {entry.chips.map((chip) => (
                      <BrandChip
                        key={chip.label}
                        label={chip.label}
                        glyph={chip.icon}
                        brand={chip.brand}
                      />
                    ))}
                  </p>
                )}
                <span className="lab">{entry.lab}</span>
              </div>
            </li>
          ))}
        </Tile>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name="list" />
          {CHANNELS_COPY.timelineTitle}
        </h3>
        <p>
          {CHANNELS_COPY.timelineBody}
          <a href={CHANNELS_COPY.timelineHref}>{CHANNELS_COPY.timelineLink}</a>
        </p>
      </div>
    </Box>
  );
}
