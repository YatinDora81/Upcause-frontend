"use client";

import { useState, type FormEvent, type ReactElement } from "react";
import { Button } from "@/components/kit";
import { CopyRow } from "@/features/console/kit";
import { systemClock } from "@/lib/clock";
import { consoleStore } from "@/lib/store/consoleStore";
import { closeDlg, openDlg } from "@/lib/store/dialogStore";
import { toast } from "@/lib/store/toastStore";
import { useApi } from "@/lib/store/useConsole";
import { ONCALL_COPY } from "./oncall.copy";

/** 54 §10.4 — `ui.code[id] = code`. The six digits come back from `oncall.sendCode`. */
export function holdCode(id: string, code: string): void {
  consoleStore.updateUi((ui) => ({ code: { ...ui.code, [id]: code } }));
}

/** `delete ui.code[id]` — on success, and when the fifth wrong try burns it. */
export function dropCode(id: string): void {
  consoleStore.updateUi((ui) => {
    const next = { ...ui.code };
    delete next[id];
    return { code: next };
  });
}

/**
 * 54 §10.4 — "Add a phone". `FORMS.phone` raises a plain `toast` and re-renders; it does **not**
 * go through `done()`, so there is no audit entry and no `ok` tone.
 */
export function PhoneForm(): ReactElement {
  const api = useApi();
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!api) return;
    void (async () => {
      const result = await api.oncall.addContact({
        kind: "phone",
        address: phone,
        label: "Mobile",
      });
      if (!result.ok) {
        setError(result.error.fields?.["phone"] ?? result.error.message);
        return;
      }
      setError("");
      setPhone("");
      toast(ONCALL_COPY.contacts.added);
    })();
  };

  return (
    <div className="bb">
      <form className="row" data-form="phone" noValidate onSubmit={submit}>
        <input
          className="in q"
          name="phone"
          id="ph-n"
          type="tel"
          placeholder={ONCALL_COPY.contacts.phonePlaceholder}
          aria-label={ONCALL_COPY.contacts.phoneLabel}
          aria-invalid={error === "" ? undefined : true}
          aria-describedby="ph-n-err"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
        <Button type="submit" kind="btn-f" small label={ONCALL_COPY.contacts.addPhone} />
        {/* The source writes this one-off wrap inline; there is no class for it. */}
        <span className="errm" id="ph-n-err" data-err="phone" style={{ flex: "1 1 100%" }}>
          {error}
        </span>
      </form>
      <p className="hint" style={{ marginTop: "8px" }}>
        {ONCALL_COPY.contacts.phoneHint}
      </p>
    </div>
  );
}

/**
 * 53 §3.4's `hash()` lives behind the import-banned seam, and the deep link is a *view* string.
 * FNV-1a, 32 bit, unsigned — eight tokens long and fully specified, so it cannot drift silently.
 * See deviations.md 2026-12-25 §64.
 */
const hash = (str: string): number => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export interface TelegramLinkProps {
  readonly url: string;
}

/** 54 §10.4 — the "Link Telegram" dialog body. `tg-done` is the demo's stand-in for the bot. */
export function TelegramLink({ url }: TelegramLinkProps): ReactElement {
  const api = useApi();

  const done = (): void => {
    if (!api) return;
    void (async () => {
      const result = await api.oncall.addContact({
        kind: "telegram",
        address: "5550142",
        label: "Telegram chat",
      });
      if (!result.ok) {
        toast(result.error.message, "warn");
        return;
      }
      closeDlg();
      toast(ONCALL_COPY.contacts.telegramLinked, "ok");
    })();
  };

  return (
    <>
      <p className="lede2">{ONCALL_COPY.contacts.tgLede}</p>
      <CopyRow value={url} />
      <div className="fa">
        <Button small kind="btn-f" label={ONCALL_COPY.contacts.tgStart} onClick={done} />
      </div>
    </>
  );
}

/** `ACT["tg-link"]` — not role-gated. The bot handle is the literal `UpcauseBot`. */
export function openTelegramLink(me: string): void {
  const url =
    "https://t.me/UpcauseBot?start=" +
    hash(String(systemClock.now())).toString(16) +
    hash(me).toString(16);
  openDlg(ONCALL_COPY.contacts.linkTelegram, <TelegramLink url={url} />);
}
