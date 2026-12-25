import type { ReactElement } from "react";
import { EventLog, Row, Segmented, Shot, Table, type Column } from "@/features/console/kit";
import type { Incident, Monitor, RegionId } from "@/lib/api/contracts";
import { REASON, REGIONS, TYPES, WEB, type ReasonStatus } from "@/lib/constants/domain";
import { causeWords } from "@/lib/format/text";
import { EVIDENCE } from "./incidents.copy";

export interface EvidenceProps {
  readonly incident: Incident;
  /** `imon(inc)` — the stand-in record when the monitor is gone. */
  readonly monitor: Monitor;
  /** The regions that did not vote `ok`, in `inc.votes` order. */
  readonly failed: readonly RegionId[];
  /** `ui.evr`, already clamped to `failed` by the caller (53 §8.6's render-time mutation). */
  readonly region: RegionId | null;
  readonly onRegion: (region: RegionId) => void;
}

/**
 * FNV-1a and the seeded PRNG the trace is drawn from. Ported byte-for-byte from
 * `lib/api/mock/engine/rng.ts`, which is import-banned outside the seam while the contract has
 * no method that returns a network path. See deviations.md 2026-12-25 §44.
 */
const hash = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const noise = (n: number): number => {
  let t = (n + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const FIRST_OCTET = [10, 100, 198, 198, 203, 203, 203] as const;

interface Hop {
  readonly n: number;
  readonly address: string;
  readonly time: string;
}

const parse = (target: string): URL | null => {
  try {
    return new URL(target);
  } catch {
    return null;
  }
};

/** 53 §8.6 — `evidenceHTML(inc, m)`, the body of the "What the probes saw" card. */
export function Evidence({
  incident,
  monitor,
  failed,
  region,
  onRegion,
}: EvidenceProps): ReactElement {
  if (region === null || failed.length === 0) {
    return (
      <p className="lab">
        {EVIDENCE.failedOnly}
        {incident.cause === "no_checkin" ? EVIDENCE.silence : EVIDENCE.answeredSlowly}
      </p>
    );
  }

  const error = incident.votes[region] ?? "";
  const code = /^http_/.test(error) ? Number(error.slice(5)) : 0;
  const why = Object.hasOwn(REASON, code) ? REASON[code as ReasonStatus] : "";
  const spec = monitor.spec;
  const web = WEB.includes(monitor.type) && monitor.target !== "";
  const url = web ? parse(monitor.target) : null;

  const request = url
    ? EVIDENCE.request(spec.method ?? "GET", url.pathname + url.search, url.host) +
      (spec.headers ?? []).map((h) => EVIDENCE.sealedHeader(h)).join("") +
      (spec.has_body ? EVIDENCE.hiddenBody : "")
    : EVIDENCE.bareRequest(TYPES[monitor.type][1].toUpperCase(), monitor.target || monitor.name);

  const response = code
    ? EVIDENCE.response(code, why)
    : EVIDENCE.noResponse(error, causeWords(error));

  const base = monitor.base[region] || 180;
  const hops: readonly Hop[] = Array.from({ length: 8 }, (_unused, i) => {
    const lost = !code && i > 5;
    return {
      n: i + 1,
      address: lost
        ? EVIDENCE.noAnswer
        : i === 7
          ? "203.0.113.10"
          : `${String(FIRST_OCTET[i] ?? 0)}.${String(10 + Math.floor(noise(hash(region) + i) * 200))}.${String(Math.floor(noise(hash(region) + i + 9) * 250))}.${String(i + 1)}`,
      time: lost
        ? ""
        : `${String(Math.round(1 + (i * base) / 55 + noise(hash(incident.id + region) + i) * 6))} ms`,
    };
  });

  const columns: readonly Column<Hop>[] = [
    { header: EVIDENCE.colHop, cell: (h) => h.n, numeric: true },
    { header: EVIDENCE.colAddress, cell: (h) => <span className="mono">{h.address}</span> },
    { header: EVIDENCE.colTime, cell: (h) => h.time, numeric: true },
  ];

  return (
    <>
      <Row between>
        <Segmented<RegionId>
          value={region}
          options={failed.map((x) => [x, REGIONS[x]] as const)}
          onChange={onRegion}
        />
        <span className="lab">{EVIDENCE.caption}</span>
      </Row>
      <h3>{EVIDENCE.weSent}</h3>
      <EventLog json={request} />
      <h3>{EVIDENCE.cameBack}</h3>
      <EventLog json={response} />
      <div className="cols eq">
        <div>
          <h3>{EVIDENCE.networkPath}</h3>
          <Table
            small
            columns={columns}
            rows={hops}
            rowKey={(h) => String(h.n)}
            empty={{ text: EVIDENCE.noAnswer }}
          />
        </div>
        {web && incident.severity === "critical" ? (
          <Shot code={code} why={why} region={region} />
        ) : null}
      </div>
    </>
  );
}
