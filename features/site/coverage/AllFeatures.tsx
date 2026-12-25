import type { ReactElement } from "react";
import { Box } from "@/components/kit";
import { ALL_GROUPS, ALL_SUMMARY } from "./coverage.data";

/**
 * 22 §4.6 — "All 55 features". A server component with no JavaScript at all.
 *
 * A native `<details>`, closed by default, so the disclosure works before — and without —
 * hydration. `Show` / `Hide` is `.all-t::after` flipping on `[open]`; there is nothing to
 * toggle in React and no `aria-expanded` to manage.
 */
export function AllFeatures(): ReactElement {
  return (
    <Box as="details" className="all-d">
      <summary className="all-t">{ALL_SUMMARY}</summary>
      <div className="all">
        {ALL_GROUPS.map((group) => (
          <div className="all-g" key={group.title}>
            <h3>{group.title}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Box>
  );
}
