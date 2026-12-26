/**
 * Sites (§12). Every https address belongs to a site, its host. The certificate is watched
 * once per host and the domain once per registered domain, however many monitors point there.
 */

import { DAY } from "@/lib/format/time";
import { bareHost, regDomain } from "@/lib/accept";
import type { SitesSnapshot } from "../contracts/site";
import { hash } from "./engine/rng";
import type { Db } from "./db";

const ISSUERS = ["Let's Encrypt R10", "Let's Encrypt R11", "Let's Encrypt E5", "Let's Encrypt E6"];

export function sitesOf(db: Db, now: number): SitesSnapshot {
  const by: Record<string, string[]> = {};
  db.monitors.forEach((m) => {
    if (!/^https:/i.test(m.target)) return;
    const host = bareHost(m.target);
    if (!host) return;
    (by[host] ??= []).push(m.id);
  });

  const sites = Object.keys(by)
    .map((host) => {
      const domain = regDomain(host);
      const k = hash(host);
      if (db.certs[host] == null) db.certs[host] = now + (25 + (k % 60)) * DAY;
      if (db.domains[domain] == null) db.domains[domain] = now + (90 + (hash(domain) % 500)) * DAY;
      return {
        host,
        domain,
        issuer: ISSUERS[k % 4]!,
        cert: db.certs[host]!,
        monitorIds: by[host]!,
      };
    })
    .sort((a, b) => a.cert - b.cert);

  const domains = [...new Set(sites.map((s) => s.domain))]
    .map((d) => ({
      domain: d,
      expires: db.domains[d]!,
      hosts: sites.filter((s) => s.domain === d).map((s) => s.host),
    }))
    .sort((a, b) => a.expires - b.expires);

  return { sites, domains };
}
