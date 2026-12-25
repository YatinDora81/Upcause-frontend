import { Fragment, type ReactElement, type ReactNode } from "react";
import { Tag, Tile } from "@/components/kit";
import { Body, Section, SectionHead, Ticks, Wrap } from "@/features/site/kit";
import { vars } from "@/lib/css-vars";
import { AllFeatures } from "./AllFeatures";
import { CheckScreen } from "./CheckScreen";
import { MapCard } from "./MapCard";
import { Strip } from "./Strip";
import {
  API,
  BEATS,
  BEAT_NOTE,
  CERTS,
  CERTS_CARD,
  COVERAGE_COPY,
  EXPIRY_BAR,
  FLOW,
  type AssertToken,
} from "./coverage.data";

/** `Status is <code>200</code>` — prose runs stay bare, `{ code }` runs become `<code>`. */
const assertLine = (line: readonly AssertToken[]): ReactNode =>
  line.map((token, i) => (typeof token === "string" ? token : <code key={i}>{token.code}</code>));

/**
 * 22 §4 — `#coverage`, "One place for everything that can go down."
 *
 * A server component, and so is everything under it: this section has no state, no timers and
 * no event handlers, so it ships as pure markup. The world map and the "All 55 features"
 * disclosure both work with JavaScript disabled.
 */
export function CoverageSection(): ReactElement {
  return (
    <Section id="coverage" mark={COVERAGE_COPY.mark}>
      <Wrap>
        <SectionHead title={COVERAGE_COPY.title} lede={COVERAGE_COPY.lede} />
        <Body className="bento">
          <CheckScreen span="b5" card={API.card}>
            <Tile className="pan">
              <p className="req">
                <span className="verb">{API.verb}</span>
                <span className="mono">{API.path}</span>
                <span className="lab">{API.time}</span>
              </p>
              <Ticks className="asserts" items={API.asserts.map(assertLine)} />
            </Tile>
          </CheckScreen>

          <MapCard />

          <CheckScreen card={CERTS_CARD}>
            <Tile className="pan">
              {CERTS.map((row) => (
                <Fragment key={row.name}>
                  <div className="ex">
                    <div>
                      <b>{row.name}</b>
                      <span className="lab">{row.what}</span>
                    </div>
                    <Tag status="up" text={row.left} />
                  </div>
                  <div className={EXPIRY_BAR}>
                    <i style={vars({ "--w": row.width })} />
                  </div>
                </Fragment>
              ))}
            </Tile>
          </CheckScreen>

          <CheckScreen card={BEATS.card}>
            <Tile className="pan">
              <p className="ui-top">
                <b className="pan-h">{BEATS.job}</b>
                <span className="lab">{BEATS.every}</span>
              </p>
              <ol className="beats">
                {BEATS.days.map((day) => (
                  <li key={day} className={day === BEATS.due ? "due" : undefined}>
                    {day}
                  </li>
                ))}
              </ol>
              <p className={BEAT_NOTE}>{BEATS.note}</p>
            </Tile>
          </CheckScreen>

          <CheckScreen card={FLOW.card}>
            <Tile className="pan">
              <p className="ui-top">
                <b className="pan-h">{FLOW.name}</b>
                <Tag status="up" text={FLOW.result} />
              </p>
              <ol className="fsteps">
                {FLOW.steps.map(([step, seconds]) => (
                  <li key={step}>
                    <span>{step}</span>
                    <span className="mono">{seconds}</span>
                  </li>
                ))}
              </ol>
            </Tile>
          </CheckScreen>

          <Strip />
        </Body>
        <AllFeatures />
      </Wrap>
    </Section>
  );
}
