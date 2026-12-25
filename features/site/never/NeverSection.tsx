import type { ReactElement } from "react";
import { Tag } from "@/components/kit";
import { Body, Section, SectionHead, Wrap } from "@/features/site/kit";
import { NEVER_COPY, RULES, RULES_LIST } from "./never.data";

/**
 * 23 §2 — `#never`, the six ground rules on one hairline grid.
 *
 * A server component; there is nothing here but text. The grid is drawn by the rules
 * themselves: each `.rule` paints only a top and a left border and is pulled back a pixel, so
 * neighbours share one hairline and the outer two are clipped by the list's `overflow:hidden`
 * (11 §6.2). Nothing in the markup may add or remove a wrapper, or the seams double up.
 *
 * `span.no` is empty on purpose — the struck-through circle is a ring and a rotated
 * `::before`, so it is a picture and stays out of the accessibility tree.
 */
export function NeverSection(): ReactElement {
  return (
    <Section id="never" mark={NEVER_COPY.mark}>
      <Wrap>
        <SectionHead title={NEVER_COPY.title} lede={NEVER_COPY.lede} />
        <Body as="ul" className={RULES_LIST}>
          {RULES.map((rule) => (
            <li className="rule" key={rule.title}>
              <span className="no" aria-hidden="true" />
              <h3>{rule.title}</h3>
              <p>{rule.body}</p>
              <p className="then">
                {rule.lead}
                <Tag status="" dot={false} text={rule.tag} />
              </p>
            </li>
          ))}
        </Body>
      </Wrap>
    </Section>
  );
}
