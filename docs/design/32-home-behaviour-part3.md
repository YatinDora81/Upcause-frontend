# 32 — Home behaviour, part 3

Source: `temp/index.html`, lines **2993–3241** (script parts 10 and 11, the WebGL end-band
script, and `<script id="upcause-nav-js">`), plus the supporting declarations this range
references: `ICONS`/`LOGOS`/`swapLogo` (lines 2537–2566), the backdrop CSS section 18
(lines 840–899), the `.hz` markup (line 2503), the end-band markup/CSS (lines 1018–1027,
2481), and the nav markup + CSS section 20 (lines 1163–1215, 1299–1318).

Everything in this document is **browser-only**. All three scripts run inside an IIFE with
`"use strict"`, read live layout (`clientWidth`, `getBoundingClientRect`, `offsetWidth`),
register `ResizeObserver` / `IntersectionObserver` / `MutationObserver` / `requestAnimationFrame`
/ `matchMedia` / `document.fonts`, and write to `documentElement.style`. None of it can run on
the server; every port below must be a `'use client'` component or hook.

---

## 0. Shared helpers already in scope (defined at the top of the same IIFE)

Script parts 10 and 11 live in the **same** IIFE as parts 1–9, so these are in scope:

```js
const $   = (sel, el = document) => el.querySelector(sel);
const all = (sel, el = document) => [...el.querySelectorAll(sel)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const part = (fn) => { try { fn(); } catch (err) { if (window.console) console.error(err); } };
// one broken part cannot stop the others
```

`part()` is the error boundary: **every** numbered script part is wrapped in it so a throw in
one feature cannot abort the rest of the page bootstrap. The React port should keep that
property (error boundaries / try-catch inside effects).

---

## 1. Part 10 — Real brand icons

### 1.1 The code, verbatim

Call site (lines 2993–2994):

```js
/* ===== 10. Real brand icons: every glyph marked data-logo is swapped once its file has loaded ===== */
part(() => { all("svg[data-logo]").forEach(swapLogo); });
```

Declarations (lines 2537–2566):

```js
/* Real brand icons. Each line is the address of a logo file. They load from a public icon
   service so you see real icons straight away. A file that fails to load leaves the plain
   glyph. For launch, download each official file, save it next to this page (for example
   "logos/slack.svg") and put that path here. Empty a line ("") to keep the plain glyph. */
const ICONS = "https://api.iconify.design/logos/";
const LOGOS = {
  slack:    ICONS + "slack-icon.svg",
  discord:  ICONS + "discord-icon.svg",
  whatsapp: ICONS + "whatsapp-icon.svg",
  telegram: ICONS + "telegram.svg",
  gmail:    ICONS + "google-gmail.svg"
};

/* Swap one glyph for its real logo, but only once the file has really loaded */
const swapLogo = (glyph) => {
  const src = LOGOS[glyph.getAttribute("data-logo")];
  if (!src) return;
  const img = new Image();
  img.className = "ic logo";
  img.alt = "";
  img.onload = () => { if (glyph.parentNode) glyph.replaceWith(img); };
  img.src = src;
};
```

### 1.2 Resolved URLs (base + key → full URL)

Base URL: `https://api.iconify.design/logos/`

| `data-logo` key | File name | Full URL |
| --- | --- | --- |
| `slack` | `slack-icon.svg` | `https://api.iconify.design/logos/slack-icon.svg` |
| `discord` | `discord-icon.svg` | `https://api.iconify.design/logos/discord-icon.svg` |
| `whatsapp` | `whatsapp-icon.svg` | `https://api.iconify.design/logos/whatsapp-icon.svg` |
| `telegram` | `telegram.svg` | `https://api.iconify.design/logos/telegram.svg` |
| `gmail` | `google-gmail.svg` | `https://api.iconify.design/logos/google-gmail.svg` |

Exactly **five** brands. No other key exists. Any `data-logo` value not in this map (or
mapped to `""`) silently keeps the plain sprite glyph (`if (!src) return;`).

### 1.3 Fallback behaviour — precise semantics

1. The markup always ships the **plain glyph first**: an inline
   `<svg class="ic" aria-hidden="true" data-logo="slack"><use href="#i-hash"/></svg>`.
   Nothing is hidden or reserved; the glyph *is* the fallback.
2. `swapLogo` creates a detached `new Image()`, sets `className = "ic logo"` and `alt = ""`,
   attaches `onload`, then sets `src`. **There is no `onerror` handler.** A 404, a blocked
   request, an offline visitor, or a CSP that forbids `api.iconify.design` therefore leaves the
   original glyph in place forever. That is the designed behaviour.
3. The replacement only happens inside `onload`, and only if `glyph.parentNode` is still
   truthy — i.e. the glyph has not already been removed from the DOM. `glyph.replaceWith(img)`
   swaps the `<svg>` node for the `<img>` node in place.
4. Accessibility: the `<svg>` carried `aria-hidden="true"`; the `<img>` carries `alt=""`
   instead. Both are removed from the accessibility tree, so the swap is a11y-neutral. The
   replacement `<img>` does **not** get `aria-hidden`.
5. Sizing is pure CSS (lines 132–137, 449):

   ```css
   .ic           { flex:none; width:18px; height:18px; fill:none; stroke:currentColor;
                   stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round }
   .ic.solid     { fill:currentColor }
   .ic.logo      { width:22px; height:22px; object-fit:contain }
   .chip .ic     { width:13px; height:13px }
   .chip .ic.logo{ width:14px; height:14px }
   .ch-i .ic.logo{ width:24px; height:24px }
   ```

   Note the plain glyph is 18px but the loaded logo is 22px (13→14 in `.chip`,
   24 in `.ch-i`). **The swap causes a small layout shift by design.**

### 1.4 Where `data-logo` appears in the DOM (all call sites)

The initial pass (`all("svg[data-logo]")`) is a **one-shot query at boot**. Current occurrences:

- line 1975 — `#ch-ico` inside `.via .via-pill`: `data-logo="gmail"` over `#i-mail`
- line 1978 — `.pv-bar .pv-ico`: `data-logo="gmail"` over `#i-mail`
- lines 2002–2007 — the `.ch-b` channel buttons:
  `gmail`/`#i-mail` (Email), `slack`/`#i-hash` (Slack), `discord`/`#i-headset` (Discord),
  (one unmarked button between them), `whatsapp`/`#i-bubble` (WhatsApp),
  `telegram`/`#i-send` (Telegram)
