/**
 * Every path `createHttpApi` can reach, in one place.
 *
 * The twenty-four paths §5.11 step 2 names verbatim are marked `[§5.11]`; the rest follow the
 * same `/v1/{collection}/{id}/{verb}` shape so the backend has one convention to implement.
 * Ids are interpolated with `encodeURIComponent` — an id reaches these builders straight from a
 * URL segment or a server answer, and neither is guaranteed path-safe.
 */

const seg = (value: string): string => encodeURIComponent(value);

export const EP = {
  /* ── Monitors (53) ───────────────────────────────────────────────────────── */
  monitors: "/v1/monitors", // [§5.11] GET, POST
  monitor: (id: string) => `/v1/monitors/${seg(id)}`, // [§5.11] GET, PATCH, DELETE
  monitorProbe: "/v1/monitors/probe",
  monitorChecks: (id: string) => `/v1/monitors/${seg(id)}/checks`,
  monitorBeats: (id: string) => `/v1/monitors/${seg(id)}/beats`,
  monitorChart: (id: string) => `/v1/monitors/${seg(id)}/chart`,
  monitorUptime: (id: string) => `/v1/monitors/${seg(id)}/uptime`,
  monitorRotateCheckin: (id: string) => `/v1/monitors/${seg(id)}/rotate-checkin`,
  dayBars: "/v1/monitors/day-bars",
  sites: "/v1/sites",

  /* ── Incidents (53) ──────────────────────────────────────────────────────── */
  incidents: "/v1/incidents",
  incident: (id: string) => `/v1/incidents/${seg(id)}`,
  incidentAcknowledge: (id: string) => `/v1/incidents/${seg(id)}/acknowledge`, // [§5.11]
  incidentsAcknowledgeAll: "/v1/incidents/acknowledge-all",
  incidentNotes: (id: string) => `/v1/incidents/${seg(id)}/notes`,
  incidentsResolveAll: "/v1/incidents/resolve-all",
  incidentLedger: "/v1/incidents/ledger",
  incidentEvidence: (id: string) => `/v1/incidents/${seg(id)}/evidence`,

  /* ── Groups (55 §C.8) ────────────────────────────────────────────────────── */
  groups: "/v1/groups", // [§5.11] GET, POST
  group: (id: string) => `/v1/groups/${seg(id)}`,

  /* ── On-call: schedules, policies, contacts (54 §9, §10) ─────────────────── */
  schedules: "/v1/schedules", // [§5.11] GET, PUT
  schedule: (id: string) => `/v1/schedules/${seg(id)}`,
  scheduleShift: (id: string) => `/v1/schedules/${seg(id)}/shift`,
  scheduleOverrides: (sid: string) => `/v1/schedules/${seg(sid)}/overrides`,
  scheduleOverride: (sid: string, oid: string) => `/v1/schedules/${seg(sid)}/overrides/${seg(oid)}`,
  policies: "/v1/policies", // [§5.11] GET, PUT
  policy: (id: string) => `/v1/policies/${seg(id)}`,
  contacts: "/v1/me/contacts", // [§5.11] GET, POST
  contact: (id: string) => `/v1/me/contacts/${seg(id)}`,
  contactCode: (id: string) => `/v1/me/contacts/${seg(id)}/code`,
  contactVerify: (id: string) => `/v1/me/contacts/${seg(id)}/verify`,

  /* ── Integrations and maintenance (54 §11) ───────────────────────────────── */
  integrations: "/v1/integrations", // [§5.11] GET, POST
  integration: (id: string) => `/v1/integrations/${seg(id)}`,
  integrationTest: (id: string) => `/v1/integrations/${seg(id)}/test`, // [§5.11]
  windows: "/v1/maintenance-windows", // [§5.11] GET, POST
  window: (id: string) => `/v1/maintenance-windows/${seg(id)}`,

  /* ── Status pages (54 §12) ───────────────────────────────────────────────── */
  statusPages: "/v1/status-pages", // [§5.11] GET, PUT
  statusPage: (id: string) => `/v1/status-pages/${seg(id)}`,
  statusPageUpdates: (pid: string) => `/v1/status-pages/${seg(pid)}/updates`, // [§5.11]
  statusPageDomains: (pid: string) => `/v1/status-pages/${seg(pid)}/domains`, // [§5.11]
  statusPageDomain: (pid: string, did: string) =>
    `/v1/status-pages/${seg(pid)}/domains/${seg(did)}`,
  statusPageDomainVerify: (pid: string, did: string) =>
    `/v1/status-pages/${seg(pid)}/domains/${seg(did)}/verify`,

  /* ── The two public, unauthenticated, cacheable reads ────────────────────── */
  publicStatus: (slug: string) => `/status/${seg(slug)}`,
  publicSubscribe: (slug: string) => `/status/${seg(slug)}/subscribe`, // [§5.11]
  publicAck: (id: string) => `/ack/${seg(id)}`,

  /* ── Insights and reports (55 §A) ────────────────────────────────────────── */
  insightsOverview: "/v1/insights/overview",
  insightsTrends: "/v1/insights/trends",
  insightsRegions: "/v1/insights/regions",
  reports: "/v1/reports", // [§5.11] GET, POST
  report: (id: string) => `/v1/reports/${seg(id)}`,
  reportPreview: (id: string) => `/v1/reports/${seg(id)}/preview`,

  /* ── Assistant (55 §B) ───────────────────────────────────────────────────── */
  assistantMessages: "/v1/assistant/messages", // [§5.11]
  assistantPlanConfirm: (id: string) => `/v1/assistant/plans/${seg(id)}/confirm`, // [§5.11]

  /* ── Team, keys, SSO, audit, plan, session (55 §C) ───────────────────────── */
  members: "/v1/members",
  member: (id: string) => `/v1/members/${seg(id)}`, // [§5.11] PATCH, DELETE
  invites: "/v1/invites", // [§5.11] POST
  team: "/v1/team",
  sessionsRevokeAll: "/v1/sessions/revoke-all",
  apiKeys: "/v1/api-keys", // [§5.11] GET, POST
  apiKey: (id: string) => `/v1/api-keys/${seg(id)}`,
  ssoConnections: "/v1/sso-connections", // [§5.11] GET, PUT
  ssoDomains: "/v1/sso/domains",
  ssoDomain: (domain: string) => `/v1/sso/domains/${seg(domain)}`,
  ssoDomainCheck: (domain: string) => `/v1/sso/domains/${seg(domain)}/check`,
  audit: "/v1/audit",
  plan: "/v1/plan",
  billing: "/v1/billing",
  billingCheckout: "/v1/billing/checkout",
  billingDowngrade: "/v1/billing/downgrade",
  billingPay: "/v1/billing/pay",
  billingInvoices: "/v1/billing/invoices",
  me: "/v1/me",
  logout: "/v1/logout", // [§5.11] POST
} as const;
