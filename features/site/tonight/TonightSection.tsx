import type { ReactElement } from "react";
import { Backdrop } from "@/features/site/backdrop";
import { Wrap } from "@/features/site/kit";
import { UrlStartForm } from "@/features/site/start";
import { GlowBand } from "./GlowBand";
import { NightClock } from "./NightClock";

/**
 * `div.wrap > section.end.box#tonight` — the wrapper is **outside** the section here, which it
 * is nowhere else on the page, and `#tonight` has neither `sec` nor `data-mark`, so it gets no
 * numbered rule (23 §5.0, §5.5).
 *
 * `end box` is a string rather than `<Box as="section">` because `Box` takes no `id`, and the
 * id is load-bearing: it is the anchor the footer and the dock point at. Same trade as
 * `SIM_CARD` in the escalation slice (§4.9).
 */
const END_CARD = "end box";

/**
 * 23 §5 — the last thing on the page: a clock counting down to the visitor's next 3:01 a.m.
 *
 * A server shell. Everything here is static markup except three leaves that are not: the
 * clock, the WebGL band across the top and the halftone horizon at the foot. The heading, the
 * lede and the micro line ship with no JavaScript behind them at all.
 */
export function TonightSection(): ReactElement {
  return (
    <Wrap>
      <section className={END_CARD} id="tonight">
        <GlowBand />
        <div className="end-in">
          <NightClock />
          <h2>If it breaks tonight, you’ll know why.</h2>
          <p className="lede">
            Add your site before you go to bed. The next alert comes with the cause, the cost and
            the fix.
          </p>
          <UrlStartForm instance="end" />
          <p className="micro">
            Alerts by email, Slack, Discord, WhatsApp, push, SMS and phone call.{" "}
            <a href="#channels">See where they land</a>
          </p>
        </div>
        <Backdrop />
      </section>
    </Wrap>
  );
}
