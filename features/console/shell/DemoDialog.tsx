"use client";

import { useEffect, useState, type ReactElement, type ReactNode } from "react";
import { Note } from "@/features/console/kit";
import type { DemoCandidates, UpcauseApi } from "@/lib/api/contracts";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";

interface RowProps {
  readonly title: ReactNode;
  readonly description: string;
  readonly onClick: () => void;
}

function Row({ title, description, onClick }: RowProps): ReactElement {
  return (
    <button className="demo-i" type="button" onClick={onClick}>
      <b>{title}</b>
      <span>{description}</span>
    </button>
  );
}

/**
 * 52 §6 — "Demo: break something". Candidate selection is a pure function over the store; it
 * lives behind `api.demo.candidates()` so the rules (up, not paused, a `LIGHT` type, prefer
 * `m_44` / `m_42`, the first group with more than one monitor up) stay in one place.
 */
export function DemoDialog(): ReactElement {
  const api = useApi();
  const [candidates, setCandidates] = useState<DemoCandidates | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const result = await api.demo.candidates();
      if (live && result.ok) setCandidates(result.data);
    })();
    return () => {
      live = false;
    };
  }, [api]);

  const run = (job: (seam: UpcauseApi) => Promise<void>): void => {
    closeDlg();
    if (!api) return;
    void job(api);
  };

  const one = candidates?.one ?? null;
  const group = candidates?.group ?? null;
  const slow = candidates?.slow ?? null;

  return (
    <>
      <p className="lede2">
        These pages run on sample data in your browser. Break something and watch it react: suspect,
        confirmed, one alert, escalation, recovery.
      </p>
      <div className="demo-l">
        {one === null ? null : (
          <Row
            title={`Take ${one.name} down`}
            description="One failed check, confirmed by the other regions, then one incident."
            onClick={() =>
              run(async (seam) => {
                await seam.demo.breakMonitors([one.id], "http_502", "critical");
                toast(
                  "One region saw a failure. Asking the other regions before anyone is told.",
                  "warn",
                );
              })
            }
          />
        )}
        {group === null ? null : (
          <Row
            title={`Take the whole ${group.name} group down`}
            description="Several monitors fail together and share one alert."
            onClick={() =>
              run(async (seam) => {
                // 52 §6 — EVERY monitor in the group, not just the ones that are up.
                const listed = await seam.monitors.list({ group: group.id });
                if (!listed.ok) return;
                await seam.demo.breakMonitors(
                  listed.data.items.map((m) => m.id),
                  "timeout",
                  "critical",
                );
                toast(
                  "One region saw a failure. Asking the other regions before anyone is told.",
                  "warn",
                );
              })
            }
          />
        )}
        {slow === null ? null : (
          <Row
            title={`Make ${slow.name} slow`}
            description="A warning, not an outage. It follows the warning route and nobody is phoned."
            onClick={() =>
              run(async (seam) => {
                await seam.demo.breakMonitors([slow.id], "slow", "warning");
                toast(`${slow.name} is slow on 3 checks in a row. A warning opened.`, "warn");
              })
            }
          />
        )}
        <Row
          title="A storm"
          description="Every monitor goes down at once: five alerts, then one digest for the team."
          onClick={() =>
            run(async (seam) => {
              const result = await seam.demo.storm();
              toast(
                result.ok && result.data
                  ? result.data + " monitors are going down at once."
                  : "Nothing is up, so nothing can go down.",
                result.ok && result.data ? "bad" : "warn",
              );
            })
          }
        />
        <Row
          title="The texts and calls run out"
          description="The plan's allowance is used up, so the next incident uses other channels."
          onClick={() =>
            run(async (seam) => {
              await seam.demo.exhaustPaid();
              toast("The texts and calls for this month are used. The next incident uses other channels.", "warn");
            })
          }
        />
        <Row
          title="A payment fails"
          description="The plan stays while it is tried again. Press it again for the next try."
          onClick={() =>
            run(async (seam) => {
              const result = await seam.demo.payFail();
              if (!result.ok) return;
              toast(
                result.data === "free"
                  ? "There is no paid plan, so no payment can fail."
                  : result.data === "ended"
                    ? "The last try failed. The team is on Free now: nothing was deleted."
                    : "The payment failed. Monitoring carries on.",
                result.data === "past_due" ? "bad" : "warn",
              );
            })
          }
        />
        <Row
          title="Start again"
          description="Put the sample data back as it was."
          onClick={() =>
            run(async (seam) => {
              await seam.demo.reset();
              toast("The sample data is back as it was.", "ok");
            })
          }
        />
        <Row
          title="Fix everything"
          description="Open incidents resolve, and whoever was told gets a recovery notice."
          onClick={() =>
            run(async (seam) => {
              const result = await seam.demo.fixAll();
              if (!result.ok) return;
              const n = result.data.resolved;
              toast(
                n
                  ? `Fixed. ${n}${n === 1 ? " incident" : " incidents"} resolved. Whoever was told gets a recovery notice.`
                  : "Nothing was broken.",
                "ok",
              );
            })
          }
        />
      </div>
      {/* 52 §6 — the inline `margin-top:12px` is the source's own, kept rather than promoted
          to a modifier class. */}
      {candidates !== null && one === null ? (
        <Note style={{ marginTop: 12 }}>Nothing is up yet. Add a monitor first.</Note>
      ) : null}
    </>
  );
}

export function openDemoDialog(): void {
  openDlg("Try a scenario", <DemoDialog />);
}
