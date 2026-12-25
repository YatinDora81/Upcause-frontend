import type { ReactElement } from "react";
import { Box, Chip, Tile } from "@/components/kit";
import { PM_ROW_STYLE, PM_ROWS_STYLE, POSTMORTEM } from "./features.data";

/** 22 §3.8 — card 6, "And tomorrow morning?". A server component. */
export function PostmortemCard(): ReactElement {
  return (
    <Box as="article" className="fc c5">
      <Tile className="ui">
        <p className="pm-title">{POSTMORTEM.title}</p>
        <p className="pm-meta">
          <Chip label={POSTMORTEM.draft} />
          <span className="lab">{POSTMORTEM.when}</span>
        </p>
        <dl className="rows" style={PM_ROWS_STYLE}>
          {POSTMORTEM.rows.map(([term, value]) => (
            <div key={term} style={PM_ROW_STYLE}>
              <dt>{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </Tile>
      <div className="fc-b">
        <span className="lab">{POSTMORTEM.kicker}</span>
        <h3>{POSTMORTEM.cardTitle}</h3>
        <p>{POSTMORTEM.body}</p>
      </div>
    </Box>
  );
}
