import Link from "next/link";
import { Fragment, type ReactElement } from "react";
import type { AssistantToken } from "@/lib/api/contracts";
import { incidentHref } from "@/lib/constants/routes";
import type { ChatTurn } from "@/lib/store/ui-state";
import { PlanBlock } from "./PlanBlock";

interface ReplyTextProps {
  readonly reply: readonly AssistantToken[];
}

/**
 * 55 §B.2 / §D.3.1 — **the one intentionally unescaped fragment in the source.** The bot turn
 * is built as `<p>${t.text}</p>` with no `esc()`, purely so the `<a href="#/incidents/{id}">`
 * the incidents branch writes survives; every other piece of that sentence is escaped inside
 * `answer()` before it is joined.
 *
 * The contract tokenises the reply instead (`AssistantToken`), so the anchor is a real `<Link>`
 * and this slice ships no `dangerouslySetInnerHTML` at all. The quirk is isolated here: this is
 * the only component in the slice that may render markup out of a reply.
 */
function ReplyText({ reply }: ReplyTextProps): ReactElement {
  return (
    <p>
      {reply.map((token, i) =>
        "link" in token ? (
          <Link key={i} href={incidentHref(token.link.incident)}>
            {token.link.text}
          </Link>
        ) : (
          <Fragment key={i}>{token.text}</Fragment>
        ),
      )}
    </p>
  );
}

export interface TurnProps {
  readonly turn: ChatTurn;
  /** The array index. It is the plan's identity for Confirm and Dismiss (§B.2). */
  readonly index: number;
  readonly onConfirm: (index: number) => void;
  readonly onDismiss: (index: number) => void;
}

/** 55 §B.2 — `turnHTML(t, i)`: `.bub.me` for the person, `.bub.bot` for the reply. */
export function Turn({ turn, index, onConfirm, onDismiss }: TurnProps): ReactElement {
  if (turn.role === "me") return <p className="bub me">{turn.text}</p>;

  return (
    <div className="bub bot">
      <ReplyText reply={turn.reply} />
      {turn.plan === null ? null : (
        <PlanBlock
          plan={turn.plan}
          done={turn.done}
          onConfirm={() => onConfirm(index)}
          onDismiss={() => onDismiss(index)}
        />
      )}
    </div>
  );
}
