/**
 * 55 §B — plain words in, API calls out, nothing changes before Confirm.
 *
 * `ask()` only describes. The mutation is held in this closure against the plan id, so a reply
 * can be rendered, stored and replayed without ever having already done something. The reply is
 * a token list rather than an HTML string: the source hand-built `<a href="#/incidents/…">`,
 * which would force `dangerouslySetInnerHTML` on every bot turn (§B.2).
 */

import { IVS } from "@/lib/constants/domain";
import { every, pct } from "@/lib/format/number";
import { cap, causeWords, hostOf } from "@/lib/format/text";
import { DAY, dayS, dur } from "@/lib/format/time";
import type { AssistantRepository } from "../../contracts/api";
import type {
  AssistantAnswer,
  AssistantPlan,
  AssistantRun,
  AssistantToken,
} from "../../contracts/assistant";
import type { MonitorInput, MonitorPatch } from "../../contracts/monitor";
import type { Monitor } from "../../contracts/monitor";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import { planOf, userOf, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { shiftAt } from "../engine/oncall";
import { upPct } from "../engine/uptime";

/** Flat, per message. */
export const TOKENS_PER_MESSAGE = 350;

const FALLBACK =
  "I understand a few kinds of sentence: “watch shop.example.com every 5 minutes”, “pause Staging site”, “what broke in the last 30 days”, “open incidents”, “who is on call”, “uptime”.";

const text = (t: string): AssistantToken => ({ text: t });

/** The two calls a plan may hold. Both go through the monitor repository, rules included. */
export interface AssistantActions {
  create(input: MonitorInput): Promise<Result<Monitor>>;
  update(id: string, patch: MonitorPatch): Promise<Result<Monitor>>;
}

export function createAssistantRepository(
  ctx: MockContext,
  actions: AssistantActions,
): AssistantRepository {
  const { db } = ctx;
  /** planId → the calls, in order. A call resolving to `false` is "refused". */
  const plans = new Map<string, (() => Promise<boolean>)[]>();

  const answer = (q: string): { reply: AssistantToken[]; plan?: AssistantPlan } => {
    const s = q.toLowerCase();

    const w = q.match(
      /\b(?:watch|monitor|check)\s+(\S+\.\S+)(?:.*?\bevery\s+(\d+)\s*(s|sec|second|m|min|minute))?/i,
    );
    if (w?.[1]) {
      let target = w[1].replace(/[.,;]+$/, "");
      if (!/^https?:\/\//i.test(target)) target = "https://" + target;
      const iv = w[2] ? (/^m/i.test(w[3] ?? "") ? +w[2] * 60 : +w[2]) : 60;
      const input: MonitorInput = {
        name: hostOf(target),
        type: "http",
        target,
        interval: iv,
        regions: ["sgp", "fra", "iad"],
        quorum: 2,
        confirm: 1,
        spec: { method: "GET" },
        policy: "",
        group: "",
        tags: [],
      };
      const id = nid(db, "plan");
      plans.set(id, [
        async () => {
          // The same four refusals the source's closure checks before it calls `addMonitor`.
          if (
            db.monitors.length >= planOf(db).monitors ||
            iv < planOf(db).min ||
            !IVS.some((x) => x[0] === iv) ||
            db.monitors.some((m) => m.target === target)
          ) {
            return false;
          }
          return (await actions.create(input)).ok;
        },
      ]);
      return {
        reply: [text("Here is what I would do.")],
        plan: {
          id,
          summary: "Create an HTTP monitor for " + target + ", checked every " + every(iv) + ".",
          calls: [{ method: "POST", path: "/v1/monitors", why: "the monitor you asked for" }],
        },
      };
    }

    const pm = s.match(/\b(pause|resume)\s+(.+)/);
    if (pm?.[1] && pm[2]) {
      const wanted = pm[2].trim().replace(/[.!]$/, "");
      const m = db.monitors.find((x) => x.name.toLowerCase() === wanted);
      if (!m) {
        return {
          reply: [
            text(
              "I could not find a monitor with that name. Use the exact name from the Monitors page.",
            ),
          ],
        };
      }
      const paused = pm[1] === "pause";
      const id = nid(db, "plan");
      plans.set(id, [async () => (await actions.update(m.id, { paused })).ok]);
      return {
        reply: [text("Here is what I would do.")],
        plan: {
          id,
          summary: cap(pm[1]) + " " + m.name + ".",
          calls: [
            {
              method: "PATCH",
              path: "/v1/monitors/" + m.id + "?if_match=" + m.version,
              why: paused ? "paused: true" : "paused: false",
            },
          ],
        },
      };
    }

    if (/on.?call/.test(s)) {
      if (!db.schedules.length) {
        return {
          reply: [text("There is no on-call schedule yet. Policies page named people instead.")],
        };
      }
      const tz = ctx.clock.timeZone();
      const now = ctx.clock.now();
      return {
        reply: [
          text(
            db.schedules
              .map((sc) => {
                const sh = shiftAt(sc, now, tz);
                return sh
                  ? (userOf(db, sh.user)?.name ?? "") +
                      " is on call for " +
                      sc.name +
                      " until " +
                      dayS(sh.to, tz) +
                      "."
                  : "Nobody is on call for " + sc.name + " yet.";
              })
              .join(" "),
          ),
        ],
      };
    }

    if (/incident|broke|down|outage/.test(s)) {
      const open = /open|now|right/.test(s);
      const list = db.incidents.filter((i) =>
        open ? !i.resolved : i.started > ctx.clock.now() - 30 * DAY,
      );
      if (!list.length) {
        return {
          reply: [text(open ? "Nothing is open. All quiet." : "No incidents in the last 30 days.")],
        };
      }
      const reply: AssistantToken[] = [text(open ? "Open right now: " : "In the last 30 days: ")];
      list.forEach((i, k) => {
        if (k) reply.push(text("; "));
        reply.push({ link: { incident: i.id, text: i.id } });
        reply.push(
          text(
            " " +
              i.name +
              " " +
              causeWords(i.cause) +
              (i.resolved ? ", " + dur(i.resolved - i.started) : ", still open"),
          ),
        );
      });
      reply.push(text("."));
      return { reply };
    }

    if (/uptime/.test(s)) {
      const t = ctx.clock.now();
      const u = upPct(db.monitors, t - 30 * DAY, t);
      return {
        reply: [
          text(
            "Uptime over 30 days: " + pct(u, 3) + " across " + db.monitors.length + " monitors.",
          ),
        ],
      };
    }

    return { reply: [text(FALLBACK)] };
  };

  return {
    async ask(q): Promise<Result<AssistantAnswer>> {
      const asked = q.trim();
      if (!asked) return err("validation", 400, "Say something first.");
      if (!db.team.assistant) return err("forbidden", 403, "The assistant is switched off.");
      const a = answer(asked);
      db.team.tokens += TOKENS_PER_MESSAGE;
      ctx.touch();
      return ok(
        a.plan
          ? { reply: a.reply, plan: a.plan, tokens: db.team.tokens }
          : { reply: a.reply, tokens: db.team.tokens },
      );
    },

    async confirm(planId): Promise<Result<AssistantRun>> {
      const calls = plans.get(planId);
      if (!calls) return err("not_found", 404, "That plan is no longer available.");
      // Audit rows written while the plan runs read "Assistant" in the Through column; the
      // source resets to the literal "console" afterwards, not to a saved previous value.
      ctx.via = "assistant";
      const done: boolean[] = [];
      for (const run of calls) {
        try {
          done.push((await run()) !== false);
        } catch {
          done.push(false);
        }
      }
      ctx.via = "console";
      plans.delete(planId);
      ctx.touch();
      return ok({ done });
    },
  };
}
