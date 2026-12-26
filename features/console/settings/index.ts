/**
 * 55 §C — the Settings slice, seven tabs. The seven
 * `app/(app)/(console)/settings/**` pages import their tab from here and nothing else reaches in.
 */

export { TeamTab } from "./TeamTab";
export { KeysTab } from "./KeysTab";
export { CodeTab } from "./CodeTab";
export { SsoTab } from "./SsoTab";
export { AuditTab } from "./AuditTab";
export { PlanTab } from "./PlanTab";
export { GroupsTab } from "./GroupsTab";
export { YouTab } from "./YouTab";
export { BillingTab } from "./BillingTab";
export { SecurityTab } from "./SecurityTab";

export { PlanCards, type PlanCardsProps } from "./PlanCards";
export { InviteForm } from "./InviteForm";
export { KeyForm, type KeyFormProps } from "./KeyForm";
export { SsoForm, type SsoFormProps } from "./SsoForm";
export { GroupForm } from "./GroupForm";

export {
  AUDIT_VIA_OPTIONS,
  CODE_BEHAVIOUR,
  FILTER_BAR,
  INVITE_ROLES,
  INVITE_ROLE_DEFAULT,
  KEY_SCOPES,
  ROLE_OPTIONS,
  ROLE_WORDS,
  SSO_ENFORCED_LABEL,
  retentionWords,
  type Pair,
} from "./settings.copy";
export { CLI_SNIPPET, DRY_RUN_PROBE_ID, UPTIME_JSON, dryRunPlan } from "./code-samples";
