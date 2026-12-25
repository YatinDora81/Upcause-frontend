/*
 * ╔══════════════════════════════════════════════════════════════════════════════╗
 * ║  INSERTION POINT (nav) — adding a console page is three appended lines.      ║
 * ║    1. one `"<page-id>": "<Label>",` line at the end of LABEL, and            ║
 * ║    2. one `["<page-id>", "<icon-id>"],` entry in its NAV section, and        ║
 * ║    3. one route literal in lib/constants/routes.ts.                          ║
 * ║  Never reorder existing entries: LABEL's key order is the NAV page ids in    ║
 * ║  render order, and both are a design contract (51 §2).                       ║
 * ╚══════════════════════════════════════════════════════════════════════════════╝
 */

/** Visible link text for each console page id. */
export const LABEL = {
  monitors: "Monitors",
  incidents: "Incidents",
  maintenance: "Maintenance",
  "on-call": "On-call",
  integrations: "Integrations",
  "status-pages": "Status pages",
  insights: "Insights",
  assistant: "Assistant",
  settings: "Settings",
} as const;

export type ConsolePage = keyof typeof LABEL;

export type NavEntry = readonly [page: ConsolePage, icon: string];
export type NavSection = readonly [title: string, entries: readonly NavEntry[]];

export const NAV: readonly NavSection[] = [
  [
    "Monitoring",
    [
      ["monitors", "pulse"],
      ["incidents", "bell"],
      ["maintenance", "clock"],
    ],
  ],
  [
    "Response",
    [
      ["on-call", "users"],
      ["integrations", "plug"],
    ],
  ],
  [
    "Share",
    [
      ["status-pages", "page"],
      ["insights", "chart"],
    ],
  ],
  [
    "Workspace",
    [
      ["assistant", "spark"],
      ["settings", "gear"],
    ],
  ],
];
