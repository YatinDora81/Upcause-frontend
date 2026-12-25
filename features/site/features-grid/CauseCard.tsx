import type { ReactElement } from "react";
import { Box, Tag, Tile } from "@/components/kit";
import { CAUSE } from "./features.data";

/**
 * 22 §3.4 — card 2, "Why?". A server component: static markup, zero JavaScript.
 *
 * `.ui-top` is a `<div>` here and a `<p>` in `#channels` and `#coverage`. That is the source,
 * and `.ui-top` is a flex container either way, so both stay as written.
 */
export function CauseCard(): ReactElement {
  return (
    <Box as="article" className="fc c5">
      <Tile className="ui">
        <div className="ui-top">
          <Tag status="warning" text={CAUSE.tag} />
          <span className="mono">{CAUSE.incident}</span>
        </div>
        <p className="say">
          {CAUSE.sayBefore}
          <span className="mono">{CAUSE.sayMono}</span>
          {CAUSE.sayAfter}
        </p>
        <div className="facts">
          {CAUSE.facts.map(([label, value]) => (
            <div key={label}>
              <span className="lab">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </Tile>
      <div className="fc-b">
        <span className="lab">{CAUSE.kicker}</span>
        <h3>{CAUSE.title}</h3>
        <p>{CAUSE.body}</p>
      </div>
    </Box>
  );
}
