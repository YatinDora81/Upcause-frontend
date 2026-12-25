import type { ReactElement } from "react";
import { Chip } from "@/components/kit";
import { Timeline, type TimelineItem } from "@/features/console/kit";
import type { PublicUpdateDto } from "@/lib/api/contracts/wire";
import { cap } from "@/lib/format/text";
import { dt } from "@/lib/format/time";
import { STATUS_COPY } from "./public.copy";

export interface UpdatesListProps {
  /** Newest first, as stored — `FORMS.update` unshifts (54 §12.2). */
  readonly updates: readonly PublicUpdateDto[];
  readonly timeZone: string;
}

/**
 * 54 §12.2 item 7 — the `Updates` section. The `<li>` is the admin card's `<li>`: both go
 * through the kit's `Timeline`, which is where that markup is shared.
 */
export function UpdatesList({ updates, timeZone }: UpdatesListProps): ReactElement {
  const items: readonly TimelineItem[] = updates.map((u) => ({
    key: u.id,
    time: dt(u.at, timeZone),
    title: (
      <>
        {u.title || STATUS_COPY.updateFallbackTitle} <Chip label={cap(u.state)} />
      </>
    ),
    body: u.body,
    tone: u.state === "resolved" ? "" : "late",
  }));

  return (
    <section>
      <h2>{STATUS_COPY.updatesHeading}</h2>
      <Timeline items={items} />
    </section>
  );
}
