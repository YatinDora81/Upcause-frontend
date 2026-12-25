/**
 * 55 §B.5 — the client half of `say()`, as pure data.
 *
 * The six-branch intent parser itself is behind the seam (`api.assistant.ask`): it resolves
 * monitor names, schedules and incidents out of the store, and it keeps each plan's `run`
 * closure so that *nothing* can mutate before Confirm (§B.5 rule 1). What belongs on this side
 * is the transcript algebra the view reduces over — pure, and tested next to the branches it
 * consumes. See deviations.md 2026-12-25 entry 75.
 */

import type { AssistantAnswer, AssistantPlan } from "@/lib/api/contracts";
import type { BotTurn, ChatTurn, UserTurn } from "@/lib/store/ui-state";
import { ASSISTANT_COPY } from "./assistant.copy";

/** §B.5 — `q = (q || "").trim()`. An empty question is a silent no-op, not an error. */
export const asked = (text: string): string => text.trim();

export const userTurn = (text: string): UserTurn => ({ role: "me", text });

/** `plan` is `null` rather than absent, because Dismiss writes that same shape (§B.5 rule 7). */
export const botTurn = (reply: AssistantAnswer): BotTurn => ({
  role: "bot",
  reply: reply.reply,
  plan: reply.plan ?? null,
});

/** §B.5 — two turns per message, the user's first. */
export const withTurns = (
  chat: readonly ChatTurn[],
  question: string,
  reply: AssistantAnswer,
): readonly ChatTurn[] => [...chat, userTurn(question), botTurn(reply)];

const patchBot = (
  chat: readonly ChatTurn[],
  index: number,
  patch: (turn: BotTurn) => BotTurn,
): readonly ChatTurn[] => {
  const turn = chat[index];
  if (turn === undefined || turn.role !== "bot") return chat;
  const next = [...chat];
  next[index] = patch(turn);
  return next;
};

/** Dismiss clears the plan and keeps the reply paragraph (§B.5 rule 7). */
export const withoutPlan = (chat: readonly ChatTurn[], index: number): readonly ChatTurn[] =>
  patchBot(chat, index, (turn) => ({ ...turn, plan: null }));

/**
 * Confirm records one boolean per call, in order. Its presence is what swaps the confirm row
 * for the result badges, and it is never cleared (§B.5 rule 5).
 */
export const withRun = (
  chat: readonly ChatTurn[],
  index: number,
  done: readonly boolean[],
): readonly ChatTurn[] => patchBot(chat, index, (turn) => ({ ...turn, done }));

/** The plan a chat index identifies — the source's `ui.chat[+el.dataset.id].plan` (§B.2). */
export const planAt = (chat: readonly ChatTurn[], index: number): AssistantPlan | null => {
  const turn = chat[index];
  return turn === undefined || turn.role !== "bot" ? null : turn.plan;
};

export interface RunToast {
  readonly text: string;
  readonly tone: "ok" | "bad";
}

/** §B.5 rule 6 — every step done, or the one refusal line. An empty plan counts as done. */
export const runToast = (done: readonly boolean[]): RunToast =>
  done.every(Boolean)
    ? { text: ASSISTANT_COPY.ranOk, tone: "ok" }
    : { text: ASSISTANT_COPY.ranBad, tone: "bad" };
