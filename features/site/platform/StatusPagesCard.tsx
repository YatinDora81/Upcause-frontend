import type { ReactElement } from "react";
import { Icon } from "@/components/kit";
import { StatusPageDraft } from "./StatusPageDraft";
import {
  CLS,
  PLATFORM_IDS,
  STATUS_PAGE,
  UPTIME_DAYS,
  UPTIME_ROWS,
  type UptimeRow,
} from "./platform.data";

/**
 * 23 §1.2.1 — the 90-day strip. The source's script wrote these 90 `<i>` into an empty
 * `div.ubars` on load; nothing about them is dynamic, so they are plain server markup here and
 * the `data-part` attribute is gone with the script that read it.
 */
function UptimeBars({ row }: { readonly row: UptimeRow }): ReactElement {
  return (
    <div className={CLS.bars} role="img" aria-label={row.label}>
      {Array.from({ length: UPTIME_DAYS }, (_, day) => (
        <i key={day} className={row.part.includes(day) ? "part" : undefined} />
      ))}
    </div>
  );
}

/**
 * 23 §1.2 — bento card 1, `.bc.bc-top.b7.box#status-pages`: the text sits above the visual
 * (`.bc-top`) and the card spans 7 of the 12 columns (11 §8).
 *
 * A server component. Everything inside `#sp` is static markup handed to `StatusPageDraft`
 * through `children`, so the 180 `<i>` bars never enter a client bundle — only the small draft
 * card below them does.
 */
export function StatusPagesCard(): ReactElement {
  return (
    <article className={CLS.statusCard} id={PLATFORM_IDS.statusPages}>
      <div className="bc-v">
        <StatusPageDraft>
          <p className="sp-top">
            <span>{STATUS_PAGE.name}</span>
            <span className={CLS.chip} aria-hidden="true">
              {STATUS_PAGE.subscribe}
            </span>
          </p>
          <p className="sp-ban">
            <i />
            {STATUS_PAGE.banner}
          </p>
          {UPTIME_ROWS.map((row) => (
            <div className="sp-row" key={row.service}>
              <div className="sp-l">
                <span>{row.service}</span>
                <span className="mono">{row.pct}</span>
              </div>
              <UptimeBars row={row} />
            </div>
          ))}
          {/* Both halves ship; `.posted` on `#sp` swaps them, and `html:not(.js)` shows the
              live one (11 §5.4). The tag is followed by the sentence with no space. */}
          <p className={CLS.spNote}>
            <span className="sp-wait">{STATUS_PAGE.wait}</span>
            <span className="sp-live">
              <span className={CLS.resolvedTag} style={{ marginRight: 8 }}>
                <i />
                {STATUS_PAGE.resolved}
              </span>
              {STATUS_PAGE.live}
            </span>
          </p>
        </StatusPageDraft>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={STATUS_PAGE.icon} />
          {STATUS_PAGE.title}
        </h3>
        <p>{STATUS_PAGE.body}</p>
      </div>
    </article>
  );
}
