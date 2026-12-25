import type { ReactElement } from "react";
import { Chip } from "@/components/kit";
import type { ChatTurn } from "@/lib/store/ui-state";
import { SUGGESTIONS } from "./suggestions";
import { Turn } from "./Turn";

export interface TranscriptProps {
  readonly turns: readonly ChatTurn[];
  /** A suggested prompt is asked exactly as if it had been typed (`ACT.ask`, §B.5). */
  readonly onAsk: (text: string) => void;
  readonly onConfirm: (index: number) => void;
  readonly onDismiss: (index: number) => void;
}

/**
 * 55 §B.4.2 — `div.chat#chat[aria-live=polite]`. The live region is the whole log, so each new
 * pair of turns is announced; the suggested prompts stand in for it while it is empty.
 */
export function Transcript({
  turns,
  onAsk,
  onConfirm,
  onDismiss,
}: TranscriptProps): ReactElement {
  return (
    <div className="chat" id="chat" aria-live="polite">
      {turns.length === 0 ? (
        <div className="sugg">
          {SUGGESTIONS.map((prompt) => (
            <Chip key={prompt} as="button" label={prompt} onClick={() => onAsk(prompt)} />
          ))}
        </div>
      ) : (
        turns.map((turn, index) => (
          <Turn
            key={index}
            turn={turn}
            index={index}
            onConfirm={onConfirm}
            onDismiss={onDismiss}
          />
        ))
      )}
    </div>
  );
}
