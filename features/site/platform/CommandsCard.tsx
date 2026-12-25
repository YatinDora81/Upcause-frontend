import type { ReactElement } from "react";
import { Box, Icon } from "@/components/kit";
import { PlanChat } from "./PlanChat";
import { PLAN } from "./platform.data";

/**
 * 23 §1.4 — bento card 4, the plain-English command and the plan it drafts.
 *
 * The card is server markup; only the chat inside it is a client leaf. Its `.bc-v` is **not**
 * `aria-hidden` — unlike cards 3, 5, 6 and 7, there is a real button in there.
 */
export function CommandsCard(): ReactElement {
  return (
    <Box as="article" className="bc">
      <div className="bc-v">
        <PlanChat />
      </div>
      <div className="bc-t">
        <h3>
          <Icon name={PLAN.icon} />
          {PLAN.title}
        </h3>
        <p>{PLAN.body}</p>
      </div>
    </Box>
  );
}