- line 2019 — `.nd-ch` chips: `slack`, `discord`, `gmail`, (`#i-bell` Push, unmarked), `whatsapp`
- lines 2044, 2058 — the escalation `.nd-ch` chips: same set (2058 is Phone call + Slack)
- line 2385 — the platform chips: `slack`, `discord`, (`#i-hook` Webhooks, unmarked),
  `telegram`, `whatsapp`

**Dynamically created glyphs** are handled separately by part 2 (the channel preview),
line 2732–2737:

```js
/* A copy of the icon on a channel button: the real logo if it has loaded, the plain glyph if not */
const iconOf = (n) => {
  const i = $(".ch-i", tabs[n]).firstElementChild.cloneNode(true);
  if (i.hasAttribute("data-logo")) swapLogo(i);
  return i;
};
```

Subtlety: `iconOf` calls `swapLogo` on a clone that is **not yet in the document**. The
`glyph.parentNode` guard inside `onload` works because `onload` always fires asynchronously
(even for a cached image), after the caller has inserted the clone. If a future port inserts
the node later than a microtask, the swap silently does not happen.

### 1.5 Licensing caveat (file top comment, lines 22–24, verbatim)

> `Before you ship: set SIGNUP_URL in the script, check the "Upcause" name, cut any of the`
> `55 features that are not live. Brand icons load from a public icon service: for launch,`
> `download each official file, point LOGOS at your own copies, and read each brand's rules.`

Restated in the inline comment above `ICONS` (lines 2537–2540):

> `Real brand icons. Each line is the address of a logo file. They load from a public icon`
> `service so you see real icons straight away. A file that fails to load leaves the plain`
> `glyph. For launch, download each official file, save it next to this page (for example`
> `"logos/slack.svg") and put that path here. Empty a line ("") to keep the plain glyph.`

### 1.6 Production recommendation (self-hosted)

Do **not** ship the `api.iconify.design` URLs. They are a third-party runtime dependency on
the critical path of the alert-channels section, they leak visitor requests to a third party,
and the top comment explicitly forbids them at launch.

Required action:

1. Download the five official brand files and commit them to `public/logos/`:
   - `public/logos/slack.svg` — Slack (Salesforce) brand guidelines
   - `public/logos/discord.svg` — Discord brand guidelines
   - `public/logos/whatsapp.svg` — WhatsApp / Meta brand guidelines
   - `public/logos/telegram.svg` — Telegram brand assets
   - `public/logos/gmail.svg` — Google / Gmail brand permissions
2. Replace the map with local paths:

   ```ts
   export const LOGOS: Record<string, string> = {
     slack:    "/logos/slack.svg",
     discord:  "/logos/discord.svg",
     whatsapp: "/logos/whatsapp.svg",
     telegram: "/logos/telegram.svg",
     gmail:    "/logos/gmail.svg",
   };
   ```

3. Keep the `""` escape hatch: an empty string must keep the plain glyph, because a brand may
   refuse permission. Type the map as `Record<BrandKey, string>` where `""` is legal.
4. Read each brand's trademark rules before shipping (colour variants, minimum clear space,
   "no implication of endorsement"). **UNCLEAR:** the file does not say whether Upcause has
   obtained permission for any of the five; treat this as an open legal task.
5. Self-hosted SVGs can be served through `next/image` with `unoptimized` (SVG optimisation is
   off by default in Next) or as a plain `<img src="/logos/slack.svg" alt="" />`. Plain `<img>`
   is recommended — the files are tiny, the sizes are fixed in CSS, and it preserves the exact
   `onload`-gated swap semantics.

---

## 2. Part 11 — The backdrop: two halftone horizons

### 2.1 Rendering technology (answering the question directly)

- The halftone horizons are **inline SVG**, not `<canvas>` and not DOM dots. The script
  appends five `<path>` elements to an **empty `<svg>` already in the markup**, and writes one
  very long `d` attribute per path. Each "dot" is two arc commands inside a shared path, so
  the whole field is only 3–5 nodes.
- The **"dot canvas" in the product wells is not a canvas either** — it is a pure-CSS
  `radial-gradient` tile with a radial mask (`.bc-v::before`, see §2.8). No JS touches it.
- The moving band at the foot of the last card **is** a real `<canvas class="mesh">` with
  WebGL (separate script, see §4).

### 2.2 The header comment, verbatim (lines 2996–3001)

> `/* ===== 11. The backdrop: two halftone horizons (styles in section 18) =====`
> `   Each .hz box gets a field of dots on a square grid, one SVG path per tone: the line itself,`
> `   the ink under it, and the outage, which stands where data-spike says (a share of the width).`
> `   data-mark puts a dashed mark with a ring on top there instead. A dot's area follows its tone,`
> `   the way a newspaper halftone does. The colours live in the CSS, so a theme switch needs no`
> `   redraw: it draws once, then again only when the box changes size. */`

Also relevant, section 18's own header (lines 847–851):

> `4. Halftone horizons, drawn by part 11 of the script: under the hero, the response-time line`
> `   as dots, with the 3:01 outage standing up out of it; at the foot of the last card, a calm`
> `   one with a mark where your next 3:01 a.m. will be. Without the script a plain dot band`
> `   stands in.`
> `5. The product wells get a faint dot canvas that fades toward the card edges.`

And the file top comment (lines 13–17):

> `New in 24, both themes: the backdrop (section 18 of the styles, part 11 of the script). Film`
> `grain on the page, a soft light from above, rails and numbered section rules, and two halftone`
> `horizons drawn in dots: the response-time line under the hero with the 3:01 outage standing`
> `up out of it in red, and a calm one at the foot of the last card. Product wells get a faint`
> `dot canvas. Nothing in it moves.`

### 2.3 Which `.hz` boxes actually exist in this build

**Only one.** Line 2503, the last child of `section.end#tonight`:

```html
<!-- Tonight, still calm: the same halftone line, with a mark where the next 3:01 a.m. will be (script part 11) -->
<div class="hz" data-mark=".78" aria-hidden="true"><svg></svg><span class="hz-note"><span>next</span><b>03:01</b></span></div>
```

- `data-mark=".78"` → the dashed mark + ring sit at 78% of the box width.
- Note copy, verbatim: `next` then `<b>03:01</b>` (rendered as `next   03:01`, the bold part
  in `--t2`).
- `aria-hidden="true"` on the whole `.hz`.
- The `<svg>` is **empty in the markup**; the script fills it.

