/** `me()`, the team, and sign-out — one read, so the shell never renders half a session. */

import type { SessionRepository } from "../../contracts/api";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import type { Session, Team } from "../../contracts/team";
import { meOf, type MockContext } from "../db";

export function createSessionRepository(ctx: MockContext): SessionRepository {
  const { db } = ctx;

  return {
    async me(): Promise<Result<Session>> {
      const user = meOf(db);
      if (!user) return err("unauthorized", 401, "You are signed out.");
      return ok({ user, team: db.team });
    },

    async team(): Promise<Result<Team>> {
      return ok(db.team);
    },

    /** Demo-side: there is no cookie to clear, so the navigation is the whole of it. */
    async signOut(): Promise<Result<void>> {
      return ok(undefined);
    },
  };
}
