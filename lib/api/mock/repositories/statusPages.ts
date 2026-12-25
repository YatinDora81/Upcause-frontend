/**
 * 54 §12 — the admin side of status pages, and the public snapshot `/status/[slug]` reads
 * through `lib/api/server.ts` inside a `use cache` scope.
 *
 * The public read returns DTOs: `Infinity` never leaves this file (§5.3).
 */

import { DAY } from "@/lib/format/time";
import type { StatusPageRepository } from "../../contracts/api";
import type { Monitor } from "../../contracts/monitor";
import type { Result } from "../../contracts/result";
import { err, ok } from "../../contracts/result";
import type { ComponentState } from "../../contracts/scalars";
import type {
  DomainInput,
  StatusComponent,
  StatusPage,
  StatusPageInput,
  UpdateInput,
} from "../../contracts/status-page";
import type {
  PublicComponentDto,
  PublicIncidentDto,
  PublicStatusSnapshotDto,
} from "../../contracts/wire";
import { groupName, monOf, mstat, planOf, pushAudit, type MockContext } from "../db";
import { nid } from "../engine/ids";
import { hash } from "../engine/rng";
import { dayBars, upPct } from "../engine/uptime";
import { covers, winNow } from "../engine/windows";

const SLUG = /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/;
const HOST = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const EMAIL = /^\S+@\S+\.\S+$/;

/** A component is either a whole group or one monitor. */
const compMons = (db: { monitors: Monitor[] }, c: StatusComponent): Monitor[] =>
  (c.group
    ? db.monitors.filter((m) => m.group === c.group)
    : [db.monitors.find((m) => m.id === c.monitor)]
  ).filter((m): m is Monitor => !!m);

