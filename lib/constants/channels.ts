/** 51 §2, verbatim. */

/** Integration kind → the channel it sends on. */
export const KIND_CH = {
  slack_app: "slack",
  discord: "discord",
  telegram_chat: "telegram",
  webhook: "webhook",
} as const;
export type IntegrationKind = keyof typeof KIND_CH;

export const KIND_LABEL = {
  slack_app: "Slack",
  discord: "Discord",
  telegram_chat: "Telegram group",
  webhook: "Webhook",
} as const satisfies Record<IntegrationKind, string>;

/** Channel → sprite icon id. `sms` and `whatsapp` deliberately share `bubble`. */
export const CH_ICON = {
  email: "mail",
  push: "bell",
  slack: "hash",
  discord: "headset",
  telegram: "send",
  webhook: "hook",
  sms: "bubble",
  whatsapp: "bubble",
  call: "phone",
} as const;
export type ChannelId = keyof typeof CH_ICON;

export const PROVIDER = {
  email: "smtp1",
  push: "fcm",
  slack: "slack",
  discord: "discord",
  telegram: "telegram",
  webhook: "webhook",
  sms: "twilio1",
  whatsapp: "twilio1",
  call: "twilio1",
} as const satisfies Record<ChannelId, string>;

/** Channels that consume the monthly quota and are blocked on Free. */
export const PAID: readonly ChannelId[] = ["sms", "whatsapp", "call"];

/**
 * The *personal* channels a user may be targeted on — no `slack`/`discord`/`webhook`, those
 * only come from integrations. Order is the order the channel picker renders in.
 */
export const PCH: readonly ChannelId[] = ["push", "email", "telegram", "sms", "whatsapp", "call"];
