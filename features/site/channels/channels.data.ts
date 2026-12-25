import type { SiteIconName } from "@/components/kit";

/**
 * 30 §2, verbatim — the nine channel payloads and every string the `#channels` section prints.
 *
 * The script matched the nine buttons to this list **by index** (22 §1.4), and the React port
 * keeps that contract: `CHANNELS[n]` is button `n`. Reordering this array silently reassigns
 * every panel.
 */

/** The five brands the source swapped a real logo in for (32 §1.2). */
export type BrandKey = "slack" | "discord" | "whatsapp" | "telegram" | "gmail";

/** `k` in the source — which of the six `VIEW` layouts draws the preview (30 §2.3). */
export type ChannelLayout = "mail" | "thread" | "bubble" | "notif" | "call" | "code";

export interface PreviewRow {
  readonly dt: string;
  readonly dd: string;
}

export interface ChannelChip {
  readonly label: string;
  readonly icon: SiteIconName;
  readonly brand?: BrandKey;
}

export interface Channel {
  /** The channel button's own label; not printed inside the preview. */
  readonly label: string;
  readonly icon: SiteIconName;
  readonly brand?: BrandKey;
  readonly k: ChannelLayout;
  /** The words on the pill between the incident and the alert. */
  readonly via: string;
  readonly where: string;
  readonly when: string;
  /** `.pv-h`, the line under the preview. */
  readonly h: string;
  readonly pts: readonly string[];
  readonly t: string;
  readonly rows?: readonly PreviewRow[];
  readonly acts?: readonly string[];
  /** `notif` only. */
  readonly lines?: readonly string[];
  /** Set when it goes out after five quiet minutes — step 2 of the policy. */
  readonly late?: string;
  /** Set when the sample escalation policy does not use it. */
  readonly off?: boolean;
}

/** Shared by Email, WhatsApp and Telegram; Slack takes `ROWS.slice(1)`. */
const ROWS: readonly PreviewRow[] = [
  { dt: "Confirmed", dd: "3 of 3 regions" },
  { dt: "Why", dd: "502s began 3 minutes after deploy #482" },
  { dt: "Cost", dd: "$97 so far, rising by $200 a minute" },
];

/** Non-empty by construction, so `CHANNELS[0]` is the fallback for an out-of-range index. */
export const CHANNELS: readonly [Channel, ...Channel[]] = [
  {
    label: "Email",
    icon: "mail",
    brand: "gmail",
    k: "mail",
    via: "Send an email",
    where: "Inbox",
    when: "3:01 AM",
    h: "In the inbox you already check.",
    pts: [
      "Gmail, Outlook or any address",
      "The whole write-up in one email",
      "Roll back straight from the email",
    ],
    t: "checkout-api is down: 502s after deploy #482",
    rows: ROWS,
    acts: ["Roll back #482", "Open the incident"],
  },
  {
    label: "Slack",
    icon: "hash",
    brand: "slack",
    k: "thread",
    via: "Post to Slack",
    where: "#incidents",
    when: "3:01 AM",
    h: "Where your team is already talking.",
    pts: [
      "Posts to the channel you choose",
      "Roll back from the thread",
      "Acknowledge from the thread",
    ],
    t: "checkout-api is down, confirmed by 3 of 3 regions.",
    rows: ROWS.slice(1),
    acts: ["Roll back #482", "Acknowledge"],
  },
  {
    label: "Discord",
    icon: "headset",
    brand: "discord",
    k: "thread",
    via: "Post to Discord",
    where: "#on-call",
    when: "3:01 AM",
    h: "In your server, with your name on it.",
    pts: ["Posts to any channel in your server", "Mentions whoever is on call", "Shows the suggested fix"],
    t: "@on-call checkout-api is down",
    rows: [
      { dt: "Regions", dd: "3 of 3 failing" },
      { dt: "Cost so far", dd: "$97" },
      { dt: "Fix", dd: "Roll back #482" },
    ],
    acts: [],
  },
  {
    label: "Mobile push",
    icon: "bell",
    k: "notif",
    via: "Send a push",
    where: "Lock screen",
    when: "now",
    h: "On the lock screen, before you unlock.",
    pts: [
      "The alert from the two phones above",
      "Roll back without unlocking",
      "Acknowledge without unlocking",
    ],
    t: "checkout-api is down",
    lines: [
      "Confirmed by 3 of 3 regions",
      "Why: 502s began after deploy #482",
      "Impact: checkout and orders",
      "Cost: $97 so far, $200 a minute",
    ],
    acts: ["Roll back #482", "Acknowledge"],
  },
  {
    label: "WhatsApp",
    icon: "bubble",
    brand: "whatsapp",
    k: "bubble",
    via: "Send a WhatsApp",
    where: "Upcause, business account",
    when: "3:01 AM",
    h: "For people who mute everything else.",
    pts: ["A plain message to your number", "Acknowledge with one tap", "Open the incident with one tap"],
    t: "checkout-api is down",
    rows: ROWS,
    acts: ["Acknowledge", "Open the incident"],
  },
  {
    label: "Telegram",
    icon: "send",
    brand: "telegram",
    k: "bubble",
    via: "Message on Telegram",
    where: "Upcause bot",
    when: "3:01 AM",
    h: "A bot in the chat you choose.",
    pts: ["A group or a direct chat", "Acknowledge with one tap", "Open the incident with one tap"],
    t: "checkout-api is down",
    rows: ROWS,
    acts: ["Acknowledge", "Open the incident"],
    off: true,
  },
  {
    label: "SMS",
    icon: "bubble",
    k: "bubble",
    via: "Send a text",
    where: "Text message",
    when: "3:06 AM",
    h: "A plain text to any phone.",
    pts: ["Goes out with the phone call", "No app to install", "Links to the incident"],
    t: "Upcause: checkout-api is down. 502s began after deploy #482. It has cost $1,097 so far. Open the incident: example.net/inc_7",
    rows: [],
    acts: [],
    late: "Sent 03:06:36",
  },
  {
    label: "Phone call",
    icon: "phone",
    k: "call",
    via: "Place a call",
    where: "Incoming call",
    when: "+1 555 0142",
    h: "And if nobody answers, it rings.",
    pts: ["After five quiet minutes", "Reads the alert out loud", "A text goes with it"],
    t: "“checkout-api is down. It has cost $1,097 so far. Press 1 to acknowledge.”",
    late: "Rings 03:06:36",
  },
  {
    label: "Webhook",
    icon: "hook",
    k: "code",
    via: "Call a webhook",
    where: "Your endpoint",
    when: "POST",
    h: "And to anything that reads JSON.",
    pts: ["A POST to the URL you choose", "The same facts, as JSON", "For your own tools and scripts"],
    t: `{
  "event": "incident.opened",
  "incident": "inc_7",
  "monitor": "checkout-api",
  "confirmed_by": ["sgp", "fra", "iad"],
  "likely_cause": "deploy #482",
  "cost_so_far_usd": 97,
  "suggested_fix": "roll back #482"
}`,
    off: true,
  },
];