**UNCLEAR / important:** the comments describe a *second* horizon — "the response-time line
under the hero with the 3:01 outage standing up out of it in red", driven by `data-spike` —
but **no element with `data-spike` exists anywhere in this file**. `grep` finds `data-spike`
only inside the part-11 comment. The hero in this build is `data-hero="pixel"`, whose hero
uses `--band:0px` (line 866) so a `.hz` there would have zero height anyway. Treat the
spike branch as **dead-but-specified code**: port it faithfully (the contract is
`data-spike="<fraction of width>"`, red via `.hz-hot`), but expect only the calm horizon to
render today.

### 2.4 The full algorithm, verbatim (lines 3002–3074)

```js
part(() => {
  const boxes = all(".hz");
  if (!boxes.length) return;
  const NS = "http://www.w3.org/2000/svg";
  const r1 = (n) => Math.round(n * 10) / 10;
  const circle = (x, y, r) =>
    "M" + r1(x - r) + " " + r1(y) +
    "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(2 * r) + " 0" +
    "a" + r1(r) + " " + r1(r) + " 0 1 0 " + r1(-2 * r) + " 0";
  const ease = (a, b, v) => {
    const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return k * k * (3 - 2 * k);                      // smoothstep
  };
  const paths = new Map();

  boxes.forEach((box) => {
    const svg = $("svg", box), p = {};
    ["ink", "line", "hot", "mark", "ring"].forEach((k) => {
      p[k] = svg.appendChild(document.createElementNS(NS, "path"));
      p[k].setAttribute("class", "hz-" + k);
    });
    paths.set(box, p);
  });

  const draw = (box) => {
    const w = box.clientWidth, h = box.clientHeight,
          p = paths.get(box), note = $(".hz-note", box);
    if (w < 60 || h < 40) return;
    const spikeAt = Number(box.dataset.spike) || 0,
          markAt  = Number(box.dataset.mark)  || 0;
    const gap  = Math.min(12, Math.max(8, w / 120)),
          rMax = gap * 0.38;
    const base = h * 0.46,
          amp  = h * (spikeAt ? 0.08 : 0.05);

    /* The quiet line: three slow waves, so it reads both as a live chart and as a horizon */
    const calm = (x) => {
      const u = x / w;
      return base + amp * (0.5  * Math.sin(u *  7.9 + 0.8)
                         + 0.32 * Math.sin(u * 19.3 + 2.4)
                         + 0.18 * Math.sin(u * 47.1 + 4.1));
    };

    /* The outage: a narrow column up to 16% of the box, kept inside the content on wide screens */
    const xs   = Math.min(w * spikeAt, w / 2 + 470),
          half = Math.max(gap * 1.5, w * 0.012),
          peak = h * 0.16;
    const spike = (x) => (spikeAt ? 1 - ease(half, half + gap, Math.abs(x - xs)) : 0);
    const fade  = Math.max(gap * 4, w * 0.1);
    const out = { ink: "", line: "", hot: "" };

    for (let x = gap / 2; x < w; x += gap) {
      const t0 = calm(x), s = spike(x), t = t0 - s * (t0 - peak);
      const edge = ease(0, fade, x) * ease(0, fade, w - x);
      for (let y = gap / 2; y < h; y += gap) {
        const onLine = Math.max(0, 1 - Math.abs(y - t) / gap);                      // shared by the two rows either side of the line
        const under  = y > t0 ? 0.62 * Math.pow(1 - (y - t0) / (h - t0), 1.6) : 0;  // the ink below it, fading out
        const inBar  = s > 0.5 && y > t && y < t0 ? 0.5 : 0;                        // the body of the outage
        const r = rMax * Math.sqrt(Math.max(onLine, under, inBar) * edge);
        if (r < 0.45) continue;
        out[s > 0 && y < t0 - gap / 2 ? "hot" : onLine >= under ? "line" : "ink"] += circle(x, y, r);
      }
    }
    ["ink", "line", "hot"].forEach((k) => p[k].setAttribute("d", out[k] || "M0 0"));

    let nx = xs + half + gap, ny = peak, back = xs - half - gap;
    if (markAt) {
      const xm = w * markAt, top = h * 0.12;
      p.mark.setAttribute("d", "M" + r1(xm) + " " + r1(calm(xm) - gap * 0.8) + "V" + r1(top + 5));
      p.ring.setAttribute("d", circle(xm, top, 4));
      nx = xm + 14; ny = top; back = xm - 14;
    }
    if (note && (spikeAt || markAt)) {
      box.classList.add("on");
      const nw = note.offsetWidth;
      note.style.left = r1(nx + nw > w - 12 ? back - nw : nx) + "px";   // near the edge it moves to the other side
      note.style.top  = r1(ny) + "px";
    }
  };

  const queue = new Set();
  let frame = 0;
  const soon = (box) => {
    queue.add(box);
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0; queue.forEach((b) => draw(b)); queue.clear();
    });
  };
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver((entries) => entries.forEach((e) => soon(e.target)));
    boxes.forEach((b) => ro.observe(b));
  } else {
    boxes.forEach((b) => draw(b));
    window.addEventListener("resize", () => boxes.forEach((b) => soon(b)));
  }
});
```

### 2.5 Constants table

| Name | Value / formula | Meaning |
| --- | --- | --- |
| bail-out | `w < 60 \|\| h < 40` | box too small to draw |
| `gap` | `min(12, max(8, w / 120))` | grid pitch in px, clamped 8–12 |
| `rMax` | `gap * 0.38` | biggest dot radius |
| `base` | `h * 0.46` | vertical position of the quiet line |
| `amp` | `h * 0.08` with a spike, `h * 0.05` without | wave amplitude |
| wave 1 | `0.50 * sin(u * 7.9  + 0.8)` | `u = x / w` |
| wave 2 | `0.32 * sin(u * 19.3 + 2.4)` | |
| wave 3 | `0.18 * sin(u * 47.1 + 4.1)` | |
| `xs` | `min(w * spikeAt, w / 2 + 470)` | spike x, pinned inside the 1160px content column on very wide screens |
| `half` | `max(gap * 1.5, w * 0.012)` | half-width of the spike plateau |
| `peak` | `h * 0.16` | top of the outage column |
| `spike(x)` | `1 - smoothstep(half, half + gap, abs(x - xs))` | 1 inside the plateau, 0 outside |
| `fade` | `max(gap * 4, w * 0.1)` | left/right fade-in distance |
| `edge` | `smoothstep(0, fade, x) * smoothstep(0, fade, w - x)` | horizontal falloff |
| `onLine` | `max(0, 1 - abs(y - t) / gap)` | tone of the line itself |
| `under` | `y > t0 ? 0.62 * (1 - (y - t0)/(h - t0)) ** 1.6 : 0` | ink below the line |
| `inBar` | `s > 0.5 && y > t && y < t0 ? 0.5 : 0` | the outage body |
| `r` | `rMax * sqrt(max(onLine, under, inBar) * edge)` | **area** ∝ tone (true halftone) |
| cull | `r < 0.45 → skip` | dots smaller than this are dropped |
| mark top | `h * 0.12` | ring centre y |
| mark stem | `M xm (calm(xm) - gap*0.8) V (top + 5)` | vertical dashed stem |
| ring radius | `4` | drawn with the same `circle()` builder |
| note offsets | `nx = xm + 14` / `back = xm - 14` (mark) or `xs + half + gap` / `xs - half - gap` (spike) | |
| note flip | `nx + noteWidth > w - 12` → use `back - noteWidth` | |

