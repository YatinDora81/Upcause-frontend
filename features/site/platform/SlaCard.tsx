import type { ReactElement } from "react";
import { Box, Chip, Icon, Tile } from "@/components/kit";
import { vars } from "@/lib/css-vars";
import { CLS, SLA_CARD } from "./platform.data";

/**
 * 23 §1.3 — bento card 3, SLA targets, the error budget and what the month cost.
 *
 * Server markup, and the whole visual is `aria-hidden`: it is a picture of a panel, and every
 * number in it is repeated in the card's prose. The `<dl>` wraps each pair in a bare `<div>`
 * because `.kv>div` is the grid row — valid HTML, and not to be flattened.
 */
export function SlaCard(): ReactElement {
  return (
    <Box as="article" className="bc">
      <div className="bc-v" aria-hidden="true">
        <Tile className="pan">
          <p className="ui-top">
            <b className="pan-h">{SLA_CARD.service}</b>
            <Chip label={SLA_CARD.month} />
          </p>
          <dl className={CLS.kv}>
            {SLA_CARD.rows.map((row) => (
              <div key={row.dt}>
                <dt>{row.dt}</dt>
                <dd className={row.bad === true ? "bad" : undefined}>{row.dd}</dd>
              </div>
            ))}
          </dl>
          <p className="row-b" style={{ marginTop: 12 }}>
            <span className="lab">{SLA_CARD.leftLabel}</span>
            <span className="lab">{SLA_CARD.left}</span>
          </p>
          <div className={CLS.bar}>
            <i style={vars({ "--w": SLA_CARD.spent })} />
          </div>
        </Tile>
        <p className="mailc">
          <span className="lab">{SLA_CARD.mailLabel}</span>
          <span>{SLA_CARD.mail}</span>
        </p>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={SLA_CARD.icon} />
          {SLA_CARD.title}
        </h3>
        <p>{SLA_CARD.body}</p>
      </div>
    </Box>
  );
}
