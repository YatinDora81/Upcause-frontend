"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { Button, Chip } from "@/components/kit";
import { FakeButton } from "@/features/site/kit";
import { cx } from "@/lib/cx";
import { useAnnounce } from "@/lib/hooks/useAnnounce";
import { CLS, DRAFT, PLATFORM_IDS } from "./platform.data";

export interface StatusPageDraftProps {
  /** The contents of `#sp` — server markup, so the 90-day strips stay out of the bundle. */
  readonly children: ReactNode;
}

/**
 * 31 §5.2 — "Approve and post". One boolean, one way: `#sp` gains `.posted` and `#sp-draft`
 * gains `.done`, and the CSS does the rest.
 *
 * Client, because it is a click handler and a live announcement. It owns both elements because
 * `.posted .sp-live` needs the class on the *ancestor* of the note, so the two cannot be split.
 * Nothing is conditionally rendered: both halves of every state pair stay in the DOM (23 §8.4),
 * which is also what makes the no-JS rendering correct.
 *
 * The button is never disabled, and the sentence is re-announced on every press, as in the
 * source — a second press is a no-op for the classes.
 */
export function StatusPageDraft({ children }: StatusPageDraftProps): ReactElement {
  const announce = useAnnounce();
  const [posted, setPosted] = useState(false);

  const post = (): void => {
    setPosted(true);
    announce(DRAFT.announce);
  };

  return (
    <>
      <div id={PLATFORM_IDS.statusTile} className={cx(CLS.statusTile, posted && "posted")}>
        {children}
      </div>
      <div id={PLATFORM_IDS.draft} className={cx("draft", posted && "done")}>
        <p className="ui-top">
          <Chip icon="spark" label={DRAFT.by} />
          <span className="lab draft-w">{DRAFT.waiting}</span>
        </p>
        <p>{DRAFT.quote}</p>
        <p className="acts draft-go">
          <Button
            id={PLATFORM_IDS.post}
            kind="btn-f"
            small
            label={DRAFT.post}
            onClick={post}
          />
          <FakeButton label={DRAFT.edit} small />
        </p>
        <p className="acts draft-done ok">
          {/* `Icon` takes no `style`, and this one is 14px rather than the kit's 18px. */}
          <svg className={CLS.smallIcon} style={{ width: 14, height: 14 }} aria-hidden="true">
            <use href="#i-check" />
          </svg>
          {DRAFT.done}
        </p>
      </div>
    </>
  );
}
