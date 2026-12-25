/** 51 §4.8, 54 §11.1 — a team tool an alert can be posted to. */

import type { IntegrationKind } from "./scalars";

export interface Integration {
  id: string;
  kind: IntegrationKind;
  name: string;
  /** Secondary line in the UI: channel name or host. */
  hint: string;
}

/**
 * The token, URL and signing secret go in and are never read back: "The token or URL is sealed
 * with a key that only the alerting side holds. These pages can never show it again."
 */
export type IntegrationInput =
  | { kind: "slack_app"; name: string; token: string; channel: string }
  | { kind: "discord"; name: string; url: string }
  | { kind: "webhook"; name: string; url: string; secret: string }
  | { kind: "telegram_chat"; name: string; chat_id: string };

/** What `POST /v1/integrations/{id}/test` reports back. */
export interface IntegrationTest {
  accepted: boolean;
  /** The integration's name, for the "A test message is on its way to …" toast. */
  name: string;
  kind: IntegrationKind;
}