Grid: x from `gap/2` stepping by `gap` while `< w`; y from `gap/2` stepping by `gap` while `< h`.
All path coordinates are rounded to 1 decimal (`r1`).

Tone→path bucket (the one-line ternary, spelled out):

```
if (s > 0 && y < t0 - gap/2)      → "hot"    // anywhere the spike influences, above the quiet line
else if (onLine >= under)         → "line"
else                              → "ink"
```

Empty buckets get `d="M0 0"` so the path is always valid.

### 2.6 The red 3:01 outage spike

- Position comes from `data-spike` as a **fraction of the box width** (e.g. `data-spike=".62"`).
- Red comes entirely from CSS: `.hz-hot{fill:rgba(var(--downc),.66)}` — the same `--downc`
  token used by `.tag.bad`. **No colour is written by JS**, so a theme flip needs no redraw.
- The column rises from the quiet line `t0` to `peak = h*0.16` (16% from the top), is
  `2*half` wide at the plateau (`half = max(gap*1.5, w*0.012)`), with a one-`gap` smoothstep
  shoulder on each side.
- `xs = min(w * spikeAt, w/2 + 470)` keeps the spike inside the 1160px content column on
  ultra-wide screens.
- With a spike present, `amp` rises from `h*0.05` to `h*0.08`.
- The note anchors to the right of the spike (`xs + half + gap`, y = `peak`) and flips to the
  left when it would overflow.

### 2.7 The calm horizon at the foot of the last card

- `spikeAt = 0` → `amp = h * 0.05`, `spike()` returns 0 everywhere, the `hot` path stays
  `"M0 0"`.
- `markAt = 0.78` → stem from `calm(0.78w) - gap*0.8` up to `h*0.12 + 5`, plus a ring
  (r = 4) centred at `(0.78w, h*0.12)`.
- `.hz.on` is added, revealing the note (`next 03:01`) positioned at
  `left: xm + 14` (or flipped), `top: h * 0.12`.
- Box geometry (CSS section 18, line 882 and 869/1027):

  ```css
  .hz { position:absolute; left:0; right:0; bottom:0; z-index:-1; height:var(--band); pointer-events:none }
  .hz svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible }
  .end { --band: clamp(96px, 11vw, 150px); padding-bottom: calc(var(--band) + 12px) }
  .end .hz { z-index:0 }   /* line 1027 — lifts it above the -1 default inside .end */
  .hero { --band: 0px }    /* line 866 — a hero .hz would be zero-height */
  ```

### 2.8 All backdrop CSS the script depends on (section 18, lines 881–898)

```css
/* 4. Halftone horizons (part 11 of the script writes the dots) */
.hz      { position:absolute; left:0; right:0; bottom:0; z-index:-1; height:var(--band); pointer-events:none }
.hz svg  { position:absolute; inset:0; width:100%; height:100%; overflow:visible }
.hz-ink  { fill: rgba(var(--ink), .15) }
.hz-line { fill: rgba(var(--ink), .38) }
.hz-hot  { fill: rgba(var(--downc), .66) }
.hz-mark { fill:none; stroke: rgba(var(--ink), .38); stroke-width:1; stroke-dasharray:2 4 }
.hz-ring { fill: var(--card); stroke: var(--t3); stroke-width:1.5 }
.hz-note { position:absolute; left:0; top:0; display:none; align-items:baseline; gap:8px;
           font:11.5px/1 var(--mono); color:var(--t4); white-space:nowrap;
           transform:translateY(-50%) }
.hz-note b { font-weight:500; color: var(--t2) }
.hz.on .hz-note { display:inline-flex }

/* No-JS stand-in: a plain dot band */
html:not(.js) .hz {
  background: radial-gradient(circle, rgba(var(--ink), .16) 1.5px, transparent 2px) 0 0/11px 11px;
  -webkit-mask-image: linear-gradient(transparent 30%, #000 55%, transparent);
          mask-image: linear-gradient(transparent 30%, #000 55%, transparent);
}

/* 5. A dot canvas in the product wells, strongest behind the screen. Not behind the map. */
.bc-v          { position:relative; isolation:isolate }
.bc-v::before  { content:""; position:absolute; inset:0; z-index:-1;
                 background: radial-gradient(circle, rgba(var(--ink), .1) 1px, transparent 1.5px) 50% 50%/16px 16px;
                 -webkit-mask-image: radial-gradient(closest-side, #000 25%, transparent);
                         mask-image: radial-gradient(closest-side, #000 25%, transparent);
                 pointer-events:none }
#map .bc-v::before { display:none }

@media (max-width:560px) { .hz.on .hz-note { display:none } }
@media (forced-colors:active) {
  .sky, .hz, .cmp::before, .bc-v::before, main::before, .sec::after { display:none }
}
```

**Ancestor-state dependencies to preserve:**

- `html:not(.js)` — the no-JS dot band. `.js` is added by the head script (line 46,
  `root.classList.add("js")`).
- `html[data-theme="light"]` — changes `--ink`, `--downc`, `--card`, `--t3`, `--t4`, `--t2`.
  The horizons must **not** be redrawn on theme change; colours are CSS-only.
- `.hz.on` — written by the script, gates the note's visibility.
- `#map .bc-v::before` — the well dot pattern is suppressed inside the map section.
- `@media (forced-colors:active)` hides the whole backdrop.

### 2.9 Scheduling / redraw contract

- One shared `Set` + one `requestAnimationFrame` coalesces every pending box into a single
  frame; `frame` is reset to 0 inside the callback.
- `ResizeObserver` is the primary trigger. Its **initial callback on `observe()` is what
  performs the first draw** — there is no explicit initial `draw()` in the RO branch.
- Legacy branch (no `ResizeObserver`): immediate `draw()` per box, then a non-passive
  `window.addEventListener("resize", ...)` that routes through `soon`.
