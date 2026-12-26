/**
 * The in-memory demo engine behind `UpcauseApi` (§5.8).
 *
 * No `import "client-only"` here, deliberately: §5.7 has `lib/api/server.ts` build this exact
 * object inside a `use cache` scope to render `/status/[slug]` and `/ack/[id]`.
 * See `deviations.md` 2026-12-25 §19.
 *
 * The 1-second tick is what `capabilities.realtime` promises. It starts on the first
 * `subscribe()` and stops when the last listener leaves, so a server render — which never
 * subscribes — never leaves a timer behind.
 */

import type { Clock } from "@/lib/clock";
import type { UpcauseApi } from "../contracts/api";
import { sharedDb, type MockContext } from "./db";
import { tick } from "./engine/incidents";
import { seed } from "./seed";
import { createAssistantRepository } from "./repositories/assistant";
import { createBillingRepository } from "./repositories/billing";
import { createDemoRepository } from "./repositories/demo";
import { createAckRepository, createIncidentRepository } from "./repositories/incidents";
import { createInsightsRepository, createReportRepository } from "./repositories/insights";
import { createIntegrationRepository } from "./repositories/integrations";
import { createMaintenanceRepository } from "./repositories/maintenance";
import { createMonitorRepository } from "./repositories/monitors";
import { createOncallRepository } from "./repositories/oncall";
import { createSessionRepository } from "./repositories/session";
import {
  createApiKeyRepository,
  createAuditRepository,
  createGroupRepository,
  createPlanRepository,
  createSsoRepository,
  createTeamRepository,
} from "./repositories/settings";
import { createStatusPageRepository } from "./repositories/statusPages";

export interface MockApiOptions {
  /** Every timestamp the engine writes or compares comes from here; nothing reads the wall clock. */
  readonly clock: Clock;
}

/** One tick per second; the escalation cursor is the only thing it can move. */
const TICK_MS = 1000;

export function createMockApi({ clock }: MockApiOptions): UpcauseApi {
  const db = sharedDb(() => seed(clock));

  let version = 0;
  const listeners = new Set<() => void>();
  const notify = (): void => listeners.forEach((l) => l());

  const ctx: MockContext = {
    db,
    clock,
    via: "console",
    touch() {
      version++;
      notify();
    },
  };

  const monitors = createMonitorRepository(ctx);

  let timer: ReturnType<typeof setInterval> | null = null;
  const start = (): void => {
    if (timer !== null || typeof setInterval !== "function") return;
    timer = setInterval(() => {
      if (tick(db, clock.now(), clock.timeZone()).length) ctx.touch();
    }, TICK_MS);
  };
  const stop = (): void => {
    if (timer === null) return;
    clearInterval(timer);
    timer = null;
  };

  return {
    capabilities: { kind: "mock", canBreakThings: true, realtime: true },
    monitors,
    incidents: createIncidentRepository(ctx),
    groups: createGroupRepository(ctx),
    oncall: createOncallRepository(ctx),
    integrations: createIntegrationRepository(ctx),
    maintenance: createMaintenanceRepository(ctx),
    statusPages: createStatusPageRepository(ctx),
    ack: createAckRepository(ctx),
    insights: createInsightsRepository(ctx),
    reports: createReportRepository(ctx),
    team: createTeamRepository(ctx),
    keys: createApiKeyRepository(ctx),
    sso: createSsoRepository(ctx),
    audit: createAuditRepository(ctx),
    plan: createPlanRepository(ctx),
    billing: createBillingRepository(ctx),
    assistant: createAssistantRepository(ctx, {
      create: (input) => monitors.create(input),
      update: (id, patch) => monitors.update(id, patch),
    }),
    session: createSessionRepository(ctx),
    demo: createDemoRepository(ctx),

    subscribe(listener) {
      listeners.add(listener);
      start();
      return () => {
        listeners.delete(listener);
        if (!listeners.size) stop();
      };
    },
    getVersion: () => version,
  };
}
