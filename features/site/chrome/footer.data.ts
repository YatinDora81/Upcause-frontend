import { ROUTES } from "@/lib/constants/routes";
import { NAV_COPY, TOP_HREF } from "./nav.data";

export interface FooterLink {
  readonly href: string;
  readonly label: string;
  /** The `[data-go]` hook: scroll to the hero field instead of jumping. Account column only. */
  readonly go?: boolean;
}

export interface FooterColumn {
  /** Doubles as the `aria-label` and as the `.foot-h` heading — the source uses one string. */
  readonly label: string;
  readonly links: readonly FooterLink[];
}

/** 23 §6.1 — the paragraph under the brand mark. */
export const FOOTER_TAGLINE =
  "Uptime monitoring that tells you why it broke, what it cost, and how to fix it.";

/** 23 §6.2 — every column, every link, every href, in source order. */
export const FOOTER_COLUMNS: readonly FooterColumn[] = [
  {
    label: "Product",
    links: [
      { href: "#demo", label: "How it works" },
      { href: "#channels", label: "Alert channels" },
      { href: "#escalation", label: "Escalation policies" },
      { href: "#features", label: "Features" },
      { href: "#coverage", label: "Checks" },
      { href: "#status-pages", label: "Status pages" },
      { href: "#platform", label: "Reports and teams" },
    ],
  },
  {
    label: "Get started",
    links: [
      { href: "#setup", label: "Setup in three steps" },
      { href: "#api", label: "API" },
      { href: "#faq", label: "Questions" },
    ],
  },
  {
    label: "Account",
    links: [
      { href: ROUTES.login, label: NAV_COPY.login },
      { href: TOP_HREF, label: NAV_COPY.start, go: true },
    ],
  },
];

/**
 * 23 §6.3 — the three `.foot-base` spans, verbatim. The copyright sign is the literal `©`.
 * The year is a frozen string, never a `Date` read: this page prerenders (§7.2.5).
 */
export const FOOTER_BASE: readonly string[] = [
  "© 2026 Upcause",
  "checkout-api, shop.example.com and every number on this page are sample data.",
  "Gmail, Slack, Discord, WhatsApp, Telegram, GitHub and Terraform are trademarks of their owners, who do not sponsor or endorse Upcause.",
];
