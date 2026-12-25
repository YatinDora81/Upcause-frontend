/**
 * 51 §7.10–7.11 — checks are worked out from the clock, so new ones appear as time passes.
 * One region per slot, in turn.
 */

import type { Ms } from "@/lib/clock";
import { WEB, type RegionId } from "@/lib/constants/domain";
import { DAY } from "@/lib/format/time";
import type { Beat, Check } from "../../contracts/check";
import type { Monitor } from "../../contracts/monitor";
import type { CauseCode } from "../../contracts/scalars";
import { atLocalTime } from "./oncall";
import { hash, noise } from "./rng";

const TLS_TYPES = /^(http|keyword|ssl)$/;

export function checkAt(m: Monitor, slot: Ms): Check {
  const n = Math.round(slot / (m.interval * 1000));
  const rs: readonly RegionId[] = m.regions.length ? m.regions : ["fra"];
  const region = rs[((n % rs.length) + rs.length) % rs.length] ?? "fra";
  const o = m.outages.find((x) => slot >= x.from && slot < x.to);
  const r = noise(hash(m.id) + n);
  const base = m.base[region] || 180;
  let total = Math.round(base * (0.94 + r * 0.14));
  let ok = true;
  let error: "" | CauseCode = "";
  let code = WEB.includes(m.type) ? 200 : 0;
  // A slow check is still a successful check: `ok` and the healthy code both stay (51 §7.10).
  if (o && o.cause === "slow") total = Math.round(2150 + r * 300);
  else if (o) {
    ok = false;
    error = o.cause;
    code = /^http_/.test(o.cause) ? +o.cause.slice(5) : 0;
    total = o.cause === "timeout" ? m.timeout * 1000 : Math.round(base * (6 + r * 5));
  }
  const dns = Math.round(total * 0.065);
  const tcp = Math.round(total * 0.168);
  const tls = TLS_TYPES.test(m.type) && !/^http:/.test(m.target) ? Math.round(total * 0.261) : 0;
  return {
    at: slot,
    region,
    ok,
    error,
    code,
    total,
    dns,
    tcp,
    tls,
    ttfb: Math.max(0, total - dns - tcp - tls),
    kind: "scheduled",
  };
}

/** Newest first, exactly `count` long at most. */
export function checksOf(m: Monitor, count: number, now: Ms): Check[] {
  if (m.type === "cron" || m.paused) return [];
  const iv = m.interval * 1000;
  // A per-monitor phase offset, so monitors do not all check on the same second.
  const off = (hash(m.id) % m.interval) * 1000;
  const out: Check[] = [];
  const rs = m.regions;
  for (
    let slot = Math.floor((now - off) / iv) * iv + off, k = 0;
    k < count && slot >= m.created;
    k++, slot -= iv
  ) {
    out.push(checkAt(m, slot));
  }
  if (m.first) out.push(m.first);
  // The failed check and the confirmations the other regions took at once.
  m.outages
    .filter((o) => o.live && o.sev !== "warning")
    .forEach((o) =>
      rs.forEach((r, k) => {
        const c = checkAt(m, o.from);
        out.push({
          ...c,
          at: o.from + (k ? 1400 + k * 500 : 0),
          region: r,
          kind: k ? "confirm" : "scheduled",
        });
      }),
    );
  return out.sort((a, b) => b.at - a.at).slice(0, count);
}

/**
 * The last `n` check-ins of a cron monitor, newest first. The anchor is today at local 02:00:41,
 * pulled back a flat day when that is still in the future — it matches the seeded `inc_5` start.
 */
export function beats(m: Monitor, n: number, now: Ms, tz: string): Beat[] {
  let last = atLocalTime(now, tz, 2, 0, 41);
  if (last > now) last -= DAY;
  return Array.from({ length: n }, (_, k) => {
    const at = last - k * m.interval * 1000;
    return {
      at,
      none: at < m.created,
      // The leading edge is widened by one second.
      ok: !m.outages.some((o) => at >= o.from - 1000 && at < o.to),
    };
  });
}
