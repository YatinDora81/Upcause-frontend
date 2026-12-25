import type { ReactElement } from "react";
import { Icon, Tag } from "@/components/kit";
import { Ticks } from "@/features/site/kit";
import { API_CARD, API_SAMPLE, CLS, PLATFORM_IDS } from "./platform.data";

/**
 * 23 §1.2 — bento card 2, `.bc.b5.box#api`, the curl sample.
 *
 * Server markup. The tile is a focusable scroll region (`role="region"`, `aria-label`,
 * `tabindex="0"`) because the `<pre>` scrolls sideways and a keyboard user has to be able to
 * reach it; all three attributes are part of that, so none of them is optional.
 *
 * The sample's whitespace is load-bearing — `<pre>` prints it — so it arrives as seven already
 * exact strings and the JSX only decides where the two `.s` spans and the one `.c` span start.
 * Lines holding nothing but the expressions are dropped by JSX, so no indentation leaks in.
 */
export function ApiCard(): ReactElement {
  return (
    <article className={CLS.apiCard} id={PLATFORM_IDS.api}>
      <div className="bc-v">
        <div className={CLS.codeTile} role="region" aria-label={API_CARD.region} tabIndex={0}>
          <p className="code-top">
            <span className="mono">{API_CARD.endpoint}</span>
            <Tag status="up" text={API_CARD.status} />
          </p>
          <pre>
            <code>
              {API_SAMPLE.open}
              <span className="s">{API_SAMPLE.auth}</span>
              {API_SAMPLE.between}
              <span className="s">{API_SAMPLE.payload}</span>
              {API_SAMPLE.gap}
              <span className="c">{API_SAMPLE.comment}</span>
              {API_SAMPLE.tail}
            </code>
          </pre>
        </div>
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={API_CARD.icon} />
          {API_CARD.title}
        </h3>
        <p>{API_CARD.body}</p>
        <Ticks items={API_CARD.ticks} />
      </div>
    </article>
  );
}
