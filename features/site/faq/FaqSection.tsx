import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { Section, Wrap } from "@/features/site/kit";
import { FAQ, FAQ_COPY, FAQ_GROUP } from "./faq.data";

/**
 * 23 §4 — `#faq`, six questions beside a sticky heading.
 *
 * A server component, and deliberately a *zero-JavaScript* accordion: every `<details>` shares
 * `name="faq"`, which is the platform's own exclusive-accordion group, so opening one closes
 * the rest with no state, no handler and no hydration. React 19 passes `name` straight
 * through. Only the first is `open`.
 *
 * The head is `.split-h`, not `.head`: `.wrap.split` is a 4fr/7fr grid whose left column
 * sticks, so this one section does not use `SectionHead`.
 */
export function FaqSection(): ReactElement {
  return (
    <Section id="faq" mark={FAQ_COPY.mark}>
      <Wrap className="split">
        <div className="split-h">
          <h2>{FAQ_COPY.title}</h2>
          <p className="lede">{FAQ_COPY.lede}</p>
        </div>
        <Box className="faq">
          {FAQ.map((item, i) => (
            <details name={FAQ_GROUP} open={i === 0} key={item.q}>
              <summary>{item.q}</summary>
              {/* No space and no separator between the `<b>` and the answer — 23 §4. */}
              <p className="a">
                <b>{item.lead}</b>
                {item.a}
              </p>
            </details>
          ))}
        </Box>
      </Wrap>
    </Section>
  );
}
