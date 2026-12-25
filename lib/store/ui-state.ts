/**
 * 51 §3 — the `ui` object, typed.
 *
 * The source's key names are kept exactly (`via n q ms mt mg is range creg days evr av chat
 * code tries draft first pendingMon`) so the ported `seg` / filter controls bind one-to-one
 * (§5.9). Every field is `readonly`: the store replaces `ui` on each write, and an in-place
 * `ui.chat.push(…)` would leave the array identity unchanged and silently skip the re-render.
 *
 * This module is deliberately free of `"use client"` and `import "client-only"` — it is plain
 * data and a type surface that server files must be able to read. See deviations.md
 * 2026-12-25 §20.
 */

import type {
  AssistantPlan,
  AssistantToken,
  AuditVia,
  IncidentState,
  MonitorInput,
  MonitorStatusFilter,
  MonitorType,
  PolicyInput,
  RangeKey,
  RegionId,
  ViaCode,
} from "@/lib/api/contracts";

/** 55 §B.2 — the user's half of a turn; rendered as `<p class="bub me">` with escaped text. */
export interface UserTurn {
  readonly role: "me";
  readonly text: string;
}

/** 55 §B.2 — the bot's half. Already tokenised, so no bot turn needs `dangerouslySetInnerHTML`. */
export interface BotTurn {
  readonly role: "bot";
  readonly reply: readonly AssistantToken[];
  /** Dismiss sets this to `null`; the reply paragraph stays (55 §B.5 rule 7). */
  readonly plan: AssistantPlan | null;
  /** Present only once Confirm has run. One boolean per call, in order; never cleared. */
  readonly done?: readonly boolean[];
}

export type ChatTurn = UserTurn | BotTurn;

export interface UiState {
  /** How the current actor is acting; written into every audit row. `"assistant"` for the
   *  duration of a confirmed plan, then back to the literal `"console"` (55 §B.5 rule 3). */
  readonly via: ViaCode;
  /** Tick counter. The source re-renders the monitors page every 30th tick. */
  readonly n: number;
  /** Global / monitor search query. */
  readonly q: string;
  /** Monitors page: status filter. */
  readonly ms: MonitorStatusFilter;
  /** Monitors page: type filter. */
  readonly mt: "all" | MonitorType;
  /** Monitors page: group filter — `"all"` or a `Group["id"]`. */
  readonly mg: "all" | string;
  /** Incidents page: state filter. */
  readonly is: "all" | IncidentState;
  /** Chart range key, one of `RANGES`. */
  readonly range: RangeKey;
  /** Chart region filter. */
  readonly creg: "all" | RegionId;
  /** Uptime window in days (insights / uptime widget). */
  readonly days: number;
  /** Evidence region. `""` until the detail view clamps it to the failed set (53 §4.6). */
  readonly evr: "" | RegionId;
  /** Audit-log "Through" filter. `AuditVia` because `db.audit` also carries `"code"`. */
  readonly av: "all" | AuditVia;
  /** Assistant transcript. The index into it is a plan's identity (55 §B.2). */
  readonly chat: readonly ChatTurn[];
  /** Verification codes keyed by contact id (54 §10.4). */
  readonly code: Readonly<Record<string, string>>;
  /** Attempt counters keyed by the same ids as `code`; five wrong tries burn the code. */
  readonly tries: Readonly<Record<string, number>>;
  /** The policy editor's in-flight document — exactly what `oncall.putPolicy` takes (54 §10.3). */
  readonly draft: PolicyInput | null;
  /** First-run `?url=` marker; cleared before the dialog opens so it fires once (52 §4.2). */
  readonly first: string;
  /** A monitor whose first check failed, awaiting "Save anyway" (53 §5.4). */
  readonly pendingMon: MonitorInput | null;
  /** API-key one-time secret; cleared on leaving `/settings/keys` (55 §C.2). Declared rather
   *  than assigned into existence as the source does — see deviations.md 2026-12-25 §21. */
  readonly secret: string;
  /** Monitors-as-code dry run has been requested. Write-once per session (55 §C.3). */
  readonly dry: boolean;
}

/** 51 §3, value for value. */
export const initialUi: UiState = Object.freeze({
  via: "console",
  n: 0,
  q: "",
  ms: "all",
  mt: "all",
  mg: "all",
  is: "all",
  range: "24h",
  creg: "all",
  days: 30,
  evr: "",
  av: "all",
  chat: [],
  code: {},
  tries: {},
  draft: null,
  first: "",
  pendingMon: null,
  secret: "",
  dry: false,
} satisfies UiState);
