/** 53 §7–§8 — the Incidents slice. One barrel per directory (architecture §2). */

export { IncidentsView } from "./IncidentsView";
export { IncidentsStats, type IncidentsStatsProps } from "./IncidentsStats";
export { IncidentsTable, type IncidentsTableProps } from "./IncidentsTable";
export { IncidentDetailView } from "./IncidentDetailView";
export { IncidentTimeline, type IncidentTimelineProps } from "./IncidentTimeline";
export { Evidence, type EvidenceProps } from "./Evidence";
export { WhoWasTold, type WhoWasToldProps } from "./WhoWasTold";
export { EscalationLadder, type EscalationLadderProps } from "./EscalationLadder";
export {
  DETAIL as INCIDENT_DETAIL_COPY,
  EVIDENCE as INCIDENT_EVIDENCE_COPY,
  FILTER_BAR,
  LADDER as INCIDENT_LADDER_COPY,
  LEDGER as INCIDENT_LEDGER_COPY,
  LIST as INCIDENTS_LIST_COPY,
  STATE_FILTERS,
  TIMELINE as INCIDENT_TIMELINE_COPY,
  describeTarget,
  incidentDotStatus,
  incidentState,
  voteList,
  type TargetDirectory,
} from "./incidents.copy";