- No scroll, no timer, no animation. "Nothing in it moves."
- `note.offsetWidth` is read inside `draw`, after the paths are written — a forced layout read.

---

## 3. `<script id="upcause-nav-js">` — the nav and the first screen

### 3.1 Header comment, verbatim (lines 3196–3200)

> `/* The nav and the first screen (styles: section 20).`
> `   1. Fades the glass in behind the nav once the page has moved, and brightens the link of the`
> `      section on screen.`
> `   2. On wide screens, while the page is at the top, sets --room so that PEEK pixels of the demo`
> `      window show above the bottom of the screen. Without this script the styles estimate it. */`

### 3.2 The code, verbatim (lines 3201–3240)

```js
(() => {
  "use strict";
  const root = document.documentElement, nav = document.querySelector(".nav");
  if (!nav) return;
  const links = Array.prototype.slice.call(nav.querySelectorAll(".nav-links a"));
  const targets = links.map((a) => document.getElementById((a.getAttribute("href") || "").slice(1)));
  const stage = document.getElementById("demo");
  const wide = window.matchMedia("(min-width:901px)");
  const PEEK = 96;     /* how much of the demo window shows on the first screen, in pixels */
  const LINE = 0.4;    /* a section is on screen once its top is 40% of the way down */
  let active = -2, raf = 0;

  /* Measure where the demo window sits with no spare room, then hand out the difference.
     It never runs once the page has been scrolled, so nothing moves under a reader. */
  const fit = () => {
    const y = window.pageYOffset || 0;
    if (!stage || !wide.matches || y > 4 || root.getAttribute("data-hero") !== "pixel") return;
    root.style.setProperty("--room", "0px");
    const need = window.innerHeight - PEEK - (stage.getBoundingClientRect().top + y);
    root.style.setProperty("--room", Math.max(-28, Math.min(200, need < 0 ? need / 0.86 : need)).toFixed(1) + "px");
  };
  const read = () => {
    raf = 0;
    const line = window.innerHeight * LINE;
    let cur = -1;
    for (let i = 0; i < targets.length; i++)
      if (targets[i] && targets[i].getBoundingClientRect().top <= line) cur = i;
    nav.classList.toggle("is-scrolled", (window.pageYOffset || 0) > 8);
    if (cur === active) return;
    active = cur;
    links.forEach((a, i) => {
      if (i === cur) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(read); };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => { fit(); queue(); });
  window.addEventListener("load", fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  fit();
  read();
})();
```

### 3.3 What it measures and writes

**Measured**

| Reading | Where | Purpose |
| --- | --- | --- |
| `window.pageYOffset` | `fit`, `read` | scroll guard (`> 4`), `is-scrolled` (`> 8`) |
| `window.innerHeight` | `fit`, `read` | available viewport, and the 40% activation line |
| `stage.getBoundingClientRect().top + y` | `fit` | document-absolute top of `#demo` |
| `target.getBoundingClientRect().top` | `read` | per-section activation |
| `wide.matches` (`matchMedia("(min-width:901px)")`) | `fit` | wide-screen guard |
| `root.getAttribute("data-hero")` | `fit` | **must equal `"pixel"`** |

**Written**

| Target | Value |
| --- | --- |
| `document.documentElement.style --room` | first `"0px"`, then `clamp(-28, 200, need<0 ? need/0.86 : need).toFixed(1) + "px"` |
| `nav.classList` | toggles `is-scrolled` when `pageYOffset > 8` |
| each `.nav-links a` | `aria-current="location"` on the active one, attribute removed on the others |

Only **one** custom property is set: `--room`. It is set as an inline style on `<html>`, which
overrides the CSS default on `:root` (line 1170–1171):

```css
:root { --room: clamp(-28px, 100vh - 875px, 200px); --h1: min(5.2vw, 7.8vh) }
@supports (height:100svh) {
  :root { --room: clamp(-28px, 100svh - 875px, 200px); --h1: min(5.2vw, 7.8svh) }
}
```

### 3.4 The two-step measurement (do not "optimise" this away)

```js
root.style.setProperty("--room", "0px");                              // 1. collapse all the slack
const need = innerHeight - PEEK - (stage.getBoundingClientRect().top + y);  // 2. forced reflow, measure
root.style.setProperty("--room", clamped + "px");                     // 3. hand the slack back
```

Step 1 must flush to layout before step 2 reads. `getBoundingClientRect()` forces that flush
synchronously. Any port that batches the two writes (e.g. a React state round-trip) **will
measure the previous frame's `--room` and oscillate.** Write both values imperatively in the
same synchronous block.

`need / 0.86` when `need < 0`: the four gaps consume only a fraction of `--room`, so a
negative shortfall is amplified to actually close the gap. `0.86` is empirical — reproduce it
literally. Final value is clamped to `[-28, 200]` px and formatted with `.toFixed(1)`.

### 3.5 The `data-hero="pixel"` guard

`fit()` returns immediately unless `document.documentElement.getAttribute("data-hero") === "pixel"`.
The attribute is written server-side on `<html>` (line 26) *and* re-asserted by the head script
(line 45: `root.setAttribute("data-hero", "pixel");   /* this page ships the pixel hero only */`).

This matters because the only CSS that consumes `--room` is also gated on it (lines 1209–1215):

```css
@media (min-width:901px) {
  html[data-hero="pixel"] .hero            { padding-top: calc(48px + var(--room) * .4);
                                             padding-bottom: max(0px, var(--room) * .14) }
  html[data-hero="pixel"] .hero h1         { font-size: clamp(2.5rem, var(--h1), 4.4rem) }
  html[data-hero="pixel"] .sec.first       { --pad: calc(44px + var(--room) * .28) }
  html[data-hero="pixel"] .sec.first .body { margin-top: calc(30px + var(--room) * .18) }
}
@media (max-width:900px) { html[data-hero="pixel"] .hero { padding-bottom: 56px } }
```

Four consumers, multipliers `.4`, `.14`, `.28`, `.18`. The `901px` JS media query and the
`min-width:901px` CSS media query must stay in lockstep.

### 3.6 Nav / section-rail CSS the script depends on (section 20a, lines 1173–1204)

