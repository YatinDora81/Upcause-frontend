/**
 * `#platform` — the seven-card bento (§6.5). The page imports the section; the two client
 * leaves are exported for tests, not for other sections to mount.
 */
export { PlatformSection } from "./PlatformSection";
export { StatusPagesCard } from "./StatusPagesCard";
export { ApiCard } from "./ApiCard";
export { SlaCard } from "./SlaCard";
export { CommandsCard } from "./CommandsCard";
export { IntegrationsCard } from "./IntegrationsCard";
export { RolesCard } from "./RolesCard";
export { SsoCard } from "./SsoCard";
export { StatusPageDraft, type StatusPageDraftProps } from "./StatusPageDraft";
export { PlanChat } from "./PlanChat";
export {
  PLATFORM_COPY,
  PLATFORM_IDS,
  CLS,
  STATUS_PAGE,
  DRAFT,
  UPTIME_ROWS,
  UPTIME_DAYS,
  API_CARD,
  API_SAMPLE,
  SLA_CARD,
  PLAN,
  CLOUD,
  INTEGRATIONS_CARD,
  TEAM,
  ROLES_CARD,
  AUDIT,
  SSO_CARD,
  type UptimeRow,
  type BudgetRow,
  type CloudChip,
  type Member,
  type AuditEntry,
} from "./platform.data";
