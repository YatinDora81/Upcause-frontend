import type { ReactElement } from "react";
import { Box, Icon } from "@/components/kit";
import { BrandChip } from "@/features/site/channels/BrandLogo";
import { CLOUD, INTEGRATIONS_CARD } from "./platform.data";

/**
 * 23 §1.5 — bento card 5, three rows of chips that run off both edges of the card.
 *
 * Server markup. The four chips the source marked `data-logo` go through `BrandChip`, the same
 * component `#channels` uses: with no brand file committed it renders the sprite glyph, which
 * is exactly the state the source shipped in (32 §1.5), and it does it without a client
 * component or a third-party request.
 */
export function IntegrationsCard(): ReactElement {
  return (
    <Box as="article" className="bc">
      <div className="bc-v cloudv" aria-hidden="true">
        <div className="cloud">
          {/* The row's position is its identity: `.cloud p:nth-child(2)` offsets the middle
              row by a further 34px (11 §5.1). */}
          {CLOUD.map((row, i) => (
            <p key={i}>
              {row.map((chip) => (
                <BrandChip
                  key={chip.label}
                  label={chip.label}
                  glyph={chip.icon}
                  brand={chip.brand}
                />
              ))}
            </p>
          ))}
        </div>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={INTEGRATIONS_CARD.icon} />
          {INTEGRATIONS_CARD.title}
        </h3>
        <p>{INTEGRATIONS_CARD.body}</p>
      </div>
    </Box>
  );
}
