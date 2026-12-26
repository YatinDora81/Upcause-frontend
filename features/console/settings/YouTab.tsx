"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Card, KeyValue } from "@/features/console/kit";
import type { ContactMethod, Session } from "@/lib/api/contracts";
import { cap } from "@/lib/format/text";
import { useApi, useConsole } from "@/lib/store/useConsole";

interface YouData {
  readonly session: Session;
  readonly contacts: readonly ContactMethod[];
}

/**
 * Settings → You (§19). Email is always on. Texts, WhatsApp and calls need a verified phone.
 */
export function YouTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<YouData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [session, contacts] = await Promise.all([api.session.me(), api.oncall.contacts()]);
      if (!live || !session.ok || !contacts.ok) return;
      setData({ session: session.data, contacts: contacts.data });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) return <Skeleton height="280px" radius="var(--r4)" />;

  const user = data.session.user;
  const phone = data.contacts.find((c) => c.kind === "phone" && c.verified);
  const channels = [
    "Email",
    data.contacts.some((c) => c.kind === "push" && c.verified) ? "Push" : null,
    phone ? "Text" : null,
    phone ? "Call" : null,
  ].filter((x): x is string => x !== null);

  return (
    <div className="cols eq">
      <Card title="How you are told">
        <div className="bb stack">
          <p>{channels.join(", ")}</p>
          <p className="micro">
            Email is always on.{" "}
            {phone
              ? "Texts, WhatsApp and calls go to " + phone.address + " and count against the plan."
              : "Texts, WhatsApp and calls need a phone number on your account."}{" "}
            An escalation step uses the channels it names that you have on.
          </p>
        </div>
      </Card>
      <Card title="You">
        <div className="bb">
          <KeyValue
            rows={[
              ["Name", user.name],
              ["Email", user.email],
              ["Role", cap(user.role)],
              ["Phone", phone?.address ?? "None"],
            ]}
          />
        </div>
      </Card>
    </div>
  );
}
