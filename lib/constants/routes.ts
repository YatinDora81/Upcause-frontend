import type { ConsolePage } from "./nav";

/**
 * Every static route literal in the app (§3). Nothing outside this file writes a path string,
 * so renaming a route is one edit.
 */
export const ROUTES = {
  home: "/",
  login: "/login",

  monitors: "/monitors",
  monitorsSites: "/monitors/sites",
  incidents: "/incidents",
  maintenance: "/maintenance",

  onCall: "/on-call",
  onCallPolicies: "/on-call/policies",
  onCallContacts: "/on-call/contacts",

  integrations: "/integrations",
  statusPages: "/status-pages",

  insights: "/insights",
  insightsTrends: "/insights/trends",
  insightsMap: "/insights/map",
  insightsReports: "/insights/reports",

  assistant: "/assistant",

  settings: "/settings",
  settingsYou: "/settings/you",
  settingsBilling: "/settings/billing",
  settingsSecurity: "/settings/security",
  settingsKeys: "/settings/security",
  settingsCode: "/settings",
  settingsSso: "/settings/security",
  settingsAudit: "/settings/audit",
  settingsPlan: "/settings/billing",
  settingsGroups: "/settings",

  plans: "/plans",

  // ── INSERTION POINT (routes) ────────────────────────────────────────────────
  // A new console feature appends exactly ONE `camelName: "/path",` line here and
  // one matching entry in lib/constants/nav.ts. Nothing else in this file moves.
  // ────────────────────────────────────────────────────────────────────────────
} as const;

export type Route = (typeof ROUTES)[keyof typeof ROUTES];

/** The console nav link for a page id. `LABEL`'s keys are the path segments. */
export const pageHref = (page: ConsolePage): string => `/${page}`;

export const monitorHref = (id: string): string => `/monitors/${id}`;
export const incidentHref = (id: string): string => `/incidents/${id}`;
export const statusPageHref = (slug: string): string => `/status/${slug}`;
export const ackHref = (incidentId: string): string => `/ack/${incidentId}`;
