"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Box, LinkButton } from "@/components/kit";
import { EmptyState, PageHead } from "@/features/console/kit";
import type { Session } from "@/lib/api/contracts";
import { ROUTES } from "@/lib/constants/routes";
import { num } from "@/lib/format";
import { consoleStore } from "@/lib/store/consoleStore";
import { need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { asked, runToast, withRun, withTurns, withoutPlan } from "./answer";
import { ASSISTANT_COPY as COPY } from "./assistant.copy";
import { Composer } from "./Composer";
import { Transcript } from "./Transcript";

/**
 * Both states open with the same `<header class="ph">` — and only the enabled one has a lede
 * (§B.4.1), so the pre-seed shell carries the title alone and no copy has to be taken back.
 */
const Shell = (): ReactElement => (
  <>
    <PageHead title={COPY.title} />
    <Skeleton height="320px" radius="var(--r4)" />
  </>
);

/**
 * 55 §B — plain words in, API calls out, nothing changes before Confirm.
 *
 * The reply and the plan both come from `api.assistant.ask`, which only *describes*; the
 * mutation sits behind `api.assistant.confirm(planId)` and runs on no other path.
 */
export function AssistantView(): ReactElement {
  const snap = useConsole();
  const api = useApi();
  const rev = snap?.rev ?? -1;
  const [session, setSession] = useState<Session | null>(null);
  const [sent, setSent] = useState(0);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const result = await api.session.me();
      if (live && result.ok) setSession(result.data);
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snap) return <Shell />;

  const team = session?.team;
  if (team === undefined) return <Shell />;

  // §B.4.1 — switched off for the team: no lede, one empty state, one way back.
  if (!team.assistant) {
    return (
      <>
        <PageHead title={COPY.title} />
        <Box as="section">
          <EmptyState
            title={COPY.offTitle}
            description={COPY.offDescription}
            action={
              <LinkButton href={ROUTES.settings} kind="btn-t" small label={COPY.offAction} />
            }
          />
        </Box>
      </>
    );
  }

  const say = (text: string): void => {
    const question = asked(text);
    if (question === "" || !api) return;
    void (async () => {
      const result = await api.assistant.ask(question);
      // The seam's only two refusals — an empty question and a switched-off assistant — are
      // both already excluded above, so there is no copy for this branch in the source.
      if (!result.ok) return;
      consoleStore.updateUi((ui) => ({ chat: withTurns(ui.chat, question, result.data) }));
      setSent((n) => n + 1);
    })();
  };

  const confirm = (index: number): void => {
    // §B.5 rule 2 — the gate comes first, exactly as `ACT["plan-ok"]` orders it: a viewer is
    // refused before the plan is even read.
    if (!need(session?.user.role, "member")) return;
    const turn = snap.ui.chat[index];
    if (!api || turn === undefined || turn.role !== "bot" || turn.plan === null) return;
    const planId = turn.plan.id;
    // §B.5 rule 3 — `ui.via` reads "assistant" for the duration of the run and is then reset to
    // the literal "console", not to a saved previous value. The audit rows are stamped behind
    // the seam, which flips its own `via` across the same window.
    consoleStore.setUi({ via: "assistant" });
    void (async () => {
      const result = await api.assistant.confirm(planId);
      consoleStore.setUi({ via: "console" });
      if (!result.ok) return;
      const { done } = result.data;
      consoleStore.updateUi((ui) => ({ chat: withRun(ui.chat, index, done) }));
      const said = runToast(done);
      toast(said.text, said.tone);
    })();
  };

  const dismiss = (index: number): void => {
    consoleStore.updateUi((ui) => ({ chat: withoutPlan(ui.chat, index) }));
  };

  return (
    <>
      <PageHead title={COPY.title} sub={COPY.lede} />
      <Box as="section">
        <div className="bb">
          <Transcript
            turns={snap.ui.chat}
            onAsk={say}
            onConfirm={confirm}
            onDismiss={dismiss}
          />
          <Composer onSubmit={say} sent={sent} />
          {/* §D.4 — the source's own `style="margin-top:12px"`, kept rather than promoted. */}
          <p className="lab" style={{ marginTop: 12 }}>
            {COPY.footerLead}
            {num(team.tokens)}
            {COPY.footerTail}
          </p>
        </div>
      </Box>
    </>
  );
}