```css
.nav { border:0; background:none; -webkit-backdrop-filter:none; backdrop-filter:none }
.nav::before {
  content:""; position:absolute; z-index:-1; left:0; right:0; top:0; height:calc(100% + 28px);
  background: linear-gradient(rgba(var(--bgc), .86) 55%, rgba(var(--bgc), 0));
  -webkit-backdrop-filter: saturate(1.4) blur(16px);
          backdrop-filter: saturate(1.4) blur(16px);
  -webkit-mask-image: linear-gradient(#000 65%, transparent);
          mask-image: linear-gradient(#000 65%, transparent);
  opacity:0; transition: opacity .35s; pointer-events:none;
}
.nav.is-scrolled::before { opacity:1 }
.nav-in    { display:grid; grid-template-columns:1fr auto 1fr; gap:16px; height:64px }
.nav .brand{ grid-column:1; justify-self:start }
.nav-links { grid-column:2; gap:4px }
.nav-links a { padding:8px 12px; white-space:nowrap }
.nav-links a[aria-current] { color: var(--t1) }
.nav-end   { grid-column:3; justify-self:end; gap:4px }
@media (max-width:960px) { .nav-links { display:none } .menu { display:block } .nav .theme { width:40px; height:40px } }
@media (max-width:560px) { .nav-login { display:none } }
```

Base rules from earlier in the file (lines 173–175):

```css
.nav-links      { display:flex; gap:2px }
.nav-links a    { padding:6px 10px; border-radius:var(--r2); color:var(--t3); font-size:14px;
                  text-decoration:none; transition: color .2s }
.nav-links a:hover { color: var(--t1) }
```

Note `.nav-links a[aria-current]` is an **attribute-presence** selector — the value
`"location"` is not matched, but it is what the script writes and what assistive tech reads.

### 3.7 The six tracked links (DOM order, verbatim, line 1303)

```html
<nav class="nav-links" aria-label="Main">
  <a href="#demo">How it works</a><a href="#channels">Alerts</a><a href="#features">Features</a><a href="#coverage">Checks</a><a href="#setup">Setup</a><a href="#faq">FAQ</a>
</nav>
```

| i | href | target element |
| --- | --- | --- |
| 0 | `#demo` | `div.stage.is-down.paused.body#demo` (line 1766) — **not** a `<section>` |
| 1 | `#channels` | `section.sec#channels` (line 1961) |
| 2 | `#features` | `section.sec#features` (line 2078) |
| 3 | `#coverage` | `section.sec#coverage` (line 2164) |
| 4 | `#setup` | `section.sec#setup` (line 2437) |
| 5 | `#faq` | `section.sec#faq` (line 2461) |

`#demo` is simultaneously `targets[0]` (scroll spy) and `stage` (the fit measurement).

The mobile `.menu-panel` duplicates the same six links (line 1312) but is **not** tracked —
`querySelectorAll` is scoped to `.nav-links a`. Sections `#how`, `#why`, `#escalation`,
`#platform`, `#never`, `#tonight` exist but have no nav link, so scrolling through them keeps
the previous link highlighted.

### 3.8 Listener inventory

| Event | Handler | Options |
| --- | --- | --- |
| `window` `scroll` | `queue` → rAF → `read` | `{ passive: true }` |
| `window` `resize` | `() => { fit(); queue(); }` | default (not passive) |
| `window` `load` | `fit` | default |
| `document.fonts.ready` promise | `.then(fit)` | feature-detected |
| — | `fit()` then `read()` run immediately | synchronous on parse |

**Not** registered: any `wide.addEventListener("change", ...)`. A media-query crossing is only
picked up through the `resize` handler, which in practice fires at the same time.
`read()` always toggles `is-scrolled` *before* the `cur === active` early return, so the glass
fades correctly even when the active section does not change.
`active` starts at `-2` (not `-1`) so the very first `read()` always runs the link update,
including the "nothing active" case `cur === -1`.

---

## 4. Appendix — the WebGL end band (lines 3077–3193)

This script sits between parts 11 and the nav script in the same line range. It is a separate
concern from the halftone horizons (canvas + WebGL, and it **does** move), documented here so
nothing in the range is lost. If another spec already owns it, prefer that one.

Markup (line 2481) and CSS (lines 1018–1022, 67, 89):

```html
<div class="glow end-glow" aria-hidden="true"><div class="glow-band"><canvas class="mesh"></canvas></div></div>
```

```css
.glow       { position:absolute; left:0; right:0; overflow:hidden; pointer-events:none }
.glow-band  { position:absolute; inset:0; transform: skewY(-6deg); transform-origin:0 0;
              background: var(--glow-band) }
.glow-band canvas    { position:absolute; inset:0; width:100%; height:100%; display:block;
                       opacity:0; transition: opacity .8s }
.glow-band canvas.on { opacity:1 }
.end-glow   { top:0; height:44%; z-index:0 }

/* dark  */ --glow-band: linear-gradient(115deg,#071510 0%,#0a3d29 30%,#0f6b49 56%,#1fa766 80%,#9cf06a 100%);
/* light */ --glow-band: linear-gradient(115deg,#f4fbf7 0%,#dff7e8 34%,#b9f0cd 62%,#7fe3a8 84%,#3dd68c 100%);
```

Header comment (line 3078): `/* Moving band on the last card (pixel hero palette). CSS gradient stays if WebGL fails. */`

Constants:

```js
const SPEED = 1;
const DARK  = ["#071510", "#0a3d29", "#0f6b49", "#1fa766", "#9cf06a"];
const LIGHT = ["#f4fbf7", "#dff7e8", "#b9f0cd", "#7fe3a8", "#3dd68c"];
const reduce = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const isLight = () => document.documentElement.getAttribute("data-theme") === "light";
const hex = (h) => [parseInt(h.slice(1,3),16)/255, parseInt(h.slice(3,5),16)/255, parseInt(h.slice(5,7),16)/255];
const PAL = { dark: DARK.map(hex), light: LIGHT.map(hex) };
const SCALE = 0.5 * Math.min(window.devicePixelRatio || 1, 2);
```

Context options: `getContext("webgl", { alpha:false, antialias:false, depth:false, stencil:false, premultipliedAlpha:false, powerPreference:"low-power" })`.
Geometry is a single full-screen triangle: `new Float32Array([-1,-1, 3,-1, -1,3])`, attribute
`p` bound to location 0, drawn with `gl.drawArrays(gl.TRIANGLES, 0, 3)`.

Vertex shader: `attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}`

Fragment shader (joined with `\n`, verbatim):

