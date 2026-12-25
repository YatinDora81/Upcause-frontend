// Client: the wall-clock time is rendered in the VISITOR's zone, which the server cannot know.
"use client";

import type { ReactElement } from "react";
import { systemClock, type Ms } from "@/lib/clock";
import { hms } from "@/lib/format/time";
import { useMounted } from "@/lib/hooks/useMounted";
import { STATUS_COPY } from "./public.copy";

export interface UpdatedAtProps {
  /** `generated_at` — resolved by the `use cache` reader, never by the browser. */
  readonly at: Ms;
  /**
   * `hms(at)` in the server's zone: what goes in the HTML, and what the hydrating render
   * returns. The first post-mount render re-prints it in the visitor's zone (§7.3).
   */
  readonly ssr: string;
}

/**
 * 54 §12.2 item 5 — the freshness line. An island, not a dynamic read: `at` is a prop, so the
 * page stays as cacheable as its `cacheLife("minutes")` snapshot.
 */
export function UpdatedAt({ at, ssr }: UpdatedAtProps): ReactElement {
  const time = useMounted() ? hms(at, systemClock.timeZone()) : ssr;

  return (
    <p className="lab">
      {STATUS_COPY.updated(time)}
      {STATUS_COPY.snapshot}
    </p>
  );
}
