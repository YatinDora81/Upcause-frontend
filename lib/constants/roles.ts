/** 51 §2, verbatim. Numeric, so `can()` is a comparison: owner ≥ admin ≥ member ≥ viewer. */
export const RANK = { viewer: 1, member: 2, admin: 3, owner: 4 } as const;
export type Role = keyof typeof RANK;

/** How an actor acted; written into every audit row. */
export const VIA = {
  console: "in the console",
  api: "through the API",
  slack: "from Slack",
  telegram: "from Telegram",
  call: "by pressing 1 on the call",
  link: "from the link in a message",
  assistant: "through the assistant",
} as const;
export type ViaCode = keyof typeof VIA;