```glsl
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uT;uniform float uGrain;
uniform vec3 uC0;uniform vec3 uC1;uniform vec3 uC2;uniform vec3 uC3;uniform vec3 uC4;
vec3 m289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 m289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 perm(vec4 x){return m289(((x*34.0)+1.0)*x);}
vec4 tis(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float sn(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=m289(i);
  vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 nm=tis(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=nm.x;p1*=nm.y;p2*=nm.z;p3*=nm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 q=vec2(uv.x*uRes.x/uRes.y,uv.y);
  float t=uT*0.045;
  vec2 w=q+0.35*vec2(sn(vec3(q*0.9,t)),sn(vec3(q*0.9+7.3,t)));
  vec3 c=uC0;
  c=mix(c,uC1,smoothstep(-0.35,0.55,sn(vec3(w*vec2(0.7,1.3),t*1.1+1.0))));
  c=mix(c,uC2,smoothstep(-0.1,0.75,sn(vec3(w*vec2(1.1,0.9)+3.1,t*0.9+4.0))));
  c=mix(c,uC3,smoothstep(0.05,0.85,sn(vec3(w*vec2(1.4,1.0)+9.4,t*1.3+8.0))));
  c=mix(c,uC4,smoothstep(0.3,0.95,sn(vec3(w*vec2(0.9,1.6)+14.2,t*0.8+12.0))));
  float g=fract(sin(dot(gl_FragCoord.xy+floor(uT*12.0),vec2(12.9898,78.233)))*43758.5453);
  gl_FragColor=vec4(c+(g-0.5)*uGrain,1.0);
}
```

Runtime:

- `size()`: `w = max(2, round(min(cv.clientWidth, 2400) * SCALE))`,
  `h = max(2, round(min(cv.clientHeight, 1400) * SCALE))`; only assigns `cv.width/height` when
  they change.
- `draw(now)`: picks `PAL.light` or `PAL.dark` per `isLight()`; `uT = seed + (reduce ? 0 : (now - t0)/1000 * SPEED)`
  where `seed = Math.random() * 60` and `t0 = performance.now()`; `uGrain = isLight() ? 0.03 : 0.04`;
  uploads the five `uC*` vec3s; on first draw adds `cv.classList.add("on")` (the `.8s` opacity fade-in).
- `loop`: re-schedules only while `seen && !reduce`.
- Observers: `ResizeObserver` on the canvas (fallback `window resize`); `MutationObserver` on
  `documentElement` with `{ attributes:true, attributeFilter:["data-theme"] }` → `wake()`;
  `IntersectionObserver` sets `seen` (fallback `seen = true`).
- `webglcontextlost`: `preventDefault()`, `seen = false`, removes `on` (the CSS gradient
  underneath reappears).
- Bootstrap: `document.querySelectorAll("canvas.mesh")`, each in a `try/catch`; on throw
  `cv.style.display = "none"` and `console.warn("Upcause end band:", err)`.

Browser-only APIs: WebGL, `devicePixelRatio`, `performance.now`, `Math.random`,
`matchMedia`, three observer types. `Math.random()` for `seed` makes SSR output
non-deterministic — it must never run on the server.

---

## 5. React / Next.js 16 porting plan

### 5.1 Brand icons — `<BrandIcon>` (client component)

```tsx
'use client';
// src/components/icons/BrandIcon.tsx
const LOGOS = {
  slack: '/logos/slack.svg', discord: '/logos/discord.svg', whatsapp: '/logos/whatsapp.svg',
  telegram: '/logos/telegram.svg', gmail: '/logos/gmail.svg',
} as const satisfies Record<string, string>;
export type BrandKey = keyof typeof LOGOS;

export function BrandIcon({ brand, glyph, className }: {
  brand?: BrandKey; glyph: string; /* sprite id, e.g. '#i-hash' */ className?: string;
}) {
  const src = brand ? LOGOS[brand] : '';
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (!src) return;
    let alive = true;
    const img = new Image();
    img.onload = () => { if (alive) setLoaded(true); };
    img.src = src;
    return () => { alive = false; };
  }, [src]);
  if (loaded) return <img className={cx(styles.ic, styles.logo, className)} alt="" src={src} />;
  return <svg className={cx(styles.ic, className)} aria-hidden="true"><use href={glyph} /></svg>;
}
```

Rules:

- **SSR renders the glyph, never the logo.** The server has no way to know the image loaded, so
  rendering anything else guarantees a hydration mismatch.
- Keep the `onload`-only gate; do **not** add `onError` fallback logic — the component already
  degrades by never flipping `loaded`.
- Keep `alt=""` on the `<img>`, `aria-hidden="true"` on the `<svg>`.
- Keep the `.ic` / `.ic.logo` size pair exactly (18→22, 13→14 in chips, 24 in `.ch-i`).
  In CSS Modules these become `.ic`, `.ic.logo` composed classes.
- Optional improvement: once logos are self-hosted in `/public`, preload them with
  `<link rel="preload" as="image" href="/logos/slack.svg">` in the layout so the swap lands in
  the first frame and the 18→22px shift is imperceptible. Even better, reserve 22px for both
  states and drop the shift — flag this as a deliberate deviation if taken.
- A single module-level cache (`Set<string>` of already-loaded srcs) lets repeated instances
  (the same five logos appear ~15 times) skip the effect and render the `<img>` on first paint
  after the first load. Initialise the state from that cache *inside* `useEffect`, not during
  render, to stay hydration-safe.
- Replaces both the boot pass (`all("svg[data-logo]")`) and the imperative `iconOf()` clone —
  the channel preview just renders `<BrandIcon brand={channel.brand} glyph={channel.glyph} />`.

### 5.2 Halftone horizon — `<Halftone>` (client component, imperative draw)

```tsx
'use client';
// src/components/backdrop/Halftone.tsx
export function Halftone({ spike = 0, mark = 0, note }: {
  spike?: number; mark?: number; note?: React.ReactNode;
}) { /* refs for box, svg, the five paths, and the note span */ }
```

- Render the shell declaratively: `<div className={styles.hz} aria-hidden="true" ref={box}>`
  containing `<svg>` with the **five paths in fixed DOM order** `hz-ink, hz-line, hz-hot,
  hz-mark, hz-ring`, then `<span className={styles.hzNote}>{note}</span>`.
  Painting order matters: `ink` under `line` under `hot` under `mark` under `ring`.
- Do **not** hold the `d` strings in React state. They are tens of kilobytes and change on
  every resize frame. Write them with `path.setAttribute('d', …)` inside the effect, exactly as
  the original does. React never re-renders during a resize.
- `useEffect` (not `useLayoutEffect` — the first draw comes from `ResizeObserver`'s initial
  callback either way) creates one `ResizeObserver`, with the `Set` + `requestAnimationFrame`
  coalescer. Cleanup must `ro.disconnect()` and `cancelAnimationFrame(frame)`.
  React 19 Strict Mode double-invokes the effect; the cleanup makes that safe.
