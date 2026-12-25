import type { ReactElement } from "react";
import { Box, Chip } from "@/components/kit";
import { STRIP } from "./coverage.data";

/**
 * 22 §4.5 — the four-up strip that closes the bento. A server component.
 *
 * A `<div>`, not an `<article>`, and the only `.bc` that is: it is one twelve-column band of
 * four cells, and the hairlines between them come from `.strip>div+div`, so no cell may carry
 * a border of its own.
 */
export function Strip(): ReactElement {
  return (
    <Box className="bc b12 strip">
      {STRIP.map((cell) => (
        <div key={cell.chip}>
          <Chip label={cell.chip} />
          <h3>{cell.title}</h3>
          <p>{cell.body}</p>
          <span className="read">{cell.read}</span>
        </div>
      ))}
    </Box>
  );
}
