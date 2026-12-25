import type { ReactElement } from "react";
import { HARDWARE, LOCK, PLAIN_GLYPH, WHY_COPY } from "./why.data";

/**
 * 21 §2.3 — the back phone: what most monitors send. A product photo, not a widget; there is
 * no state and no client JavaScript anywhere in this section.
 *
 * `.hw`, `.lk-foot` and `.home` are `display:none` in the dark theme and are only painted
 * under `html[data-theme="light"] .scene …` (CSS §17). They must still be in the DOM —
 * dropping them because they are invisible here silently breaks the light theme's handset.
 *
 * The status bar is repeated verbatim on the front phone. It stays inline in both so each
 * file reads as a literal transcription of its half of the source; what actually differs
 * between the two is `.screen.is-open`, the `.lk` `aria-hidden` and this `.lk-foot`.
 */
export function PhoneBack(): ReactElement {
  return (
    <figure className="pp pp-back" aria-label={WHY_COPY.backLabel}>
      <div className="phone">
        {HARDWARE.map((hw) => (
          <i className={`hw ${hw}`} aria-hidden="true" key={hw} />
        ))}
        <div className="bezel">
          <div className="screen">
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
            <div className="lk">
              <p className="lk-date">{LOCK.date}</p>
              <p className="lk-time">{LOCK.time}</p>
            </div>
            <div className="nts">
              <div className="nt">
                {/* eslint-disable-next-line no-restricted-syntax -- `\bic\b` matches `nt-ic`. */}
                <span className="nt-ic" aria-hidden="true">
                  <svg viewBox="0 0 48 48">
                    <path d={PLAIN_GLYPH} />
                  </svg>
                </span>
                {/* 21 §4.5 — this wrapper carries no class and is structurally required. */}
                <div>
                  <p className="nt-h">
                    {WHY_COPY.backHead}
                    <span>{WHY_COPY.backWhen}</span>
                  </p>
                  <p className="nt-b">
                    {WHY_COPY.backBody.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </p>
                </div>
              </div>
            </div>
            <div className="lk-foot" aria-hidden="true">
              {/* eslint-disable-next-line no-restricted-syntax -- `\bbtn\b` matches `lk-btn`. */}
              <span className="lk-btn">
                <svg viewBox="0 0 24 24">
                  <path d="M8.5 3.5h7v3l-2 3.2v9.8a1.5 1.5 0 0 1-3 0V9.7l-2-3.2z" />
                  <path d="M12 12.5v2" />
                </svg>
              </span>
              {/* eslint-disable-next-line no-restricted-syntax -- `\bbtn\b` matches `lk-btn`. */}
              <span className="lk-btn">
                <svg viewBox="0 0 24 24">
                  <path d="M4.5 8.5h3l1.5-2h6l1.5 2h3v10h-15z" />
                  <circle cx="12" cy="13.2" r="3.2" />
                </svg>
              </span>
            </div>
            <i className="home" aria-hidden="true" />
          </div>
        </div>
      </div>
    </figure>
  );
}
