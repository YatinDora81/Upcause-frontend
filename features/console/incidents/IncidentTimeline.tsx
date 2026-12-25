import type { ReactElement } from "react";
import { Timeline, type TimelineItem, type TimelineTone } from "@/features/console/kit";
import type { Incident, Notification, RegionId } from "@/lib/api/contracts";
import type { Ms } from "@/lib/clock";
import { REGIONS } from "@/lib/constants/domain";
import { VIA } from "@/lib/constants/roles";
import { cap, causeWords } from "@/lib/format/text";
import { dur, hms } from "@/lib/format/time";
import { LADDER, TIMELINE } from "./incidents.copy";

export interface IncidentTimelineProps {
  readonly incident: Incident;
  /** `db.notifs` for this alert group, oldest first. */
  readonly ledger: readonly Notification[];
  /** `inc.votes`' keys, in insertion order. */
  readonly regions: readonly RegionId[];
  readonly failed: readonly RegionId[];
  /** `first(user(inc.ack_by).name)` — "" when nobody is attributable (a Slack ack). */
  readonly ackedBy: string;
  readonly timeZone: string;
}

interface Event {
  readonly at: Ms;
  readonly tone: TimelineTone;
  readonly title: string;
  readonly label: string;
}

const unique = <T,>(xs: readonly T[]): T[] => [...new Set(xs)];

/** 53 §8.3 — the "Timeline" card. Events are built in a fixed order, then sorted by `at`. */
export function IncidentTimeline({
  incident,
  ledger,
  regions,
  failed,
  ackedBy,
  timeZone,
}: IncidentTimelineProps): ReactElement {
  const warn = incident.severity === "warning";
  const firstRegion = regions[0];

  const events: Event[] = [
    {
      at: incident.started,
      tone: "bad",
      title: warn
        ? TIMELINE.firstSlow
        : incident.cause === "no_checkin"
          ? TIMELINE.checkinDue
          : TIMELINE.firstFailed +
            (firstRegion ? TIMELINE.firstFailedFrom(REGIONS[firstRegion]) : ""),
      label: "",
    },
    {
      at: incident.detected,
      tone: "bad",
      title: warn ? TIMELINE.warningOpened : TIMELINE.incidentOpened,
      label: regions.length
        ? TIMELINE.regionsAgree(failed.length, regions.length)
        : cap(causeWords(incident.cause)),
    },
  ];

  // `by[n.kind + n.step]` — one entry per kind-and-step, in the order the ledger first mentions it.
  const by = new Map<string, Notification[]>();
  for (const n of ledger) {
    const key = n.kind + String(n.step);
    const bucket = by.get(key);
    if (bucket) bucket.push(n);
    else by.set(key, [n]);
  }

  for (const group of by.values()) {
    const head = group[0];
    if (!head) continue;
    const up = head.kind === "up";
    // The same two words the escalation ladder uses for a route's heading.
    const route = warn ? LADDER.warningRoute : LADDER.step(head.step);
    events.push({
      at: head.at,
      tone: "quiet",
      title: up
        ? TIMELINE.recoverySent
        : TIMELINE.notificationsSent(route, group.filter((n) => n.status === "sent").length),
      label:
        cap(unique(group.map((n) => n.channel)).join(", ")) + (up ? TIMELINE.recoveryTail : ""),
    });
  }

  if (incident.acked !== undefined) {
    events.push({
      at: incident.acked,
      tone: "late",
      title: TIMELINE.acknowledged + (ackedBy ? TIMELINE.acknowledgedBy(ackedBy) : ""),
      label: cap(incident.ack_via ? VIA[incident.ack_via] : "") + TIMELINE.ackTail,
    });
  }

  if (incident.resolved !== undefined) {
    events.push({
      at: incident.resolved,
      tone: "",
      title: incident.quiet ? TIMELINE.closedQuietly : TIMELINE.resolved,
      label: incident.quiet
        ? TIMELINE.quietReason
        : TIMELINE.downFor(dur(incident.resolved - incident.started)),
    });
  }

  events.sort((a, b) => a.at - b.at);

  const items: readonly TimelineItem[] = events.map((e, i) => ({
    // Two events can share a timestamp, so the position is part of the key.
    key: `${String(e.at)}-${String(i)}`,
    time: hms(e.at, timeZone),
    title: e.title,
    // The source emits the second `<span class="lab">` even when the label is empty.
    body: e.label,
    bodyClassName: "lab",
    tone: e.tone,
  }));

  return <Timeline items={items} />;
}
