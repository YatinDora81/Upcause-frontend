"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { Box, Chip, Icon, Spinner, Tag, Tile } from "@/components/kit";
import { useAnnounce } from "@/lib/hooks/useAnnounce";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { BrandLogo } from "./BrandLogo";
import { ChannelPreview } from "./ChannelPreview";
import { CHANNELS, CHANNELS_COPY, PREVIEW_IN, SENDING_MS, type Channel } from "./channels.data";

/** 30 §2.6 — the pill's three settled states, plus the transient one. */
function StatusPill({
  channel,
  sending,
}: {
  readonly channel: Channel;
  readonly sending: boolean;
}): ReactElement {
  if (sending)
    return (
      <Tag
        status=""
        dot={false}
        text={
          <>
            <Spinner as="span" />
            {CHANNELS_COPY.sending}
          </>
        }
      />
    );

  // `up` → `.tag.ok`, `warning` → `.tag.warn`, anything unknown → an untoned `.tag`.
  if (channel.off === true) return <Tag status="" dot={false} text={CHANNELS_COPY.offStatus} />;
  if (channel.late !== undefined) return <Tag status="warning" text={channel.late} />;
  return <Tag status="up" text={CHANNELS_COPY.delivered} />;
}

/**
 * 22 §1.3–1.4 / 30 §2 — the preview card and the nine channel buttons.
 *
 * Client, and the only client component in this section: the nine buttons need `onClick`, the
 * pill needs a 600 ms timer, and the panel plays a Web Animations entrance. One component
 * rather than two because `aria-pressed` and the panel are the same piece of state, and the
 * two cards it spans are siblings in the bento.
 *
 * The server renders channel 0 with `aria-pressed="true"` and a settled pill (§7.3): the source
 * never called `show()` on load, so nothing may move before the first click.
 */
export function ChannelSwitcher(): ReactElement {
  const [active, setActive] = useState(0);
  const [sending, setSending] = useState(false);
  /** Bumped by every pick, so re-picking the live channel replays its entrance, as the source did. */
  const [play, setPlay] = useState(0);
  const reduce = useReducedMotion();
  const announce = useAnnounce();
  const timer = useRef(0);
  const panel = useRef<HTMLDivElement>(null);
  const played = useRef(0);

  const channel = CHANNELS[active] ?? CHANNELS[0];

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // 30 §2.7 — a Web Animations entrance, not a CSS one, and never on the first paint: the
  // source rendered the Email panel in HTML and only animated once a channel was picked.
  useEffect(() => {
    if (played.current === play) return;
    played.current = play;
    const el = panel.current;
    if (reduce || el === null || typeof el.animate !== "function") return;
    el.animate(
      [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
      PREVIEW_IN,
    );
  }, [play, reduce]);

  const pick = (i: number): void => {
    const next = CHANNELS[i];
    if (next === undefined) return;
    setActive(i);
    setPlay((n) => n + 1);
    window.clearTimeout(timer.current);
    if (reduce || next.off === true) setSending(false);
    else {
      setSending(true);
      timer.current = window.setTimeout(() => setSending(false), SENDING_MS);
    }
    announce(`${next.via}. ${next.h}`);
  };

  return (
    <>
      <Box as="article" className="bc bc-top b7 r2">
        <div className="bc-v flowv">
          <Tile className="src">
            <p className="ui-top">
              <span className="inc-id">
                {CHANNELS_COPY.incident} <span className="mono">{CHANNELS_COPY.incidentId}</span>
              </span>
              <Tag status="down" text={CHANNELS_COPY.down} />
            </p>
            <p className="src-t">{CHANNELS_COPY.headline}</p>
            <p className="ev">
              {CHANNELS_COPY.evidence.map((item) => (
                <Chip key={item} label={item} />
              ))}
            </p>
          </Tile>

          <div className="via">
            <p className="via-pill">
              {/* `#ch-ico` is a CSS selector, not a leftover script handle: it sizes the mark to 17px. */}
              <span id="ch-ico">
                <BrandLogo glyph={channel.icon} brand={channel.brand} />
              </span>
              <span>{channel.via}</span>
              <StatusPill channel={channel} sending={sending} />
            </p>
          </div>

          <div className="pv" id="ch-pv" ref={panel}>
            <ChannelPreview channel={channel} />
          </div>

          <div className="pv-f">
            <p className="pv-h">{channel.h}</p>
            <ul className="pts">
              {channel.pts.map((point) => (
                <li key={point}>
                  <Chip label={point} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bc-t">
          <h3>
            <Icon name="send" />
            {CHANNELS_COPY.previewTitle}
          </h3>
          <p>{CHANNELS_COPY.previewBody}</p>
        </div>
      </Box>

      <Box as="article" className="bc b5">
        <div className="bc-v">
          <div className="chs" role="group" aria-label={CHANNELS_COPY.chooseLabel}>
            {CHANNELS.map((c, i) => (
              <button
                key={c.label}
                className="ch-b"
                type="button"
                aria-pressed={i === active}
                onClick={() => pick(i)}
              >
                <span className="ch-i">
                  <BrandLogo glyph={c.icon} brand={c.brand} />
                </span>
                {c.label}
              </button>
            ))}
          </div>
        </div>
        <div className="bc-t">
          <h3>
            <Icon name="bell" />
            {CHANNELS_COPY.switcherTitle}
          </h3>
          <p>{CHANNELS_COPY.switcherBody}</p>
        </div>
      </Box>
    </>
  );
}