- Port `draw()` as a **pure function** `buildHorizon(w, h, spike, mark) → { ink, line, hot, mark?, ring?, note: {left, top} | null }`
  in a plain `.ts` module. It has no DOM dependency except `note.offsetWidth`, which can be
  passed in as an argument. That makes it unit-testable: assert the path string for a known
  `(w, h, mark)` triple.
- The `.on` class: keep it as React state (`const [on, setOn] = useState(false)`) only if the
  note position is also state; otherwise `box.classList.add(styles.on)` imperatively. Prefer
  the imperative route so the whole draw stays in one synchronous block — but then the class
  must be re-applied after any React re-render that resets `className`. Safest: `useState`
  for `on`, imperative `style.left/top` on the note ref.
- No-JS fallback: the original uses `html:not(.js) .hz`. In Next there is no `.js` class;
  replicate it with a `hasMounted` flag — render `className={cx(styles.hz, !mounted && styles.noscript)}`
  where `.noscript` carries the dot-band background + mask. Accept the one-frame flash, or ship
  the fallback inside `<noscript>` styles.
- Theme: **no redraw on theme change.** Colours come from `rgba(var(--ink), …)` /
  `rgba(var(--downc), …)` which follow `html[data-theme]`. Do not add a theme dependency to
  the effect.
- `--band` must be inherited from the ancestor (`.end { --band: clamp(96px, 11vw, 150px) }`),
  so `Halftone` must not set its own height.
- Current usage: exactly one instance, at the end of `section.end#tonight`,
  `<Halftone mark={0.78} note={<><span>next</span><b>03:01</b></>} />`.
  Keep the `spike` branch implemented but unused; the hero instance may return.

### 5.3 Nav + first-screen fit

Split into two client pieces so the server component tree stays as large as possible.

**(a) `<SiteNav>` — client component** (it needs `aria-current` state and the `is-scrolled` class)

- `const [activeIndex, setActiveIndex] = useState(-2)` mirroring the original sentinel.
- `const [scrolled, setScrolled] = useState(false)`.
- One `useEffect`: resolve `targets` from `document.getElementById(...)` for the six ids
  (`demo`, `channels`, `features`, `coverage`, `setup`, `faq`) — they live outside the nav's
  own tree, so refs are not available; `getElementById` is correct here.
- `scroll` listener with `{ passive: true }` + rAF coalescing, calling the same `read()` logic.
  Use functional `setState` and bail when the value is unchanged (React already bails on
  identical state, so the `cur === active` guard is a micro-optimisation you can keep or drop —
  but `scrolled` must still update on every frame).
- Render `aria-current={i === activeIndex ? 'location' : undefined}` — the attribute must be
  **absent**, not `"false"`, on inactive links.
- `className={cx(styles.nav, scrolled && styles.isScrolled)}`.
- Cleanup: `removeEventListener` + `cancelAnimationFrame`.
- The mobile `<details class="menu">` panel duplicates the links but gets **no** `aria-current`.

**(b) `useFirstScreenFit()` — client hook, rendered as a headless `<FirstScreenFit />`**

```tsx
'use client';
export function FirstScreenFit() {
  useEffect(() => {
    const root = document.documentElement;
    const wide = window.matchMedia('(min-width:901px)');
    const PEEK = 96;
    const fit = () => {
      const stage = document.getElementById('demo');
      const y = window.pageYOffset || 0;
      if (!stage || !wide.matches || y > 4 || root.getAttribute('data-hero') !== 'pixel') return;
      root.style.setProperty('--room', '0px');
      const need = window.innerHeight - PEEK - (stage.getBoundingClientRect().top + y);
      root.style.setProperty('--room',
        Math.max(-28, Math.min(200, need < 0 ? need / 0.86 : need)).toFixed(1) + 'px');
    };
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    document.fonts?.ready.then(fit);
    fit();
    return () => {
      window.removeEventListener('resize', fit);
      window.removeEventListener('load', fit);
      root.style.removeProperty('--room');   // fall back to the CSS clamp
    };
  }, []);
  return null;
}
```

- The three `root.style.setProperty` calls must stay **imperative and synchronous**. Routing
  `--room` through React state would break the measure-at-zero trick (§3.4).
- `window.addEventListener('load', fit)` is usually a no-op in a Next client component (the
  effect runs after `load` on a cold navigation only sometimes) — keep it anyway, and keep the
  immediate `fit()` call, which is what fires in practice.
- `document.fonts.ready` matters: Geist/Newsreader load from Google Fonts and change the hero
  height. If the port switches to `next/font` with `display: swap` and a size-adjusted
  fallback, the reflow shrinks but the call should remain.
- Consider adding `wide.addEventListener('change', fit)` — the original omits it and relies on
  `resize`. Note this as a deliberate, safe improvement, not a required behaviour.
- `--room`'s CSS default must be declared globally (`:global(:root)` in a global stylesheet,
  not a CSS Module), together with `--h1`, because inline `--room` on `<html>` only overrides
  a cascade that already exists.
- `data-hero="pixel"` must be on `<html>` in the server-rendered output (`app/layout.tsx`
  `<html lang="en" data-theme="dark" data-hero="pixel">`), otherwise `fit()` returns early and
  the first screen silently falls back to the CSS estimate.

### 5.4 Cross-cutting rules for all three ports

1. Everything here is `'use client'`. Nothing may touch `window`, `document`,
   `matchMedia`, `performance.now`, `Math.random`, `devicePixelRatio`, or `document.fonts`
   during render or on the server.
2. Every observer, listener and `requestAnimationFrame` needs a cleanup; React 19 Strict Mode
   mounts effects twice in dev.
3. Keep the original error isolation: wrap each independent feature so a throw cannot take out
   the page. The `part()` try/catch becomes either a try/catch inside the effect or a small
   error boundary around the decorative component.
4. Server-rendered HTML must equal the pre-script state: plain glyphs, empty `<svg>` inside
   `.hz`, no `aria-current`, no `is-scrolled`, no inline `--room`. Anything else is a
   hydration mismatch.
5. All numeric constants (`PEEK = 96`, `LINE = 0.4`, `0.86`, `-28`, `200`, `gap` clamp 8–12,
   `rMax = gap * 0.38`, `base = 0.46h`, `amp = 0.05h / 0.08h`, `peak = 0.16h`, `fade`,
   `r < 0.45`, `470`, `h * 0.12`, ring `r = 4`, note offsets `14` / `12`) are tuned values.
   Move them into a single `constants.ts` per feature; do not round them.
