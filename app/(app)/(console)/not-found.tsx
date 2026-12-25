import type { ReactElement } from "react";
import { MissingView } from "@/features/console/missing/MissingView";

/**
 * §3 rule 1 — where every `notFound()` thrown by a console view lands: an unknown console
 * sub-path, or a record that is gone (`/monitors/nope`). It renders 52 §4.3's `VIEWS.missing`
 * **inside** the shell, exactly as the source did, because `missing` was never in `PUBLIC`.
 *
 * Unknown *top-level* URLs are a different thing: they 404 at `app/not-found.tsx` with a real
 * HTTP 404, and the `cap(segment) · Upcause` title is dropped. There is deliberately no
 * catch-all route anywhere — one at a group root returns 200 for every unmatched URL in the
 * app and makes the root 404 dead code.
 */
export default function ConsoleNotFound(): ReactElement {
  return <MissingView />;
}
