import { Fragment, type ReactElement } from "react";
import { Chip, Icon, Tag } from "@/components/kit";
import { LAND } from "@/lib/constants";
import { cx } from "@/lib/cx";
import { MAP, MAP_CARD, MARKERS } from "./coverage.data";

/**
 * 22 §4.4 — `#map`, "Three regions, one verdict". A server component; the markers pulse in CSS.
 *
 * `div.map` is the positioning context: the `<svg>` keeps its intrinsic 720 × 330 ratio (no
 * `preserveAspectRatio` override) because the three labels are placed in **percentages of the
 * `.map` box**, not in SVG units, and would drift the moment the picture stretched.
 *
 * Unlike every other check card, `div.bc-v` here is **not** `aria-hidden` — only the picture
 * is — so the status pill and the legend stay in the accessibility tree.
 */
export function MapCard(): ReactElement {
  return (
    <article className={MAP_CARD} id="map">
      <div className="bc-v">
        <p className="map-top">
          <Tag status="up" text={MAP.status} />
          <span className="lab">{MAP.target}</span>
        </p>
        <div className="map" aria-hidden="true">
          <svg viewBox="0 0 720 330">
            <path className="land" d={LAND} />
            {MARKERS.map((m) => (
              <Fragment key={m.name}>
                <circle className="mk-h" cx={m.cx} cy={m.cy} r={11} />
                <circle className="mk-d" cx={m.cx} cy={m.cy} r={4.5} />
              </Fragment>
            ))}
          </svg>
          {MARKERS.map((m) => (
            <span
              key={m.name}
              className={cx("mk-l", m.flip && "lf")}
              style={{ left: m.left, top: m.top }}
            >
              {m.name}
              <b>{m.ms}</b>
            </span>
          ))}
        </div>
        {/* Hidden until 560px, where it replaces the floating labels (CSS §17). */}
        <ul className="map-legend">
          {MARKERS.map((m) => (
            <li key={m.name}>
              <Chip
                label={
                  <>
                    {`${m.name} `}
                    <b className="mono ok">{m.ms}</b>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={MAP.card.icon} />
          {MAP.card.title}
        </h3>
        <p>{MAP.card.body}</p>
      </div>
    </article>
  );
}
