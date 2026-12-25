import type { ReactElement } from "react";
import { Box, Chip, Tile } from "@/components/kit";
import { Body, Section, SectionHead, Wrap } from "@/features/site/kit";
import { SETUP_COPY, SETUP_STEPS, type SetupScreen } from "./setup.data";

/** 23 §3 — the three mini screens. `.setup .bc-v` gives each one a 190px floor (11 §6.1). */
function MiniScreen({ screen }: { readonly screen: SetupScreen }): ReactElement {
  switch (screen.kind) {
    case "url":
      return (
        <Tile className="mini-ui">
          <p className="mu-in mono">{screen.url}</p>
          <p className="ok">{screen.ok}</p>
        </Tile>
      );
    case "chips":
      return (
        <Tile className="mini-ui">
          {screen.rows.map((row, i) => (
            <p className="mu-chips" key={i}>
              {row.map((chip) => (
                <Chip
                  key={chip.label}
                  label={chip.label}
                  className={chip.on === true ? "on" : undefined}
                />
              ))}
            </p>
          ))}
        </Tile>
      );
    case "rows":
      return (
        <Tile className="mini-ui">
          {screen.rows.map((row) => (
            <p className="mu-row" key={row.lab}>
              <span className="mono lab">{row.lab}</span>
              {row.text}
            </p>
          ))}
        </Tile>
      );
  }
}

/**
 * 23 §3 — `#setup`, three steps from a URL to a first result.
 *
 * A server component. The body is an **`<ol>`** — the steps are ordered, and the visible
 * numbers are `aria-hidden` precisely because the list already carries that meaning; the cards
 * are the same `.bc` primitive the platform bento uses, as list items.
 */
export function SetupSection(): ReactElement {
  return (
    <Section id="setup" mark={SETUP_COPY.mark}>
      <Wrap>
        <SectionHead title={SETUP_COPY.title} lede={SETUP_COPY.lede} />
        <Body as="ol" className="bento setup">
          {SETUP_STEPS.map((step) => (
            <Box as="li" className="bc" key={step.num}>
              <div className="bc-v" aria-hidden="true">
                <MiniScreen screen={step.screen} />
              </div>
              <div className="bc-t">
                <h3>
                  <span className="num" aria-hidden="true">
                    {step.num}
                  </span>
                  {step.title}
                </h3>
                <p>{step.body}</p>
              </div>
            </Box>
          ))}
        </Body>
      </Wrap>
    </Section>
  );
}
