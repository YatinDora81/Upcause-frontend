import type { ReactElement } from "react";
import { CALLOUTS, WHY_COPY } from "./why.data";

/**
 * 21 §2.5 — the four questions the Upcause alert answers.
 *
 * `.calls li:nth-child(1…4)` position each item absolutely so it lines up with its wire, so
 * DOM order is load-bearing: reordering the list silently detaches the lines.
 */
export function Callouts(): ReactElement {
  return (
    <ul className="calls" aria-label={WHY_COPY.callsLabel}>
      {CALLOUTS.map((item) => (
        <li key={item.question}>
          <b>{item.question}</b>
          <span>{item.answer}</span>
        </li>
      ))}
    </ul>
  );
}
