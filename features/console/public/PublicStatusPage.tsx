import type { ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { LinkButton } from "@/components/kit";
import { Note, Row, Timeline, type TimelineItem } from "@/features/console/kit";
import { getPublicStatusPage } from "@/lib/api/server";
import type { PublicIncidentDto, PublicStatusSnapshotDto } from "@/lib/api/contracts/wire";
import { IDS } from "@/lib/a11y/ids";
import { systemClock } from "@/lib/clock";
import { HOME_URL } from "@/lib/config";
import { ROUTES } from "@/lib/constants/routes";
import { dayS, dur, hms } from "@/lib/format/time";
import { ComponentRow } from "./ComponentRow";
import { STATUS_COPY } from "./public.copy";
import { StatusBanner } from "./StatusBanner";
import { SubscribeForm } from "./SubscribeForm";
import { UpdatedAt } from "./UpdatedAt";
import { UpdatesList } from "./UpdatesList";

/** 54 §12.2 — the source strips a leading weekday from `dayS()`: `"Fri 2 Jan"` → `"2 Jan"`. */
const WEEKDAY = /^\w+,? /;

const incidentItem = (i: PublicIncidentDto, timeZone: string): TimelineItem => ({
  key: i.id,
  time: dayS(i.started, timeZone).replace(WEEKDAY, ""),
  title: i.name,
  body:
    i.resolved === null
      ? hms(i.started, timeZone) + STATUS_COPY.ongoing
      : hms(i.started, timeZone) +
        STATUS_COPY.to +
        hms(i.resolved, timeZone) +
        ", " +
        dur(i.resolved - i.started),
  bodyClassName: "lab",
  tone: "quiet",
});

/** 54 §12.2 — the slug matched nothing. Not `notFound()`: a streamed hole answers 200 (§3.2). */
function StatusPageMissing(): ReactElement {
  return (
    <main className="bare-in" id={IDS.main}>
      <h1>{STATUS_COPY.missingTitle}</h1>
      <p className="lede">{STATUS_COPY.missingLede}</p>
    </main>
  );
}

/** The fallback for the route's one hole; `loading.tsx` renders the same thing. */
export function StatusSkeleton(): ReactElement {
  return (
    <div className="pub">
      <Row as="header" between>
        <Skeleton label="Loading this status page" width="280px" height="34px" />
      </Row>
      <main className="stack" id={IDS.main}>
        <Skeleton height="52px" radius="var(--r2)" />
        <Skeleton lines={2} />
        <Skeleton height="28px" />
      </main>
    </div>
  );
}

function StatusBody({ snapshot }: { readonly snapshot: PublicStatusSnapshotDto }): ReactElement {
  // The server's zone. Everything below is Server-Component output, so it is never re-rendered
  // in the browser and cannot mismatch; the one wall-clock string is `<UpdatedAt/>`'s.
  const timeZone = systemClock.timeZone();

  return (
    <div className="pub">
      {/* The `(bare)` layout already carries the brand and the theme toggle, so the source's
          THEME_B is not repeated here — see deviations.md 2026-12-25 § 41. */}
      <Row as="header" between>
        <h1>
          {snapshot.title}
          {STATUS_COPY.titleSuffix}
        </h1>
        <Row>
          <LinkButton href={ROUTES.statusPages} small label={STATUS_COPY.back} />
        </Row>
      </Row>

      <main className="stack" id={IDS.main}>
        {snapshot.published ? null : <Note>{STATUS_COPY.draft}</Note>}

        <StatusBanner state={snapshot.banner} />
        <UpdatedAt at={snapshot.generated_at} ssr={hms(snapshot.generated_at, timeZone)} />

        <section>
          {snapshot.components.length === 0 ? (
            <p className="lab">{STATUS_COPY.nothingShown}</p>
          ) : (
            // Positional: `components` is the page's own stored order and names may repeat.
            snapshot.components.map((c, i) => (
              <ComponentRow
                key={i}
                name={c.name}
                state={c.state}
                uptime={c.uptime}
                days={c.days}
                timeZone={timeZone}
              />
            ))
          )}
          {/* Once per section, after every row, and rendered even with no components. */}
          <div className="axis-row">
            <span>{STATUS_COPY.axisFrom}</span>
            <span>{STATUS_COPY.axisTo}</span>
          </div>
        </section>

        {snapshot.updates.length === 0 ? null : (
          <UpdatesList updates={snapshot.updates} timeZone={timeZone} />
        )}

        <section>
          <h2>{STATUS_COPY.pastHeading}</h2>
          {snapshot.incidents.length === 0 ? (
            <p className="lab">{STATUS_COPY.noIncidents}</p>
          ) : (
            <Timeline items={snapshot.incidents.map((i) => incidentItem(i, timeZone))} />
          )}
        </section>

        <SubscribeForm slug={snapshot.slug} />

        <p className="micro">
          {STATUS_COPY.footerBefore}
          {/* HOME_URL crosses into the `(site)` root layout, so it is a plain anchor (§1.2). */}
          <a href={HOME_URL}>{STATUS_COPY.footerBrand}</a>
          {STATUS_COPY.footerAfter}
        </p>
      </main>
    </div>
  );
}

export interface PublicStatusPageProps {
  readonly slug: string;
}

/**
 * 54 §12.2 — `/status/[slug]`, the one place in the app that reads data on the server.
 *
 * The read goes through §5.7's `use cache` reader, which is already keyed on the slug with
 * `cacheLife("minutes")` and `cacheTag("status-page:" + slug)`. `slug` arrives as a resolved
 * string: handing the reader an unresolved `params` promise hangs the build (§7.2.7).
 */
export async function PublicStatusPage({ slug }: PublicStatusPageProps): Promise<ReactElement> {
  const result = await getPublicStatusPage(slug);
  const snapshot = result.ok ? result.data : null;

  return snapshot === null ? <StatusPageMissing /> : <StatusBody snapshot={snapshot} />;
}
