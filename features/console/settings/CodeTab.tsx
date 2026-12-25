"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button } from "@/components/kit";
import { Card, KeyValue } from "@/features/console/kit";
import { consoleStore } from "@/lib/store/consoleStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { CLI_SNIPPET, DRY_RUN_PROBE_ID, UPTIME_JSON, dryRunPlan } from "./code-samples";
import { CODE_BEHAVIOUR } from "./settings.copy";

/** 55 §C.4 — Settings → Monitors as code. Every space in the three `pre.ev` blocks is exact. */
export function CodeTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [exists, setExists] = useState<boolean | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const result = await api.monitors.get(DRY_RUN_PROBE_ID);
      if (live) setExists(result.ok);
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || exists === null) {
    return (
      <div className="cols eq">
        <Skeleton height="420px" radius="var(--r4)" />
        <Skeleton height="420px" radius="var(--r4)" />
      </div>
    );
  }

  return (
    <div className="cols eq">
      <Card title="uptime.json">
        <div className="bb">
          <pre className="ev">{UPTIME_JSON}</pre>
        </div>
      </Card>
      <div className="stack">
        <Card title="Plan, then apply">
          <div className="bb stack">
            <pre className="ev">{CLI_SNIPPET}</pre>
            <div>
              {/* 55 §C.4.3 — `ui.dry` is write-once per session; nothing ever resets it. */}
              <Button
                small
                kind="btn-f"
                label="Try a dry run"
                onClick={() => consoleStore.setUi({ dry: true })}
              />
            </div>
            {snapshot.ui.dry ? <pre className="ev">{dryRunPlan(exists)}</pre> : null}
          </div>
        </Card>
        <Card title="How it behaves">
          <div className="bb">
            <KeyValue rows={CODE_BEHAVIOUR} />
          </div>
        </Card>
      </div>
    </div>
  );
}
