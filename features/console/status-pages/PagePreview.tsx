import { Fragment, type ReactElement, type ReactNode } from "react";
import Link from "next/link";
import { Button, Chip, Tag } from "@/components/kit";
import { KeyValue, Timeline, type KeyValueRow, type TimelineItem } from "@/features/console/kit";
import type { StatusComponent, StatusDomain, Update } from "@/lib/api/contracts";
import { statusPageHref } from "@/lib/constants/routes";
import { cap } from "@/lib/format/text";
import { dt } from "@/lib/format/time";
import { COPY } from "./status-pages.copy";

export interface PagePreviewProps {
  readonly slug: string;
  readonly components: readonly StatusComponent[];
  readonly domains: readonly StatusDomain[];
  readonly subscribers: number;
  /** Newest first, as stored — `FORMS.update` unshifts. */
  readonly updates: readonly Update[];
  readonly timeZone: string;
  /** `ACT["check-domain"]`. Ungated in the source, so the button renders for every viewer. */
  readonly onCheckDomain: (domainId: string) => void;
}

/**
 * 54 §12.1 — the `div.bb.stack` body of a status-page card: what the public page would show,
 * read back from the saved document.
 *
 * `.bb` is the padded card body and `.stack` the 16px grid; the two are one element in the
 * source, and splitting them would add a wrapper that `.box > *` geometry does not expect.
 */
export function PagePreview({
  slug,
  components,
  domains,
  subscribers,
  updates,
  timeZone,
  onCheckDomain,
}: PagePreviewProps): ReactElement {
  const shows: ReactNode =
    components.length === 0 ? (
      COPY.card.nothingYet
    ) : (
      <>
        {components.map((c, i) => (
          // Component names are snapshotted at save time, so two may legitimately match.
          <Fragment key={`${c.group ?? c.monitor ?? ""}-${i}`}>
            {i === 0 ? null : " "}
            <Chip label={c.name} />
          </Fragment>
        ))}
      </>
    );

  const ownDomain: ReactNode =
    domains.length === 0 ? (
      COPY.card.noDomain
    ) : (
      <>
        {domains.map((d, i) => (
          <Fragment key={d.id}>
            {/* The source joins the domain lines with a literal `<br>`. */}
            {i === 0 ? null : <br />}
            <span className="mono">{d.host}</span>{" "}
            <Tag status={d.state === "live" ? "live" : "paused"} text={cap(d.state)} />
            {d.state === "live" ? null : (
              <>
                {" "}
                <Button small label={COPY.card.checkRecord} onClick={() => onCheckDomain(d.id)} />
              </>
            )}
          </Fragment>
        ))}
      </>
    );

  const address = <Link href={statusPageHref(slug)}>{`/status/${slug}`}</Link>;

  const rows: readonly KeyValueRow[] = [
    [COPY.card.address, address],
    [COPY.card.shows, shows],
    [COPY.card.ownDomain, ownDomain],
    [COPY.card.subscribers, COPY.card.confirmed(subscribers)],
  ];

  const items: readonly TimelineItem[] = updates.map((u) => ({
    key: u.id,
    time: dt(u.at, timeZone),
    title: (
      <>
        {u.title || COPY.card.updateFallbackTitle} <Chip label={cap(u.state)} />
      </>
    ),
    body: u.body,
    // `li.late` is the tone modifier for anything not yet resolved (54 §13.1).
    tone: u.state === "resolved" ? "" : "late",
  }));

  return (
    <div className="bb stack">
      <KeyValue rows={rows} />
      <div>
        <h3>{COPY.card.updates}</h3>
        {updates.length === 0 ? (
          <p className="lab">{COPY.card.noUpdates}</p>
        ) : (
          <Timeline items={items} />
        )}
      </div>
    </div>
  );
}
