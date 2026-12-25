import { ImageResponse } from "next/og";
import { SITE_TITLE } from "../metadata";

/** Next emits `og:image` + `twitter:image` from this file alone; no `metadata.openGraph` key. */
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt: string = SITE_TITLE;

/** 00 §4.2, dark. Satori resolves no custom properties, so the four tokens are inlined here. */
const BG = "#0a0a0a";
const T1 = "#f3f3f2";
const T3 = "#9b9b98";
const OL = "#1f1f1f";
const UP = "#3dd68c";

/** The hero's `[data-tick]` seed (13 §4) — the pre-incident state, U+00B7 MIDDLE DOT. */
const TICK = "checkout-api · 3 of 3 regions passing";

/**
 * The social card. The one piece of the marketing surface that is an image rather than a
 * document, so it restates the page's first screen: the mark, the headline and the status line.
 *
 * `next/og` renders through Satori, which supports **flexbox only** — no grid, no cascade, no
 * custom properties — so every box declares `display:flex` and every colour is a literal. The
 * headline is the `<h1>`'s three lines (20 §3) with its `<em>`s dropped: italics need a second
 * font file, and the emphasis carries no information a crawler's preview can use.
 *
 * Deliberately font-less. `next/font/google` self-hosts Geist and Newsreader for the document,
 * but exposes no buffer an `ImageResponse` could be handed, and fetching a webfont at build
 * time would make a static asset depend on the network. Satori's bundled default is used.
 *
 * Static: no `params`, no runtime read, nothing from the clock.
 */
export default function OpengraphImage(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: "72px 80px",
        background: BG,
        color: T1,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <svg width={40} height={60} viewBox="10 4 28 42" style={{ overflow: "visible" }}>
          <path
            d="M15 24v8a9 9 0 0 0 18 0v-8"
            fill="none"
            stroke={T1}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M17 14.5 24 8.5l7 6"
            fill="none"
            stroke={UP}
            strokeWidth={6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span style={{ fontSize: 34, fontWeight: 600, letterSpacing: "-0.025em" }}>Upcause</span>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 68,
          lineHeight: 1.08,
          letterSpacing: "-0.028em",
        }}
      >
        <span>Uptime monitoring that tells you</span>
        <span>why it broke, what it cost,</span>
        <span>and how to fix it.</span>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          paddingTop: 28,
          borderTop: `1px solid ${OL}`,
          fontSize: 26,
          color: T3,
        }}
      >
        <span
          style={{ display: "flex", width: 12, height: 12, borderRadius: 999, background: UP }}
        />
        <span>{TICK}</span>
      </div>
    </div>,
    size,
  );
}
