import type { ReactElement } from "react";
import { Icon, Tag } from "@/components/kit";
import { Card, Table, type Column } from "@/features/console/kit";
import { CH_ICON, PAID } from "@/lib/constants/channels";
import { CHANNELS, COPY, READY, STATE, type ChannelCopy } from "./integrations.copy";

export interface NineChannelsProps {
  /** `plan().paid > 0` — the plan allows SMS, WhatsApp and calls at all. */
  readonly paid: boolean;
  /** A **verified** push contact of mine exists. */
  readonly push: boolean;
  /** A **verified** phone of mine exists. */
  readonly phone: boolean;
  readonly slack: boolean;
  readonly discord: boolean;
  /** A `telegram_chat` integration **or** a verified Telegram contact of mine. */
  readonly telegram: boolean;
  readonly webhook: boolean;
}

interface ChannelRow extends ChannelCopy {
  readonly available: boolean;
  readonly state: string;
}

const COLUMNS: readonly Column<ChannelRow>[] = [
  {
    header: COPY.channels.channel,
    cell: (c) => (
      <span className="nm">
        <Icon name={CH_ICON[c.id]} />
        <b>{c.label}</b>
      </span>
    ),
  },
  { header: COPY.channels.reaches, cell: (c) => c.reaches, className: "hide-s" },
  { header: COPY.channels.ack, cell: (c) => c.ack },
  {
    header: COPY.channels.plan,
    cell: (c) => (PAID.includes(c.id) ? COPY.channels.paidPlans : COPY.channels.allPlans),
    className: "hide-s",
  },
  {
    header: COPY.channels.forYou,
    cell: (c) =>
      c.available ? (
        <Tag status={READY.test(c.state) ? "up" : "paused"} text={c.state} />
      ) : (
        <Tag status="paused" text={COPY.channels.needsPro} />
      ),
  },
];

/**
 * 54 §11.1 card 2 — the reference table of every way an alert can leave the system.
 *
 * The rows are static copy; only `available` and `state` depend on the viewer, and the source
 * computes both from the same four facts this component takes as props.
 */
export function NineChannels({
  paid,
  push,
  phone,
  slack,
  discord,
  telegram,
  webhook,
}: NineChannelsProps): ReactElement {
  const phoneState = phone ? STATE.ready : STATE.noPhone;
  const linked: Readonly<Record<string, string>> = {
    email: STATE.ready,
    push: push ? STATE.ready : STATE.noDevice,
    slack: slack ? STATE.connected : STATE.notConnected,
    discord: discord ? STATE.connected : STATE.notConnected,
    telegram: telegram ? STATE.linked : STATE.notLinked,
    webhook: webhook ? STATE.connected : STATE.notConnected,
    sms: phoneState,
    whatsapp: phoneState,
    call: phoneState,
  };

  const rows: readonly ChannelRow[] = CHANNELS.map((c) => ({
    ...c,
    available: PAID.includes(c.id) ? paid : true,
    state: linked[c.id] ?? "",
  }));

  return (
    <Card title={COPY.channels.card}>
      {/* The source passes `""` for the empty state: these nine rows are never absent. */}
      <Table columns={COLUMNS} rows={rows} rowKey={(c) => c.id} empty={{ text: "" }} />
    </Card>
  );
}
