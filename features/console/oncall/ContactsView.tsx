"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Chip, Tag } from "@/components/kit";
import { Card, KeyValue, Note, Table, type Column } from "@/features/console/kit";
import type { ContactKind, ContactMethod, Session } from "@/lib/api/contracts";
import type { IconName } from "@/components/kit";
import { cap } from "@/lib/format/text";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { PhoneForm, dropCode, holdCode, openTelegramLink } from "./ContactForms";
import { VerifyCodeForm } from "./VerifyCodeForm";
import { ONCALL_COPY, demoCodeToast, pushDevices } from "./oncall.copy";

interface ViewData {
  /** `db.contacts.filter(c => c.user === db.me)` — the seam already scopes this to me. */
  readonly mine: readonly ContactMethod[];
  readonly session: Session;
}

/** 54 §10.4 — `"phone"` → phone, `"push"` → bell, everything else → send. */
const kindIcon = (kind: ContactKind): IconName =>
  kind === "phone" ? "phone" : kind === "push" ? "bell" : "send";

/** 54 §10.4 — On-call → My contacts. */
export function ContactsView(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<ViewData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [contacts, session] = await Promise.all([api.oncall.contacts(), api.session.me()]);
      if (!live || !contacts.ok || !session.ok) return;
      setData({ mine: contacts.data, session: session.data });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  const codes = snapshot?.ui.code ?? {};

  const sendCode = (c: ContactMethod): void => {
    if (!api) return;
    void (async () => {
      const result = await api.oncall.sendCode(c.id);
      // The plan gate lives behind the seam: "SMS, WhatsApp and calls need the pro plan."
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      holdCode(c.id, result.data.demoCode);
      toast(demoCodeToast(result.data.demoCode));
    })();
  };

  /** `ACT["del-contact"]` — no confirm, no role check, and the toast carries no tone. */
  const remove = (c: ContactMethod): void => {
    if (!api) return;
    void (async () => {
      const result = await api.oncall.deleteContact(c.id);
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      dropCode(c.id);
      toast(ONCALL_COPY.contacts.removed);
    })();
  };

  if (!snapshot || data === null) {
    return <Skeleton height="320px" radius="var(--r4)" />;
  }

  const telegram = data.mine.find((c) => c.kind === "telegram");
  const pushCount = data.mine.filter((c) => c.kind === "push").length;

  const columns: readonly Column<ContactMethod>[] = [
    {
      header: ONCALL_COPY.contacts.kind,
      cell: (c) => <Chip label={cap(c.kind)} icon={kindIcon(c.kind)} />,
    },
    {
      header: ONCALL_COPY.contacts.where,
      cell: (c) => (
        <>
          <b>{c.label || c.address}</b>
          {c.kind === "phone" ? (
            <>
              {" "}
              <span className="mono lab">{c.address}</span>
            </>
          ) : null}
        </>
      ),
    },
    {
      header: ONCALL_COPY.contacts.state,
      cell: (c) =>
        c.verified ? (
          <Tag status="verified" />
        ) : codes[c.id] === undefined ? (
          <Button small label={ONCALL_COPY.contacts.sendCode} onClick={() => sendCode(c)} />
        ) : (
          <VerifyCodeForm contactId={c.id} />
        ),
    },
    {
      header: ONCALL_COPY.contacts.actions,
      cell: (c) => (
        <Button small kind="btn-d" label={ONCALL_COPY.contacts.remove} onClick={() => remove(c)} />
      ),
    },
  ];

  return (
    <div className="cols">
      <div className="stack">
        <Card title={ONCALL_COPY.contacts.howToReachMe}>
          <Table
            columns={columns}
            rows={data.mine}
            rowKey={(c) => c.id}
            empty={{
              title: ONCALL_COPY.contacts.empty.title,
              description: ONCALL_COPY.contacts.empty.description,
            }}
          />
        </Card>
        <Card title={ONCALL_COPY.contacts.addAPhone}>
          <PhoneForm />
        </Card>
      </div>
      <div className="stack">
        <Card title={ONCALL_COPY.contacts.alwaysOn}>
          <div className="bb">
            <KeyValue
              rows={[
                [ONCALL_COPY.contacts.email, data.session.user.email],
                [ONCALL_COPY.contacts.push, pushDevices(pushCount)],
                [
                  ONCALL_COPY.contacts.telegram,
                  telegram ? (
                    ONCALL_COPY.contacts.linked
                  ) : (
                    <Button
                      small
                      label={ONCALL_COPY.contacts.linkTelegram}
                      onClick={() => openTelegramLink(data.session.user.id)}
                    />
                  ),
                ],
              ]}
            />
            <Note style={{ marginTop: "12px" }}>{ONCALL_COPY.contacts.pushNote}</Note>
          </div>
        </Card>
      </div>
    </div>
  );
}
