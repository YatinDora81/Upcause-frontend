"use client";

import { useEffect, useState, type ReactElement } from "react";
import { Skeleton } from "@/components/feedback/Skeleton";
import { Button, Chip } from "@/components/kit";
import { Avatar, Card, KeyValue, Row, Table, type Column } from "@/features/console/kit";
import type { Role, TeamMember } from "@/lib/api/contracts";
import { HOME_URL } from "@/lib/config";
import { cap } from "@/lib/format/text";
import { ask } from "@/lib/store/dialogStore";
import { can, need } from "@/lib/store/permissions";
import { toast } from "@/lib/store/toastStore";
import { useApi, useConsole } from "@/lib/store/useConsole";
import { InviteForm } from "./InviteForm";
import { ROLE_OPTIONS, ROLE_WORDS } from "./settings.copy";

interface TeamData {
  /** `db.me`. Drives the `(you)` marker and the self-row suppression. */
  readonly meId: string;
  readonly role: Role;
  readonly members: readonly TeamMember[];
  readonly assistant: boolean;
}

/** 55 §C.2.7 — the source writes both declarations straight onto the `<b>`. */
const SWITCH_LABEL = { color: "var(--t1)", fontWeight: 500 } as const;

/**
 * 55 §C.2 — Settings → Team. `PageHead` and the tab strip belong to the section layout.
 *
 * §7.3: the first client render reads a `null` snapshot, exactly as the server did, so the
 * skeleton below is the prerendered body and hydration cannot mismatch.
 */
export function TeamTab(): ReactElement {
  const snapshot = useConsole();
  const api = useApi();
  const rev = snapshot?.rev ?? -1;
  const [data, setData] = useState<TeamData | null>(null);

  useEffect(() => {
    if (!api) return;
    let live = true;
    void (async () => {
      const [session, members] = await Promise.all([api.session.me(), api.team.members()]);
      if (!live || !session.ok || !members.ok) return;
      setData({
        meId: session.data.user.id,
        role: session.data.user.role,
        members: members.data,
        assistant: session.data.team.assistant,
      });
    })();
    return () => {
      live = false;
    };
  }, [api, rev]);

  if (!snapshot || data === null) {
    return (
      <>
        <Skeleton height="260px" radius="var(--r4)" />
        <Skeleton height="300px" radius="var(--r4)" />
      </>
    );
  }

  const { meId, role, members, assistant } = data;
  const adm = can(role, "admin");

  const changeRole = (u: TeamMember, to: Role): void => {
    if (!api) return;
    void (async () => {
      const result = await api.team.setRole(u.id, to);
      // The owner guard lives behind the seam; a refusal leaves the select on the stored role.
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast(`${u.name} is now ${to}.`);
    })();
  };

  const removeMember = (u: TeamMember): void => {
    if (!api || !need(role, "admin")) return;
    if (u.role === "owner" && role !== "owner") {
      toast("Only an owner can remove an owner.", "bad");
      return;
    }
    void (async () => {
      const yes = await ask(
        `Remove ${u.name}? They are signed out at once, and the API keys they made stop working.`,
        "Remove member",
      );
      if (!yes) return;
      const result = await api.team.removeMember(u.id);
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast("Removed.", "ok");
    })();
  };

  // 55 §C.2.7 — owner-only, even though the rest of the Team tab is admin-gated.
  const toggleAssistant = (): void => {
    if (!api || !need(role, "owner")) return;
    void (async () => {
      const result = await api.team.setAssistant(!assistant);
      if (!result.ok) {
        toast(result.error.message, "bad");
        return;
      }
      toast(`Assistant switched ${result.data.assistant ? "on." : "off."}`, "ok");
    })();
  };

  const signOutEverywhere = (): void => {
    if (!api) return;
    void (async () => {
      const yes = await ask(
        "Sign out of every browser and device? You go back to the homepage.",
        "Sign out everywhere",
      );
      if (!yes) return;
      await api.team.signOutEverywhere();
      // 52 §4.5 `ACT.signout` — a hard navigation, because the homepage is a second root layout.
      window.location.href = HOME_URL;
    })();
  };

  const columns: readonly Column<TeamMember>[] = [
    {
      header: "Name",
      cell: (u) => (
        <span className="nm">
          <Avatar name={u.name} />
          <span>
            <b>
              {u.name}
              {u.id === meId ? " (you)" : ""}
            </b>
            <small>{u.email}</small>
          </span>
        </span>
      ),
    },
    {
      header: "Role",
      cell: (u) =>
        adm && u.id !== meId ? (
          <select
            className="in sel"
            aria-label={`Role of ${u.name}`}
            value={u.role}
            onChange={(e) => changeRole(u, e.target.value as Role)}
          >
            {ROLE_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        ) : (
          <Chip label={cap(u.role)} />
        ),
    },
    {
      header: "",
      cell: (u) =>
        adm && u.id !== meId ? (
          <Button small kind="btn-d" label="Remove" onClick={() => removeMember(u)} />
        ) : null,
    },
  ];

  return (
    <>
      <Card title="People">
        {/* 55 §C.2.2 — the empty string is unreachable: there is always at least the current user. */}
        <Table columns={columns} rows={members} rowKey={(u) => u.id} empty={{ text: "" }} />
      </Card>

      <div className="cols eq">
        {adm ? (
          <Card title="Invite someone">
            <InviteForm />
          </Card>
        ) : null}
        <Card title="What each role can do">
          <div className="bb">
            <KeyValue rows={ROLE_WORDS} />
          </div>
        </Card>
      </div>

      <Card title="Team switches">
        <div className="bb stack">
          <Row between>
            <span>
              <b style={SWITCH_LABEL}>Plain-English assistant</b>
              <br />
              <span className="lab">
                Monitor names and incident summaries leave us for an outside model.
              </span>
            </span>
            <Button
              small
              label={assistant ? "Switch off" : "Switch on"}
              onClick={toggleAssistant}
            />
          </Row>
          <Row between>
            <span>
              <b style={SWITCH_LABEL}>Sign out everywhere</b>
              <br />
              <span className="lab">
                Every browser and device signed in as you is signed out at once.
              </span>
            </span>
            <Button small kind="btn-d" label="Sign out everywhere" onClick={signOutEverywhere} />
          </Row>
        </div>
      </Card>
    </>
  );
}