export function createStatusPageRepository(ctx: MockContext): StatusPageRepository {
  const { db } = ctx;
  const find = (id: string): StatusPage | undefined => db.pages.find((p) => p.id === id);

  return {
    async pages(): Promise<Result<readonly StatusPage[]>> {
      return ok(db.pages);
    },

    async upsertPage(i: StatusPageInput): Promise<Result<StatusPage>> {
      const slug = i.slug.trim().toLowerCase();
      const old = i.id ? find(i.id) : undefined;
      const fields: Record<string, string> = {};
      if (!i.title.trim() || i.title.length > 100) fields["title"] = "1 to 100 characters.";
      if (!SLUG.test(slug)) fields["slug"] = "3 to 50 lowercase letters, digits and hyphens.";
      else if (db.pages.some((p) => p.slug === slug && p !== old)) {
        fields["slug"] = "That address is taken.";
      }
      if (Object.keys(fields).length) return err("validation", 400, "", fields);

      // Component names are snapshotted at save time.
      const components = i.components.map((c) =>
        c.group
          ? { name: groupName(db, c.group), group: c.group }
          : { name: monOf(db, c.monitor ?? "")?.name ?? c.name, monitor: c.monitor ?? "" },
      );
      const data = { title: i.title.trim(), slug, published: i.published, components };
      const saved: StatusPage = old
        ? Object.assign(old, data)
        : { id: nid(db, "sp"), subscribers: 0, domains: [], updates: [], ...data };
      if (!old) db.pages.push(saved);
      pushAudit(db, ctx.clock.now(), ctx.via, "status_page.put", slug);
      ctx.touch();
      return ok(saved);
    },

    async deletePage(id): Promise<Result<void>> {
      db.pages = db.pages.filter((p) => p.id !== id);
      pushAudit(db, ctx.clock.now(), ctx.via, "status_page.delete", id);
      ctx.touch();
      return ok(undefined);
    },

    async postUpdate(pid, i: UpdateInput): Promise<Result<StatusPage>> {
      const p = find(pid);
      if (!p) return err("not_found", 404, "No status page with that id.");
      if (!i.body.trim() || i.body.length > 5000) {
        return err("validation", 400, "", { body: "1 to 5000 characters." });
      }
      p.updates.unshift({
        id: nid(db, "upd"),
        state: i.state,
        title: i.title.trim(),
        body: i.body.trim(),
        at: ctx.clock.now(),
        inc: i.inc,
      });
      pushAudit(db, ctx.clock.now(), ctx.via, "status_page.update", p.slug);
      ctx.touch();
      return ok(p);
    },

    async addDomain(pid, i: DomainInput): Promise<Result<StatusPage>> {
      const p = find(pid);
      if (!p) return err("not_found", 404, "No status page with that id.");
      if (!planOf(db).domain) {
        return err("forbidden", 403, "A status page on your own domain needs the pro plan.", {
          _: "A status page on your own domain needs the pro plan.",
        });
      }
      const host = i.host.trim().toLowerCase();
      if (!HOST.test(host)) {
        return err("validation", 400, "", { host: "A hostname like status.example.com." });
      }
      const token = "uptime-verify=" + hash(host).toString(16) + hash(host + "x").toString(16);
      p.domains.push({ id: nid(db, "dom"), host, state: "pending", token });
      pushAudit(db, ctx.clock.now(), ctx.via, "status_page.domain", host);
      ctx.touch();
      return ok(p);
    },

    async deleteDomain(pid, did): Promise<Result<StatusPage>> {
      const p = find(pid);
      if (!p) return err("not_found", 404, "No status page with that id.");
      p.domains = p.domains.filter((d) => d.id !== did);
      pushAudit(db, ctx.clock.now(), ctx.via, "status_page.domain_delete", did);
      ctx.touch();
      return ok(p);
    },

    /** Demo-side DNS check: the record is "found" and the domain goes live. */
    async verifyDomain(pid, did): Promise<Result<StatusPage>> {
      const p = find(pid);
      const d = p?.domains.find((x) => x.id === did);
      if (!p || !d) return err("not_found", 404, "No domain with that id.");
      d.state = "live";
      ctx.touch();
      return ok(p);
    },

    /** The answer is the same whether or not the address was already on the list. */
    async subscribe(slug, email): Promise<Result<void>> {
      if (!EMAIL.test(email)) {
        return err("validation", 400, "", { email: "That does not look like an email address." });
      }
      const p = db.pages.find((x) => x.slug === slug);
      if (p) p.subscribers++;
      ctx.touch();
      return ok(undefined);
    },

    async publicPage(slug): Promise<Result<PublicStatusSnapshotDto | null>> {
      const p = db.pages.find((x) => x.slug === slug);
      if (!p) return ok(null);
      const t = ctx.clock.now();
      const tz = ctx.clock.timeZone();

      const components: PublicComponentDto[] = p.components.map((c) => {
        const ms = compMons(db, c);
        const maint = ms.some((m) =>
          db.windows.some((w) => covers(w, m) && winNow(w, t).state === "active"),
        );
        // Maintenance beats down beats degraded beats up.
        const state: ComponentState = maint
          ? "maintenance"
          : ms.some((m) => mstat(m) === "down")
            ? "down"
            : ms.some((m) => mstat(m) === "degraded")
              ? "degraded"
              : "up";
        return {
          name: c.name,
          state,
          uptime: upPct(ms, t - 90 * DAY, t),
          days: dayBars(ms, t, tz),
        };
      });

      // The banner's precedence is a different order: down, degraded, maintenance, up.
      const banner: ComponentState = components.some((c) => c.state === "down")
        ? "down"
        : components.some((c) => c.state === "degraded")
          ? "degraded"
          : components.some((c) => c.state === "maintenance")
            ? "maintenance"
            : "up";

      const ids = p.components.flatMap((c) => compMons(db, c).map((m) => m.id));
      const incidents: PublicIncidentDto[] = db.incidents
        .filter(
          (i) =>
            i.severity === "critical" &&
            ids.includes(i.monitor) &&
            i.started > t - 90 * DAY &&
            !i.quiet,
        )
        .map((i) => ({
          id: i.id,
          name: i.name,
          started: i.started,
          resolved: i.resolved ?? null,
        }));

      return ok({
        slug: p.slug,
        title: p.title,
        published: p.published,
        banner,
        components,
        updates: p.updates.map((u) => ({
          id: u.id,
          state: u.state,
          title: u.title,
          body: u.body,
          at: u.at,
        })),
        incidents,
        generated_at: t,
      });
    },
  };
}
