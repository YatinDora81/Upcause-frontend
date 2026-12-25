import type { ReactElement } from "react";

/**
 * 52 §1.24 — `MARK`, byte-exact. Two SVGs in a 20×30 box: the "u" cup and a detached hat that
 * lifts on `.brand:hover`. Both carry `viewBox="10 4 28 42"`; stroke and width come from
 * `.mark svg`, which is why there are no presentation attributes here.
 */
export function Mark(): ReactElement {
  return (
    <span className="mark" aria-hidden="true">
      <svg className="mark-u" viewBox="10 4 28 42">
        <path d="M15 24v8a9 9 0 0 0 18 0v-8" />
      </svg>
      <svg className="mark-hat" viewBox="10 4 28 42">
        <path d="M17 14.5 24 8.5l7 6" />
      </svg>
    </span>
  );
}
