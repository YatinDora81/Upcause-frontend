import type { ReactElement } from "react";
import { HARDWARE, LOCK, PHONE_ACTIONS, US_GLYPH, WHY_COPY } from "./why.data";

/**
 * 21 §2.4 — the front phone: the same minute, with the answers.
 *
 * Three differences from the back phone, all load-bearing: `.screen.is-open` dims and blurs
 * the lock screen behind the expanded notification, the clock carries `aria-hidden="true"`
 * (the back phone's does not — one of the two is enough for a screen reader), and there is no
 * `.lk-foot`. The status bar below is byte-identical to the back phone's by design.
 *
 * `.pacts` are `<span>`s, not buttons: decorative mockup text that must not be focusable.
 */
export function PhoneFront(): ReactElement {
  return (
    <figure className="pp pp-front" aria-label={WHY_COPY.frontLabel}>
      <div className="phone">
        {HARDWARE.map((hw) => (
          <i className={`hw ${hw}`} aria-hidden="true" key={hw} />
        ))}
        <div className="bezel">
          <div className="screen is-open">
            <div className="island" aria-hidden="true" />
            <div className="sb" aria-hidden="true">
              <svg viewBox="0 0 18 12">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              {/* The hard-coded #fff is deliberate: the screen is dark in both themes. */}
              <svg viewBox="0 0 26 12">
                <rect
                  x=".5"
                  y=".5"
                  width="22"
                  height="11"
                  rx="3.2"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".45"
                />
                <rect x="2" y="2" width="15" height="8" rx="1.8" />
                <rect x="24" y="4" width="1.8" height="4" rx=".9" fillOpacity=".45" />
              </svg>
            </div>
            <div className="lk" aria-hidden="true">
              <p className="lk-date">{LOCK.date}</p>
              <p className="lk-time">{LOCK.time}</p>
            </div>
            <div className="nts">
              <div className="nt">
                {/* eslint-disable-next-line no-restricted-syntax -- `\bic\b` matches `nt-ic`. */}
                <span className="nt-ic us" aria-hidden="true">
                  <svg viewBox="0 0 48 48">
                    <path className="u" d={US_GLYPH.u} />
                    <path className="hat" d={US_GLYPH.hat} />
                  </svg>
                </span>
                {/* 21 §4.5 — this wrapper carries no class and is structurally required. */}
                <div>
                  <p className="nt-h">
                    {WHY_COPY.frontHead}
                    <span>{WHY_COPY.frontWhen}</span>
                  </p>
                  <p className="nt-b">
                    {WHY_COPY.frontBody.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </p>
                </div>
              </div>
              <div className="pacts">
                {PHONE_ACTIONS.map((action) => (
                  <span key={action.label}>
                    {action.label}
                    <svg viewBox="0 0 18 18" aria-hidden="true">
                      {action.paths.map((d) => (
                        <path d={d} key={d} />
                      ))}
                    </svg>
                  </span>
                ))}
              </div>
            </div>
            <i className="home" aria-hidden="true" />
          </div>
        </div>
      </div>
    </figure>
  );
}
