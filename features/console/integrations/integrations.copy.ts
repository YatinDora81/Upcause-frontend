/**
 * 54 §11.1 — every string the Integrations view renders, verbatim.
 *
 * One module so the port's copy can be diffed against `temp/index-3.html` lines 1123–1142
 * without reading any JSX.
 */

import type { ChannelId } from "@/lib/api/contracts";

export const COPY = {
  title: "Integrations",
  lede: "Where your team's tools are, and the nine ways an alert can reach a person.",
  add: "Add an integration",

  tools: {
    card: "Your team's tools",
    name: "Name",
    kind: "Kind",
    goesTo: "Goes to",
    test: "Send a test",
    remove: "Delete",
    empty: {
      title: "No integrations yet",
      description:
        "Connect Slack, Discord, a Telegram group or a webhook. Then add it to a step of an escalation policy.",
    },
  },

  channels: {
    card: "The nine channels",
    channel: "Channel",
    reaches: "Reaches",
    ack: "Acknowledge from it",
    plan: "Plan",
    forYou: "For you",
    paidPlans: "Pro and business",
    allPlans: "All plans",
    needsPro: "Needs the pro plan",
  },

  form: {
    title: "Add an integration",
    submit: "Add integration",
    sealed:
      "The token or URL is sealed with a key that only the alerting side holds. These pages can never show it again.",
    kind: "Kind",
    name: "Name",
    namePlaceholder: "#incidents",
    token: "Bot token",
    tokenPlaceholder: "xoxb-…",
    tokenHint: "The bot token of our Slack app in your workspace.",
    channel: "Channel",
    channelPlaceholder: "#incidents",
    url: "URL",
    urlPlaceholder: "https://…",
    secret: "Signing secret",
    secretHint: "At least 16 characters. Every delivery is signed with it.",
    chatId: "Chat id",
    chatIdHint: "The numeric id of the chat our bot was added to.",
  },

  toast: {
    added: "Integration added. Send a test to check it.",
    onItsWay: (name: string): string => `A test message is on its way to ${name}.`,
    accepted: (kindLabel: string): string => `Accepted by ${kindLabel}.`,
    deleted: "Deleted.",
  },

  confirm: {
    text: "Delete this integration?",
    ok: "Delete integration",
  },
} as const;

/** `ACT["test-int"]` waits 900 ms before the second toast, or none under reduced motion. */
export const TEST_DELAY_MS = 900;

/** One row of the static `CH` table (54 §11.1). `available` and `state` are derived per viewer. */
export interface ChannelCopy {
  readonly id: ChannelId;
  readonly label: string;
  readonly reaches: string;
  readonly ack: string;
}

/** The nine channels, in source order. */
export const CHANNELS: readonly ChannelCopy[] = [
  { id: "email", label: "Email", reaches: "The account's email", ack: "Signed link" },
  { id: "push", label: "Mobile push", reaches: "A registered device", ack: "In the app" },
  { id: "slack", label: "Slack", reaches: "A channel picked at install", ack: "Acknowledge button" },
  { id: "discord", label: "Discord", reaches: "A channel", ack: "No" },
  {
    id: "telegram",
    label: "Telegram",
    reaches: "A chat linked by a one-time code",
    ack: "Inline button",
  },
  { id: "webhook", label: "Webhook", reaches: "Your URL, signed", ack: "By API call" },
  { id: "sms", label: "SMS", reaches: "A verified phone", ack: "No" },
  { id: "whatsapp", label: "WhatsApp", reaches: "A verified phone", ack: "No" },
  { id: "call", label: "Phone call", reaches: "A verified phone", ack: "Press 1" },
];

/** The six `For you` words, before the `up` / `paused` split. */
export const STATE = {
  ready: "Ready",
  connected: "Connected",
  linked: "Linked",
  noDevice: "No device yet",
  notConnected: "Not connected",
  notLinked: "Not linked",
  noPhone: "No verified phone",
} as const;

/**
 * 54 §11.1 — the tone test is this exact regex: only these three words are `up`, everything
 * else is `paused`.
 */
export const READY = /^(Ready|Connected|Linked)$/;
