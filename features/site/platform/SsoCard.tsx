import type { ReactElement } from "react";
import { Box, Icon } from "@/components/kit";
import { AUDIT, CLS, SSO_CARD } from "./platform.data";

/**
 * 23 §1.7 — bento card 7, `.bc.b7.box`: the last three lines of the audit log.
 *
 * Server markup. The `<time>` elements carry no `datetime`, as authored — "Tue 16:12" is not a
 * machine date, and inventing one would be inventing the day the outage happened. All three
 * entries are `.quiet`, so every dot on the line is grey.
 */
export function SsoCard(): ReactElement {
  return (
    <Box as="article" className="bc b7">
      <div className="bc-v" aria-hidden="true">
        {/* `Tile` takes no `style`, and this list is 520px wide rather than `.tline`'s 440. */}
        <ol className={CLS.auditTile} style={{ maxWidth: 520 }}>
          {AUDIT.map((entry) => (
            <li className="quiet" key={entry.what}>
              <time>{entry.time}</time>
              <div>
                <b>{entry.what}</b>
                <span className="lab">{entry.lab}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={SSO_CARD.icon} />
          {SSO_CARD.title}
        </h3>
        <p>{SSO_CARD.body}</p>
      </div>
    </Box>
  );
}
