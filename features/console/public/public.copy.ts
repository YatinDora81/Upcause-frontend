/**
 * Every string the three public pages print, verbatim from 52 §7, 53 §1–2 and 54 §12.2.
 *
 * One module because these are the only pages a stranger ever sees: a copy edit here is a
 * product decision, and it must not require opening four components to find every fragment.
 */

import type { ComponentState } from "@/lib/api/contracts/scalars";

/** 54 §12.2 — `BAN[worst]`: the tone class (`""` for operational) and the banner's own words. */
export type BannerCopy = readonly [tone: string, text: string];

export const PLANS_COPY = {
  heading: "Three plans. The same checks on all of them.",
  lede:
    "Every plan confirms a failure from more than one region before anyone is told. " +
    "The plans differ in how much and how fast.",
  /** 52 §7 / 53 §1.2 — the leading space lives inside `<span class="lab">`, deliberately. */
  priceSuffix: " a month",
  startFree: "Start free",
  startFreeUpgrade: "Start free, upgrade later",
  yourPlan: "Your plan",
  switchTo: (name: string): string => `Switch to ${name} (demo)`,
  microBefore: "You sign up and log in on the ",
  microHomepage: "homepage",
  microBetween: ". Or ",
  microConsole: "open the console",
  microAfter: ".",
} as const;

export const STATUS_COPY = {
  missingTitle: "No status page lives here.",
  missingLede: "The address may be wrong, or the page was deleted.",
  /** The literal word is appended to the page's own title: `{title} status`. */
  titleSuffix: " status",
  back: "Back to the console",
  draft: "This page is a draft. Only your team sees it until it is published.",

  banner: {
    up: ["", "All systems operational"],
    degraded: ["warn", "Degraded performance"],
    down: ["bad", "Outage"],
    maintenance: ["quiet", "Under maintenance"],
  } as Readonly<Record<ComponentState, BannerCopy>>,

  word: {
    up: "Operational",
    degraded: "Degraded",
    down: "Outage",
    maintenance: "Under maintenance",
  } as Readonly<Record<ComponentState, string>>,

  updated: (time: string): string => `Updated ${time}. `,
  snapshot:
    "This page is served from a snapshot, so it loads even when the monitoring itself is in trouble.",

  uptimeLabel: (name: string): string => `Uptime of ${name}, last 90 days`,
  nothingShown: "Nothing is shown on this page yet.",
  axisFrom: "90 days ago",
  axisTo: "today",

  updatesHeading: "Updates",
  updateFallbackTitle: "Update",

  pastHeading: "Past incidents",
  to: " to ",
  ongoing: ", ongoing",
  noIncidents: "No incidents in the last 90 days.",

  subscribeHeading: "Get updates by email",
  emailPlaceholder: "you@example.com",
  emailLabel: "Email address",
  subscribe: "Subscribe",
  emailError: "That does not look like an email address.",
  subscribed: "Check your inbox. We sent a link to confirm your subscription.",

  footerBefore: "Monitored by ",
  footerBrand: "Upcause",
  footerAfter: ".",
} as const;

export const ACK_COPY = {
  invalid: "This link is not valid any more.",
  settledTitle: "Acknowledged.",
  settledLede: "Nobody else will be told about this alert.",
  question: "Acknowledge this alert?",
  /** Printed after `{name} {causeWords(cause)}`. */
  ledeTail: ". Nobody else will be told about it.",
  button: "Acknowledge",
  micro:
    "Opening this page changes nothing, because mail scanners open links too. " +
    "Only the button acknowledges.",
  toast: "Acknowledged. The escalation stopped.",
} as const;
