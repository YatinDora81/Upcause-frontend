/**
 * 55 §B — plain words in, API calls out, nothing changes before Confirm.
 *
 * `ask()` only *describes*. The mutation lives behind `confirm(planId)`, so a reply can be
 * rendered, stored and replayed without any risk of it having already done something.
 */

export interface AssistantLink {
  /** Incident id. The reply's only intentional markup is a link to one. */
  incident: string;
  text: string;
}

/**
 * A reply is a token list, not an HTML string: the source built `<a href="#/incidents/…">`
 * by hand, which would force `dangerouslySetInnerHTML` on every bot turn (55 §B.2).
 */
export type AssistantToken = { text: string } | { link: AssistantLink };

export interface PlannedCall {
  method: "POST" | "PATCH";
  path: string;
  /** The one-line reason shown beside the call, e.g. `"the monitor you asked for"`. */
  why: string;
}

export interface AssistantPlan {
  id: string;
  summary: string;
  calls: PlannedCall[];
}

export interface AssistantAnswer {
  /** The bot's reply, already tokenised. */
  reply: AssistantToken[];
  /** Absent when the question only read something. */
  plan?: AssistantPlan;
  /** Tokens the team has used this month after this message (a flat +350 per message). */
  tokens: number;
}

/** One boolean per call, in order. A call that returned anything but `false` is done. */
export interface AssistantRun {
  done: boolean[];
}
