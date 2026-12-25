import type { ReactElement } from "react";
import { Section, SectionHead, Wrap } from "@/features/site/kit";
import { Callouts } from "./Callouts";
import { PhoneBack } from "./PhoneBack";
import { PhoneFront } from "./PhoneFront";
import { Wires } from "./Wires";
import { WHY_COPY } from "./why.data";

/**
 * 21 §2 — "Two phones at 3:01". A server component, like everything under it: the section is
 * 100 % static markup and ships no JavaScript.
 *
 * `.scene` draws nothing. It exists only to scope the light theme's rules (CSS §17), which
 * redraw the two phones as whole black-titanium handsets — so it cannot be collapsed away
 * even though it has no styles of its own in the dark theme.
 */
export function WhySection(): ReactElement {
  return (
    <Section id="why" mark={WHY_COPY.mark}>
      <Wrap>
        <SectionHead title={WHY_COPY.title} lede={WHY_COPY.lede} />
        <div className="scene">
          <div className="cmp">
            <div className="duo">
              <p className="tagl tl-back">
                <b>{WHY_COPY.backTag}</b>
                <span>{WHY_COPY.backTagline}</span>
              </p>
              <PhoneBack />
              <p className="tagl tl-front">
                <b translate="no">{WHY_COPY.frontTag}</b>
                <span>{WHY_COPY.frontTagline}</span>
              </p>
              <PhoneFront />
            </div>
            <Wires />
            <Callouts />
          </div>
        </div>
      </Wrap>
    </Section>
  );
}
