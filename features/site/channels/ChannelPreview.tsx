import type { ReactElement, ReactNode } from "react";
import { Chip, Icon, Tile } from "@/components/kit";
import { FakeButton } from "@/features/site/kit";
import { BrandLogo } from "./BrandLogo";
import { CHANNELS_COPY, CLS, type Channel, type PreviewRow } from "./channels.data";

/**
 * 30 §2.3 — the six `VIEW` layouts, as components rather than HTML strings.
 *
 * The source built these with `innerHTML`, which its own comment justified by noting every
 * piece of text is a literal from `CH`. Nothing is interactive: the two action "buttons" are
 * `<span class="fake">`, and the whole subtree is replaced when a channel is picked.
 */

/** The Upcause mark, drawn inline — it is not one of the 28 sprite symbols. */
function UpcauseMark(): ReactElement {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path className="u" d="M15 24v8a9 9 0 0 0 18 0v-8" />
      <path className="hat" d="M17 14.5 24 8.5l7 6" />
    </svg>
  );
}

function Ava(): ReactElement {
  return (
    <span className="ava">
      <UpcauseMark />
    </span>
  );
}

function Rows({ rows }: { readonly rows?: readonly PreviewRow[] }): ReactElement | null {
  if (rows === undefined || rows.length === 0) return null;
  return (
    <dl className="rows">
      {rows.map((row) => (
        <div key={row.dt}>
          <dt>{row.dt}</dt>
          <dd>{row.dd}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The first action is filled, every later one outlined (30 §2.3). */
function Acts({ acts }: { readonly acts?: readonly string[] }): ReactElement | null {
  if (acts === undefined || acts.length === 0) return null;
  return (
    <p className="acts">
      {acts.map((act, i) => (
        <FakeButton key={act} label={act} kind={i === 0 ? "btn-f" : "btn-t"} small />
      ))}
    </p>
  );
}

/** `card()` — the app chrome shared by mail, thread, bubble and code. */
function Card({
  channel,
  children,
}: {
  readonly channel: Channel;
  readonly children: ReactNode;
}): ReactElement {
  return (
    <Tile className="pvc">
      <p className={CLS.previewBar}>
        <span className="pv-ico">
          <BrandLogo glyph={channel.icon} brand={channel.brand} />
        </span>
        <b>{channel.where}</b>
        <span className="lab">{channel.when}</span>
      </p>
      {children}
    </Tile>
  );
}

function MailPreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <Card channel={c}>
      <div className="pv-b">
        <p className="thr-h">
          <Ava />
          <b>{CHANNELS_COPY.sender}</b>
          <span className="lab">{CHANNELS_COPY.mailTo}</span>
        </p>
        <p className="msg-t">{c.t}</p>
        <Rows rows={c.rows} />
        <Acts acts={c.acts} />
      </div>
    </Card>
  );
}

function ThreadPreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <Card channel={c}>
      <div className="pv-b thr">
        <Ava />
        <div>
          <p className="thr-h">
            <b>{CHANNELS_COPY.sender}</b>
            <Chip label={CHANNELS_COPY.threadApp} />
          </p>
          <p className="thr-t">{c.t}</p>
          <Rows rows={c.rows} />
          <Acts acts={c.acts} />
        </div>
      </div>
    </Card>
  );
}

function BubblePreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <Card channel={c}>
      <div className="pv-b">
        <div className="bub bot">
          <p className="thr-t">{c.t}</p>
          <Rows rows={c.rows} />
          <time>{c.when}</time>
        </div>
        <Acts acts={c.acts} />
      </div>
    </Card>
  );
}

/** `notif` and `call` draw the phone slice directly — no `.pvc`, so no channel icon either. */
function NotifPreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <div className="pv-dev">
      <p className="lab">{c.where}</p>
      <div className="nt">
        <span className={CLS.notifIcon}>
          <UpcauseMark />
        </span>
        <div>
          <p className="nt-h">
            {c.t}
            <span>{c.when}</span>
          </p>
          <p className="nt-b">
            {(c.lines ?? []).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </p>
        </div>
      </div>
      <div className="pacts">
        {(c.acts ?? []).map((act) => (
          <span key={act}>{act}</span>
        ))}
      </div>
    </div>
  );
}

function CallPreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <div className="pv-dev call">
      <span className="ring">
        <Icon name="phone" />
      </span>
      <b>{CHANNELS_COPY.sender}</b>
      <span className="lab">{`${c.where}, ${c.when}`}</span>
      <p className="call-t">{c.t}</p>
      <span className="key">{CHANNELS_COPY.callKey}</span>
      <span className="lab">{CHANNELS_COPY.callHint}</span>
    </div>
  );
}

function CodePreview({ channel: c }: { readonly channel: Channel }): ReactElement {
  return (
    <Card channel={c}>
      <pre>{c.t}</pre>
    </Card>
  );
}

export interface ChannelPreviewProps {
  readonly channel: Channel;
}

/** The whole of `#ch-pv`: one alert, drawn the way the chosen channel carries it. */
export function ChannelPreview({ channel }: ChannelPreviewProps): ReactElement {
  switch (channel.k) {
    case "mail":
      return <MailPreview channel={channel} />;
    case "thread":
      return <ThreadPreview channel={channel} />;
    case "bubble":
      return <BubblePreview channel={channel} />;
    case "notif":
      return <NotifPreview channel={channel} />;
    case "call":
      return <CallPreview channel={channel} />;
    case "code":
      return <CodePreview channel={channel} />;
  }
}
