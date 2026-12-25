/**
 * §5.3 — THE BORDER, and the only one.
 *
 * The domain keeps `Infinity` because the engine's arithmetic relies on it. The wire never
 * carries it: `JSON.stringify` turns it into `null`, the RSC payload and a `use cache` scope both
 * destroy it, and `null` is the only representation that survives every boundary. Every
 * `Infinity ⇄ null` flip, and every other wire conversion, happens in this file. Nothing else in
 * the codebase may know the rule exists.
 *
 * Types whose `*Dto` is a plain alias (`CheckDto = Check`, …) are JSON-identical by construction
 * and deliberately get no codec: a no-op function pair would be ceremony that hides which
 * conversions are real. `createHttpApi` names the `*Dto` at the parse site instead.
 *
 * Runtime *validation* is not here on purpose. §8.1 holds `zod`/`valibot` back as the one
 * dependency worth adding when the real API lands, at the `lib/api/http/` boundary only — so the
 * one unchecked narrowing lives in `asCause` below, where it can be replaced in a single edit.
 */

import type { Page } from "./contracts/result";
import type { Monitor, Outage } from "./contracts/monitor";
import type { IncidentDetail } from "./contracts/incident";
import type { CauseCode, Ms } from "./contracts/scalars";
import type { IncidentDetailDto, MonitorDto, OutageDto, PageDto } from "./contracts/wire";

/* ── The two primitives every other codec is built from ─────────────────────── */

/** Wire → domain. `null` is an interval with no end yet. */
export const openEnd = (to: number | null): Ms => to ?? Infinity;

/** Domain → wire. `Infinity` — and `NaN`, which arithmetic on it can produce — become `null`. */
export const closeEnd = (to: Ms): number | null => (Number.isFinite(to) ? to : null);

/**
 * The single unchecked narrowing in the data layer. The wire types `cause` as `string` because
 * `CauseCode` is open-ended (`http_${number}`); the domain needs the union. Replace the body,
 * not the call sites, when a validator is added.
 */
export const asCause = (cause: string): CauseCode => cause as CauseCode;

/* ── Outage — the one shape §5.3 names ──────────────────────────────────────── */

export const decodeOutage = (d: OutageDto): Outage => ({
  ...d,
  to: openEnd(d.to),
  cause: asCause(d.cause),
});

export const encodeOutage = (o: Outage): OutageDto => ({ ...o, to: closeEnd(o.to) });

/* ── Everything that transitively contains an Outage ────────────────────────── */

export const decodeMonitor = (d: MonitorDto): Monitor => ({
  ...d,
  outages: d.outages.map(decodeOutage),
});

export const encodeMonitor = (m: Monitor): MonitorDto => ({
  ...m,
  outages: m.outages.map(encodeOutage),
});

export const decodeMonitors = (d: readonly MonitorDto[]): Monitor[] => d.map(decodeMonitor);

export const encodeMonitors = (m: readonly Monitor[]): MonitorDto[] => m.map(encodeMonitor);

export const decodeIncidentDetail = (d: IncidentDetailDto): IncidentDetail => ({
  ...d,
  monitor: decodeMonitor(d.monitor),
});

export const encodeIncidentDetail = (i: IncidentDetail): IncidentDetailDto => ({
  ...i,
  monitor: encodeMonitor(i.monitor),
});

/* ── Pagination: readonly on the domain side, mutable arrays on the wire ────── */

export const decodePage = <D, T>(p: PageDto<D>, item: (d: D) => T): Page<T> => ({
  items: p.items.map(item),
  cursor: p.cursor,
  total: p.total,
});

export const encodePage = <T, D>(p: Page<T>, item: (t: T) => D): PageDto<D> => ({
  items: p.items.map(item),
  cursor: p.cursor,
  total: p.total,
});

/** For a `PageDto<T>` whose items need no conversion. */
export const same = <T>(value: T): T => value;
