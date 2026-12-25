"use client";

import type { ReactElement } from "react";
import { Button } from "@/components/kit";
import { Beats, Card, CopyRow, KeyValue, Stack, type KeyValueRow } from "@/features/console/kit";
import type { Beat, Monitor } from "@/lib/api/contracts";
import { TYPES } from "@/lib/constants/domain";
import { TYPE_CARD } from "./monitors.copy";

export interface TypeCardProps {
  readonly monitor: Monitor;
  /** `beats(m, 6)` newest first; the card draws them oldest → newest. Cron only. */
  readonly beats: readonly Beat[];
  readonly timeZone: string;
  readonly onRotate: () => void;
}

/**
 * FNV-1a, 32 bit, unsigned — the same function the engine seeds its synthetic data with.
 * It is duplicated here because the check-in address is a *view* string (53 §3.4) and
 * `lib/api/mock/engine/rng.ts` is import-banned outside the seam. See deviations.md
 * 2026-12-25 §53.
 */
const hash = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const hex8 = (n: number): string => n.toString(16).padStart(8, "0");

/** 53 §3.4 — `checkinUrl(m)`. Deterministic from the monitor id and its check-in revision. */
export const checkinUrl = (m: Monitor): string => {
  const rev = m.spec.checkin_rev ?? 1;
  const tail = [0, 1, 2, 3].map((k) => hex8(hash(m.id + String(rev) + String(k)))).join("");
  return `https://app.example.net/checkin/${hex8(hash(m.id))}-0000-7000-8000-00000000${m.id
    .slice(2)
    .padStart(4, "0")}/${rev}/${tail}`;
};

/** 53 §6.7 — the per-type card. Types with no rows (`tcp`, `icmp`, …) render nothing at all. */
export function TypeCard({
  monitor,
  beats,
  timeZone,
  onRotate,
}: TypeCardProps): ReactElement | null {
  const s = monitor.spec;

  if (monitor.type === "cron") {
    const url = checkinUrl(monitor);
    return (
      <Card title={TYPE_CARD.checkins}>
        <Stack className="bb">
          <Beats beats={[...beats].reverse()} timeZone={timeZone} />
          <div>
            <span className="lab">{TYPE_CARD.checkinHelp}</span>
            <CopyRow value={url} label={TYPE_CARD.copy}>
              <Button small label={TYPE_CARD.rotate} onClick={onRotate} />
            </CopyRow>
          </div>
          <pre className="ev">{TYPE_CARD.curl(url)}</pre>
        </Stack>
      </Card>
    );
  }

  const p = s.perf;
  const b = s.budget;
  const headers = s.headers ?? [];
  const method = <span className="mono">{s.method ?? "GET"}</span>;

  const rows: readonly KeyValueRow[] =
    monitor.type === "ssl"
      ? [
          [TYPE_CARD.sslChain, TYPE_CARD.sslChainValue],
          [TYPE_CARD.sslHostname, TYPE_CARD.sslHostnameValue],
          [TYPE_CARD.sslExpires, TYPE_CARD.days(s.expiry_days ?? 0)],
          [TYPE_CARD.sslWarns, TYPE_CARD.days(s.ssl_warn_days ?? 0)],
        ]
      : monitor.type === "domain"
        ? [
            [TYPE_CARD.domainExpires, TYPE_CARD.days(s.expiry_days ?? 0)],
            [TYPE_CARD.domainWarns, TYPE_CARD.domainWarnsValue],
            [TYPE_CARD.domainAsked, TYPE_CARD.domainAskedValue],
          ]
        : monitor.type === "dns"
          ? [
              [TYPE_CARD.dnsRecord, s.record ?? "A"],
              [TYPE_CARD.dnsExpected, (s.expect ?? []).join(", ") || TYPE_CARD.dnsAnyAnswer],
              [TYPE_CARD.dnsLast, (s.expect ?? []).join(", ") || TYPE_CARD.dnsLastFallback],
            ]
          : monitor.type === "perf"
            ? [
                [
                  TYPE_CARD.perfLcp,
                  <>
                    {TYPE_CARD.ms(p?.lcp_ms ?? 0)}{" "}
                    <span className="lab">{TYPE_CARD.budget(String(b?.lcp_ms ?? 0))}</span>
                  </>,
                ],
                [
                  TYPE_CARD.perfCls,
                  <>
                    {((p?.cls_x1000 ?? 0) / 1000).toFixed(2)}{" "}
                    <span className="lab">
                      {TYPE_CARD.budget(((b?.cls_x1000 ?? 0) / 1000).toFixed(2))}
                    </span>
                  </>,
                ],
                [
                  TYPE_CARD.perfTbt,
                  <>
                    {TYPE_CARD.ms(p?.tbt_ms ?? 0)}{" "}
                    <span className="lab">{TYPE_CARD.budget(String(b?.tbt_ms ?? 0))}</span>
                  </>,
                ],
                [TYPE_CARD.perfWeight, TYPE_CARD.kb(p?.weight_kb ?? 0)],
              ]
            : monitor.type === "keyword"
              ? [
                  // Curly double quotes, as the source writes them.
                  [TYPE_CARD.keywordLooks, `“${s.keyword ?? ""}”`],
                  [
                    TYPE_CARD.keywordPasses,
                    s.keyword_mode === "absent"
                      ? TYPE_CARD.keywordAbsent
                      : TYPE_CARD.keywordPresent,
                  ],
                  [TYPE_CARD.keywordReads, TYPE_CARD.keywordReadsValue],
                ]
              : monitor.type === "http"
                ? [
                    [TYPE_CARD.httpRequest, method],
                    [TYPE_CARD.httpExpects, s.expect_status || TYPE_CARD.httpExpectsFallback],
                    ...(s.asserts ?? []).map((a): KeyValueRow => {
                      const text = `${a.path || a.source} ${a.op} ${a.value || ""}`;
                      const value = <span className="mono">{text}</span>;
                      return [TYPE_CARD.httpAssert, value];
                    }),
                    [
                      TYPE_CARD.httpHeaders,
                      headers.length ? (
                        <>
                          {headers.join(", ")} <span className="lab">{TYPE_CARD.httpSealed}</span>
                        </>
                      ) : (
                        TYPE_CARD.httpNoHeaders
                      ),
                    ],
                  ]
                : [];

  if (rows.length === 0) return null;

  return (
    <Card title={TYPES[monitor.type][0]}>
      <div className="bb">
        <KeyValue rows={rows} />
      </div>
    </Card>
  );
}