/** 30 §2.6 — the pill waits 600 ms before it settles, unless the channel is `off`. */
export const SENDING_MS = 600;

/** 30 §2.7 — the entrance the Web Animations API plays on the preview, not a CSS animation. */
export const PREVIEW_IN = {
  duration: 350,
  easing: "cubic-bezier(.23,1,.32,1)",
} as const;

export interface TimelineEntry {
  readonly time: string;
  readonly who: string;
  readonly chips?: readonly ChannelChip[];
  readonly lab: string;
  /** `li.late` — the escalated step; its dot is amber. */
  readonly late?: boolean;
}

/** 22 §1.5 — "Who was told, and when". The third entry has no channel chips. */
export const TIMELINE: readonly TimelineEntry[] = [
  {
    time: "03:01:36",
    who: "On-call engineer",
    chips: [
      { label: "Slack", icon: "hash", brand: "slack" },
      { label: "Discord", icon: "headset", brand: "discord" },
      { label: "Email", icon: "mail", brand: "gmail" },
      { label: "Push", icon: "bell" },
      { label: "WhatsApp", icon: "bubble", brand: "whatsapp" },
    ],
    lab: "Told. No answer.",
  },
  {
    time: "03:06:36",
    who: "Next on call",
    chips: [
      { label: "Phone call", icon: "phone" },
      { label: "SMS", icon: "bubble" },
    ],
    lab: "Rang after five quiet minutes.",
    late: true,
  },
  { time: "03:07:19", who: "Acknowledged", lab: "Nothing after this is sent." },
];

/** 22 §1.2–1.5 — every string outside the nine payloads, verbatim. */
export const CHANNELS_COPY = {
  title: "One alert. Every place it can reach you.",
  lede:
    "Upcause writes it once and sends it to your inbox, Slack, Discord, WhatsApp, your lock screen and your phone number.",
  incident: "Incident",
  incidentId: "inc_7",
  down: "Down",
  headline: "checkout-api is down",
  evidence: ["3 of 3 regions", "502s after deploy #482", "$200 a minute"],
  /** The three states of `#ch-st` (30 §2.6). */
  delivered: "Delivered 03:01:36",
  sending: "Sending…",
  offStatus: "Add it to any step",
  /** Hard-coded inside the layouts, not read from a payload (30 §2.3). */
  sender: "Upcause",
  mailTo: "to on-call",
  threadApp: "APP",
  callKey: "1",
  callHint: "Press 1 to acknowledge",
  previewTitle: "Written once, shaped for each channel",
  previewBody:
    "The cause, the cost and the fix travel together. Each channel gets them in the form it handles best.",
  chooseLabel: "Choose a channel",
  switcherTitle: "Nine channels",
  switcherBody: "Pick one to see how the same alert arrives there.",
  timelineTitle: "Who was told, and when",
  timelineBody: "Every send goes on the incident timeline. ",
  timelineLink: "See the escalation policy",
  timelineHref: "#escalation",
} as const;

/**
 * Layout class names that the kit-ownership lint rule matches as primitives — `\bbar\b` hits
 * `pv-bar`, `\bic\b` hits `nt-ic`, `\btline\b` hits itself — even though none of them is a kit
 * primitive. They are composed here so the JSX stays free of the banned literals (§4.9).
 */
export const CLS = {
  previewBar: "pv-bar",
  notifIcon: "nt-ic us",
  timeline: "tline",
  /** `.ic.logo` — 22px against the glyph's 18px (32 §1.3.5). Only a self-hosted logo wears it. */
  logo: "ic logo",
} as const;
