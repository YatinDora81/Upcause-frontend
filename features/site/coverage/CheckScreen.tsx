import type { ReactElement, ReactNode } from "react";
import { Box, Icon } from "@/components/kit";
import { cx } from "@/lib/cx";
import type { CardText } from "./coverage.data";

export interface CheckScreenProps {
  /** `b5` on the API card; the other three take `.bc`'s default four columns. */
  readonly span?: "b5";
  readonly card: CardText;
  /** The `.pan` screen. Decorative, so it is rendered inside the `aria-hidden` half. */
  readonly children: ReactNode;
}

/**
 * 22 §4.3 — the shell every check card shares. A server component.
 *
 * `div.bc-v` is `aria-hidden="true"`: the little screens are pictures of the product and every
 * word in them is said again in the `.bc-t` prose below. `#map` is the one card that does not
 * use this shell, because only its inner `div.map` is hidden.
 */
export function CheckScreen({ span, card, children }: CheckScreenProps): ReactElement {
  return (
    <Box as="article" className={cx("bc", span)}>
      <div className="bc-v" aria-hidden="true">
        {children}
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={card.icon} />
          {card.title}
        </h3>
        <p>{card.body}</p>
      </div>
    </Box>
  );
}
