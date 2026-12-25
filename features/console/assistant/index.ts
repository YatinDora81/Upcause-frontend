/** 55 §B — the Assistant slice. One barrel for the directory (architecture §2). */

export { AssistantView } from "./AssistantView";
export { Transcript, type TranscriptProps } from "./Transcript";
export { Turn, type TurnProps } from "./Turn";
export { PlanBlock, type PlanBlockProps } from "./PlanBlock";
export { Composer, type ComposerProps } from "./Composer";
export {
  asked,
  botTurn,
  planAt,
  runToast,
  userTurn,
  withRun,
  withTurns,
  withoutPlan,
  type RunToast,
} from "./answer";
export { SUGGESTIONS } from "./suggestions";
export { ASSISTANT_COPY } from "./assistant.copy";
