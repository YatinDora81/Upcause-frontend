import type { ReactElement } from "react";
import { Box, Tile } from "@/components/kit";
import { vars } from "@/lib/css-vars";
import { DEPLOY, EBARS, EBARS_HOT } from "./features.data";

/**
 * 22 §3.5 — card 3, "What changed?". A server component.
 *
 * The whole plot is `aria-hidden`: `.dmark` and `.dgap` are absolutely positioned overlays
 * whose reading order means nothing, and the twelve bars are a picture of the spike that the
 * card's own prose already states.
 */
export function DeployCard(): ReactElement {
  return (
    <Box as="article" className="fc c5">
      <Tile className="ui">
        <div className="ui-top">
          <span className="lab">{DEPLOY.axis}</span>
          <span className="mono">{DEPLOY.window}</span>
        </div>
        <div className="dc-plot" aria-hidden="true">
          <div className="ebars">
            {EBARS.map((h, i) => (
              // Heights repeat (`5%` three times), so the index is the only stable key.
              <i key={i} className={i >= EBARS_HOT ? "hot" : undefined} style={vars({ "--h": h })} />
            ))}
          </div>
          <span className="dmark">
            <b>{DEPLOY.mark}</b>
          </span>
          <span className="dgap">
            <b>{DEPLOY.gap}</b>
          </span>
        </div>
      </Tile>
      <div className="fc-b">
        <span className="lab">{DEPLOY.kicker}</span>
        <h3>{DEPLOY.title}</h3>
        <p>{DEPLOY.body}</p>
      </div>
    </Box>
  );
}
