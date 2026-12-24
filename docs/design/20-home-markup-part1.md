# Home markup — Part 1: sprite, a11y, nav, hero

Source of truth: `temp/index.html`, lines **1241–1379**.
Scope: inline SVG sprite, live region, skip link, `<header class="nav">`, `<section class="hero" id="top">` (including all five hero-variant blocks).

> Everything below is **literal**. Copy strings, attribute order, DOM order, inline `style` values and `--custom-property` values must be reproduced exactly. Non-ASCII characters used in this range are: `“` U+201C, `”` U+201D, `°` U+00B0, `·` U+00B7. Use the real characters, not entities, not ASCII substitutes.

---

## 0. Tail of the hero script (lines 1241–1259) — context only

These lines are the end of an IIFE in `<head>`. They are listed here only because they bind behaviour to markup in this part. Full script spec lives elsewhere.

- `IntersectionObserver` (browser-only) toggles class `is-idle` on the sky canvas when it leaves the viewport:
  ```js
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle("is-idle", !e.isIntersecting)));
    if (sky) io.observe(sky);
  }
  ```
- Pointer spotlight (browser-only: `matchMedia("(pointer: fine)")`, `getBoundingClientRect`, `requestAnimationFrame`):
  ```js
  if (sky && !reduce && matchMedia("(pointer: fine)").matches) {
    const spot = sky.querySelector(".au-spot");
    let x = 0, y = 0, raf = 0;
    hero.addEventListener("pointermove", (e) => {
      const r = sky.getBoundingClientRect();
      x = e.clientX - r.left;
      y = e.clientY - r.top;
      sky.classList.add("is-lit");
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; spot.style.transform = "translate3d(" + x + "px," + y + "px,0)"; });
    });
    hero.addEventListener("pointerleave", () => sky.classList.remove("is-lit"));
  }
  ```
- Implications for React: the hero needs a **client component**. Classes `is-idle` and `is-lit` are added at runtime, never in markup.
- **UNCLEAR:** `.au-spot` is queried inside `sky` (`.hx-sky`, a `<canvas>`) but no `.au-spot` element appears in the markup range 1262–1379. It is presumably created by the canvas/aurora code earlier in the script, or the selector silently returns `null`. Confirm against the full script before implementing.

---

## 1. Skip link and live region (lines 1263–1264)

First two children of `<body>`, in this order:

```html
<a class="skip" href="#main">Skip to content</a>
<p class="sr" id="live" role="status"></p>
```

- Copy: **"Skip to content"** (exact).
- `#live` is **empty in markup** and exists only so JS can announce messages. `role="status"` ⇒ polite live region. Class `sr` = visually hidden. **JS-driven element.**
- `href="#main"` targets `<main id="main">` at line 1320.

---

## 2. Inline SVG sprite (lines 1266–1297)

### 2.1 Host element

```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  … 28 <symbol> children …
</svg>
```

- Attributes exactly: `width="0" height="0" style="position:absolute" aria-hidden="true"`. No `xmlns` (it is inline HTML parsing), no `class`, no `id`.
- Placed **after** the skip link and live region, **before** `<header class="nav">`.
- There is **no `fill`/`stroke`/`stroke-width` on the sprite root or on any symbol** — all painting comes from CSS on the consuming `<svg class="ic">` / `<use>`. Do not add presentation attributes.
- Every symbol uses `viewBox="0 0 24 24"`. All 28. (The only non-24×24 SVGs in this range are the two brand-mark SVGs in the nav, which are *not* sprite symbols — see §3.2.)

### 2.2 Preceding HTML comment (keep it, it documents real behaviour)

```html
<!-- Plain glyphs. An icon marked data-logo="slack" (or discord, whatsapp, telegram, gmail) is
     swapped for the real logo file named in LOGOS in the script, once that file has loaded. -->
```

So: any `<svg data-logo="…">` elsewhere in the page is **JS-driven** — the script replaces the plain glyph with a real brand logo once the file loads. Recognised values: `slack`, `discord`, `whatsapp`, `telegram`, `gmail`. No `data-logo` element appears in *this* line range.

### 2.3 Symbol inventory (DOM order)

| # | `id` | `viewBox` | Glyph |
|---|------|-----------|-------|
| 1 | `i-mail` | `0 0 24 24` | Envelope: rounded rectangle with a V-shaped flap line. |
| 2 | `i-hash` | `0 0 24 24` | Hash / `#` — two slanted verticals crossed by two horizontals. |
| 3 | `i-headset` | `0 0 24 24` | Support headset: arc headband plus two rounded ear cups. |
| 4 | `i-bell` | `0 0 24 24` | Notification bell with a clapper arc below. |
| 5 | `i-bubble` | `0 0 24 24` | Rounded speech bubble with a tail at the lower left. |
| 6 | `i-phone` | `0 0 24 24` | Classic filled-handset telephone receiver. |
| 7 | `i-hook` | `0 0 24 24` | Chain link / webhook: two link ends joined by a bar. |
| 8 | `i-user` | `0 0 24 24` | Single person: head circle over shoulders arc. |
| 9 | `i-users` | `0 0 24 24` | Two people: a full figure plus a partial second figure to the right. |
| 10 | `i-team` | `0 0 24 24` | Three people: centre figure flanked by two partial side figures. |
| 11 | `i-check` | `0 0 24 24` | Checkmark / tick. |
| 12 | `i-play` | `0 0 24 24` | Play triangle (closed path, right-pointing). |
| 13 | `i-vol` | `0 0 24 24` | Speaker / volume cone (no waves). |
| 14 | `i-sun` | `0 0 24 24` | Sun: centre circle plus eight rays. Light-theme toggle glyph. |
| 15 | `i-moon` | `0 0 24 24` | Crescent moon. Dark-theme toggle glyph. |
| 16 | `i-send` | `0 0 24 24` | Paper-plane send arrow with inner fold line. |
| 17 | `i-list` | `0 0 24 24` | Bulleted list: three rules with three dots. |
| 18 | `i-globe` | `0 0 24 24` | Globe: circle, equator, meridian. |
| 19 | `i-code` | `0 0 24 24` | Code brackets `< >` with a slash between. |
| 20 | `i-lock` | `0 0 24 24` | Padlock: rounded body plus shackle. |
| 21 | `i-clock` | `0 0 24 24` | Clock face with hour and minute hands. |
| 22 | `i-window` | `0 0 24 24` | Browser window: rounded rect with a title-bar divider. |
| 23 | `i-chart` | `0 0 24 24` | Bar chart: baseline plus three bars of differing height. |
| 24 | `i-page` | `0 0 24 24` | Document with a folded corner and two text rules. |
| 25 | `i-plug` | `0 0 24 24` | Power plug: two prongs, body, cord. |
| 26 | `i-spark` | `0 0 24 24` | Four-point sparkle plus a small secondary cross. |
| 27 | `i-key` | `0 0 24 24` | Key: bow circle with a shaft and one tooth. |
| 28 | `i-branch` | `0 0 24 24` | Git branch: three nodes, a trunk, and a curve to the side node. |

### 2.4 Raw symbol source — copy verbatim

```html
<symbol id="i-mail" viewBox="0 0 24 24"><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 8.5 7.5 5 7.5-5"/></symbol>
<symbol id="i-hash" viewBox="0 0 24 24"><path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9.5H20M4 14.5h15.5"/></symbol>
<symbol id="i-headset" viewBox="0 0 24 24"><path d="M5 13v-1a7 7 0 0 1 14 0v1"/><rect x="3.5" y="13" width="3.5" height="5.5" rx="1.5"/><rect x="17" y="13" width="3.5" height="5.5" rx="1.5"/></symbol>
<symbol id="i-bell" viewBox="0 0 24 24"><path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></symbol>
<symbol id="i-bubble" viewBox="0 0 24 24"><path d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5Z"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><path d="M8.6 4.5H6.5a2 2 0 0 0-2 2.2c.5 6.6 5.7 11.8 12.3 12.3a2 2 0 0 0 2.2-2v-2.1a1.5 1.5 0 0 0-1.1-1.45l-2.6-.75a1.5 1.5 0 0 0-1.5.4l-.9.9a9.5 9.5 0 0 1-4.4-4.4l.9-.9a1.5 1.5 0 0 0 .4-1.5l-.75-2.6A1.5 1.5 0 0 0 8.6 4.5Z"/></symbol>
<symbol id="i-hook" viewBox="0 0 24 24"><path d="M9 7.5H7.5a4.5 4.5 0 0 0 0 9H9M15 7.5h1.5a4.5 4.5 0 0 1 0 9H15M8.5 12h7"/></symbol>
<symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 19.5a7 7 0 0 1 14 0"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3.2"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M15.5 5.6a3.2 3.2 0 0 1 0 5.8M18 14a6.2 6.2 0 0 1 3.5 5.5"/></symbol>
<symbol id="i-team" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M6 19.5a6 6 0 0 1 12 0M5.5 6.2a2.6 2.6 0 0 0 0 4.9M2.5 17.5a4.5 4.5 0 0 1 2.4-3.6M18.5 6.2a2.6 2.6 0 0 1 0 4.9M21.5 17.5a4.5 4.5 0 0 0-2.4-3.6"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M4.5 12.5 9.5 17.5 19.5 7"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></symbol>
<symbol id="i-vol" viewBox="0 0 24 24"><path d="M4.5 9.5v5h3l4.5 3.5v-12L7.5 9.5z"/></symbol>
<symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></symbol>
<symbol id="i-moon" viewBox="0 0 24 24"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path d="M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4"/></symbol>
<symbol id="i-list" viewBox="0 0 24 24"><path d="M8.5 7h11M8.5 12h11M8.5 17h11M4.5 7h.01M4.5 12h.01M4.5 17h.01"/></symbol>
<symbol id="i-globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5Z"/></symbol>
<symbol id="i-code" viewBox="0 0 24 24"><path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.5 5l-3 14"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
<symbol id="i-window" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9.5h17"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M4 19.5h16M7 16v-4M12 16V7M17 16V9.5"/></symbol>
<symbol id="i-page" viewBox="0 0 24 24"><path d="M7 3.5h7l4.5 4.5v10a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z"/><path d="M13.5 3.5v5h5M8.5 13h7M8.5 16.5H13"/></symbol>
<symbol id="i-plug" viewBox="0 0 24 24"><path d="M9 3.5v4M15 3.5v4M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4"/></symbol>
<symbol id="i-spark" viewBox="0 0 24 24"><path d="m12 4 1.8 4.7 4.7 1.8-4.7 1.8L12 17l-1.8-4.7-4.7-1.8 4.7-1.8zM18.5 15.5v4M16.5 17.5h4"/></symbol>
<symbol id="i-key" viewBox="0 0 24 24"><circle cx="8" cy="15" r="3.5"/><path d="m10.5 12.5 8.5-8.5M15.5 7.5 18 10"/></symbol>
<symbol id="i-branch" viewBox="0 0 24 24"><circle cx="7" cy="6" r="2.2"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="9" r="2.2"/><path d="M7 8.2v7.6M17 11.2c0 3-4 3.3-7.8 4.4"/></symbol>
```

### 2.5 Next.js / React notes for the sprite

- Must be rendered once per page, in the document body, before any `<use href="#i-…">`. Put it in a server component (e.g. `app/layout.tsx` or the top of the page) — it contains no interactivity.
- `<use href="#…">` (not `xlink:href`) is what the page uses — keep `href`.
- JSX conversion: `stroke-width`→`strokeWidth` etc. are not needed here (no presentation attributes), but `viewBox` is already camel-correct and `aria-hidden` stays as is. `style="position:absolute"` becomes `style={{ position: "absolute" }}`.
- Do **not** let a bundler/optimizer rewrite the path data; small decimals such as `h.01` (zero-length dot segments in `i-list`) must survive — they render the list bullets via `stroke-linecap: round`.

---

## 3. `<header class="nav">` (lines 1299–1318)

### 3.1 Structure outline

```
header.nav
└─ div.nav-in
   ├─ a.brand[href="#top"]
   │  ├─ span.mark[aria-hidden="true"]
   │  │  ├─ svg.mark-u[viewBox="10 4 28 42"]   > path
   │  │  └─ svg.mark-hat[viewBox="10 4 28 42"] > path
   │  └─ span.word[translate="no"]  → "Upcause"
   ├─ nav.nav-links[aria-label="Main"]
   │  └─ 6 × <a>  (no whitespace between them — see §3.3)
   └─ div.nav-end
      ├─ button.theme#theme[type="button"][aria-label="Switch to the light theme"]
      │  ├─ svg.ic.t-sun[aria-hidden="true"]  > use[href="#i-sun"]
      │  └─ svg.ic.t-moon[aria-hidden="true"] > use[href="#i-moon"]
      ├─ a.nav-login[href="/login"]           → "Log in"
      ├─ a.btn.btn-f.btn-s.nav-cta[href="#top"][data-go] → "Start monitoring"
      └─ details.menu
         ├─ summary.menu-btn
         │  ├─ span.sr.m-open  → "Menu"
         │  └─ span.sr.m-close → "Close"
         └─ nav.menu-panel[aria-label="Menu"]
            ├─ 6 × <a>  (same six links, same order)
            └─ div.menu-foot
               ├─ a.btn.btn-t[href="/login"]            → "Log in"
               └─ a.btn.btn-f[href="#top"][data-go]     → "Start monitoring"
```

### 3.2 Brand mark (verbatim)

```html
<a class="brand" href="#top"><span class="mark" aria-hidden="true"><svg class="mark-u" viewBox="10 4 28 42"><path d="M15 24v8a9 9 0 0 0 18 0v-8"/></svg><svg class="mark-hat" viewBox="10 4 28 42"><path d="M17 14.5 24 8.5l7 6"/></svg></span><span class="word" translate="no">Upcause</span></a>
```

- Two **separate** `<svg>` elements sharing `viewBox="10 4 28 42"` so they can be animated independently (`.mark-u` = the U bowl, `.mark-hat` = the chevron/caret above it).
- `translate="no"` on the wordmark — keep it; it stops browser translation of the brand name.
- Brand copy: **"Upcause"**.

### 3.3 Primary nav links (verbatim, no whitespace between anchors)

```html
<nav class="nav-links" aria-label="Main">
  <a href="#demo">How it works</a><a href="#channels">Alerts</a><a href="#features">Features</a><a href="#coverage">Checks</a><a href="#setup">Setup</a><a href="#faq">FAQ</a>
</nav>
```

| Order | href | Label |
|---|---|---|
| 1 | `#demo` | `How it works` |
| 2 | `#channels` | `Alerts` |
| 3 | `#features` | `Features` |
| 4 | `#coverage` | `Checks` |
| 5 | `#setup` | `Setup` |
| 6 | `#faq` | `FAQ` |

**Gotcha:** the anchors are written with **no whitespace or newline between them**. If the CSS relies on inline-level layout anywhere, JSX `{" "}`-free adjacency must be preserved. In JSX, map the array without inserting separators.

**Gotcha:** no `aria-current` is present in the static markup. If scroll-spy sets `aria-current="page"` (or `"true"`) on the active link, that is a runtime-only attribute — treat any `aria-current` styling as JS-driven state.

### 3.4 Theme toggle (verbatim)

```html
<button class="theme" id="theme" type="button" aria-label="Switch to the light theme"><svg class="ic t-sun" aria-hidden="true"><use href="#i-sun"/></svg><svg class="ic t-moon" aria-hidden="true"><use href="#i-moon"/></svg></button>
```

- `id="theme"` is the JS hook. **JS-driven**: the script flips `html[data-theme]` and must rewrite `aria-label`. The server-rendered label is **"Switch to the light theme"**, i.e. the default/initial theme is the **dark** one.
- Both icons are always in the DOM; CSS under `html[data-theme=…]` decides which of `.t-sun` / `.t-moon` is visible. Do not conditionally render one icon in React — that would break the CSS and cause a hydration/theme flash.
- `<svg class="ic …">` has **no `viewBox`** of its own; sizing comes from CSS `.ic`, geometry from the referenced symbol.
- **Browser-only:** theme persistence will be `localStorage` + `matchMedia("(prefers-color-scheme: …)")`. The `data-theme` attribute must be set on `<html>` by a blocking inline script before paint, so the toggle itself belongs in a client component that reads the already-applied attribute.

### 3.5 Nav end CTAs (verbatim)

```html
<a class="nav-login" href="/login">Log in</a>
<a class="btn btn-f btn-s nav-cta" href="#top" data-go>Start monitoring</a>
```

- `data-go` is a **boolean data attribute with no value** — in JSX write `data-go=""`. It is a JS hook: clicking a `[data-go]` element scrolls to `#top` and (per the hero form wiring) focuses the URL field. **JS-driven behaviour, not styling.**
- Button class stack: `btn btn-f btn-s nav-cta` (filled + small + nav-specific).

### 3.6 Mobile menu (verbatim)

```html
<details class="menu">
  <summary class="menu-btn"><span class="sr m-open">Menu</span><span class="sr m-close">Close</span></summary>
  <nav class="menu-panel" aria-label="Menu">
    <a href="#demo">How it works</a><a href="#channels">Alerts</a><a href="#features">Features</a><a href="#coverage">Checks</a><a href="#setup">Setup</a><a href="#faq">FAQ</a>
    <div class="menu-foot"><a class="btn btn-t" href="/login">Log in</a><a class="btn btn-f" href="#top" data-go>Start monitoring</a></div>
  </nav>
</details>
```

- Disclosure is **native `<details>/<summary>`** — no JS needed to open/close. Keep it native; do not convert to a React state-driven div, or the no-JS behaviour and the `[open]`-dependent CSS break.
- The visible hamburger/close glyph is drawn **entirely in CSS** on `.menu-btn` (pseudo-elements); the only text content is the two visually hidden labels.
  - `.m-open` text: **"Menu"**, `.m-close` text: **"Close"**. Both carry class `sr`. CSS keyed on `details.menu[open]` swaps which of the two is exposed. Both are always in the DOM.
- Panel nav has `aria-label="Menu"`; the desktop nav has `aria-label="Main"`. They must stay distinct.
- The six panel links are byte-identical to the desktop links (same hrefs, labels, order, no whitespace between).
- `menu-foot` buttons: `btn btn-t` (text/ghost) for **"Log in"**, `btn btn-f` (filled) for **"Start monitoring"** with `data-go`.
- Duplicate navigation landmark concern: there are now two `<nav>`s plus the header. Keep the distinct `aria-label`s so AT can tell them apart.
- **Note:** `href="/login"` appears twice — it is a real route, not a hash anchor. Use `next/link` for it; the hash links (`#demo` etc.) should stay plain `<a>` so native anchor scrolling / the script's smooth-scroll handling keeps working.

---

## 4. `<main id="main">` opens at line 1320

```html
<main id="main">
```
Target of the skip link. Closing tag is outside this range.

---

## 5. `<section class="hero" id="top">` (lines 1322–1379)

Preceding comment (keep as documentation):
```html
<!-- ============ Hero: five designs, one shown at a time (see section 19 of the styles) ============ -->
```

**Ancestor state:** the comment says *five designs, one shown at a time*. The variant blocks all share class `hv` and are toggled by an ancestor attribute — almost certainly `html[data-hero="…"]`. In this range the variant classes present are `hv-paper`, `hv-pixel`, `hv-cloud`, `hv-poster` (four), plus the always-present `.hx` background layer.
**UNCLEAR:** the fifth design is not represented by a fifth `.hv` block in lines 1322–1379. It is either the bare `.hero-copy` + `.hx` state (no `.hv` shown), or `hv-cloud` serves both "clouds" and "glass" (its comment reads "Clouds and glass"). Resolve against the CSS section 19 and the `data-hero` values in the script before building.

### 5.1 Top-level structure

```
section.hero#top
├─ div.hx#hx[aria-hidden="true"]            ← animated background, fully decorative
├─ div.wrap.hero-copy                       ← the only non-decorative content in the hero
├─ div.wrap.hv.hv-paper[aria-hidden="true"]
├─ div.wrap.hv.hv-pixel[aria-hidden="true"]
├─ div.wrap.hv.hv-cloud[aria-hidden="true"]
└─ div.wrap.hv.hv-poster[aria-hidden="true"]
```

`id="top"` is the target of the brand link and both `data-go` CTAs.

### 5.2 `.hx` background layer (lines 1324–1338) — verbatim

```html
<div class="hx" id="hx" aria-hidden="true">
  <i class="hx-fb"></i>
  <canvas class="hx-sky"></canvas>
  <canvas class="hx-land"></canvas>
  <canvas class="hx-px"></canvas>
  <i class="hx-cl" style="left:-6%;top:6%;width:44%;height:26%"></i>
  <i class="hx-cl" style="right:-8%;top:14%;width:46%;height:28%;animation-duration:31s"></i>
  <i class="hx-cl" style="left:20%;top:38%;width:38%;height:20%;animation-duration:38s"></i>
  <i class="hx-cl" style="right:10%;top:2%;width:28%;height:16%;animation-duration:28s"></i>
  <i class="hx-cl" style="left:-6%;top:58%;width:50%;height:30%;animation-duration:42s"></i>
  <i class="hx-cl" style="right:-4%;top:64%;width:44%;height:28%;animation-duration:35s"></i>
  <span class="hx-fig a">N° 25 · Uptime monitoring</span>
  <span class="hx-fig b">sgp · fra · iad</span>
  <p class="hx-chip"><i class="h-dot"></i><span></span></p>
</div>
```

Element-by-element:

| Element | Purpose | JS? |
|---|---|---|
| `i.hx-fb` | CSS fallback backdrop shown when canvas is unavailable / reduced motion. | no |
| `canvas.hx-sky` | Aurora/sky canvas. Observed by `IntersectionObserver` (gets `is-idle`), gets `is-lit` on pointer-fine hover, and contains a runtime `.au-spot`. | **yes — canvas, client-only** |
| `canvas.hx-land` | Landscape canvas. | **yes — canvas, client-only** |
| `canvas.hx-px` | Pixel/dither canvas. | **yes — canvas, client-only** |
| 6 × `i.hx-cl` | Drifting clouds. Position/size and per-cloud `animation-duration` come from **inline styles** — reproduce each of the six style strings exactly, in order. Cloud 1 has **no** `animation-duration` (uses the CSS default). | no |
| `span.hx-fig.a` | Decorative figure caption, copy: `N° 25 · Uptime monitoring` (U+00B0 degree sign, U+00B7 middots). | no |
| `span.hx-fig.b` | Decorative figure caption, copy: `sgp · fra · iad` (lowercase region codes). | no |
| `p.hx-chip > i.h-dot + span` | Status chip. The inner `<span>` is **empty in markup** — text is injected by JS. | **yes — empty, JS-filled** |

Inline-style values for the six clouds, in DOM order (exact):
1. `left:-6%;top:6%;width:44%;height:26%`
2. `right:-8%;top:14%;width:46%;height:28%;animation-duration:31s`
3. `left:20%;top:38%;width:38%;height:20%;animation-duration:38s`
4. `right:10%;top:2%;width:28%;height:16%;animation-duration:28s`
5. `left:-6%;top:58%;width:50%;height:30%;animation-duration:42s`
6. `right:-4%;top:64%;width:44%;height:28%;animation-duration:35s`

All three `<canvas>` elements need `ref`s and a client component; they must render with no width/height attributes (sized by CSS + DPR in script).

### 5.3 `.hero-copy` — the real content (lines 1339–1350) — verbatim

```html
<div class="wrap hero-copy">
  <h1 class="rise" style="--i:0">Uptime monitoring that tells you<br><em>why</em> it broke, what it <em>cost</em>,<br>and how to <em>fix</em> it.</h1>
  <p class="lede rise" style="--i:1">Most monitors stop at “your site is down.” Upcause confirms it from three regions, finds the likely cause, puts a number on the damage and hands you the fix.</p>
  <form class="join rise" style="--i:2" data-start novalidate>
    <div class="join-row">
      <input id="url-top" name="url" type="text" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" placeholder="your-site.com" aria-label="Website or API address" aria-describedby="msg-top">
      <button class="btn btn-f" type="submit">Start monitoring</button>
    </div>
    <p class="join-msg" id="msg-top" role="status"></p>
  </form>
  <p class="micro rise" style="--i:3">Nothing to install. It is tested from a real probe before anything is saved.</p>
</div>
```

#### Copy, exactly

- **H1** (three visual lines, two `<br>`, three `<em>` emphases):
  - line 1: `Uptime monitoring that tells you`
  - `<br>`
  - line 2: `<em>why</em> it broke, what it <em>cost</em>,` → reads "why it broke, what it cost,"
  - `<br>`
  - line 3: `and how to <em>fix</em> it.`
  - Emphasised words, in order: `why`, `cost`, `fix`. They are `<em>`, not `<span>` — semantic emphasis is intentional and the CSS hooks `.hero-copy h1 em`.
- **Lede:** `Most monitors stop at “your site is down.” Upcause confirms it from three regions, finds the likely cause, puts a number on the damage and hands you the fix.`
  - Curly quotes U+201C / U+201D. The closing quote comes **after** the full stop: `down.”`.
- **Submit button:** `Start monitoring`
- **Microcopy:** `Nothing to install. It is tested from a real probe before anything is saved.`

#### The `.rise` stagger

Four elements carry `class="… rise"` with an inline `--i` custom property used by the CSS entrance animation:

| Element | class | `style` |
|---|---|---|
| `h1` | `rise` | `--i:0` |
| `p.lede` | `lede rise` | `--i:1` |
| `form.join` | `join rise` | `--i:2` |
| `p.micro` | `micro rise` | `--i:3` |

In JSX: `style={{ "--i": 0 } as React.CSSProperties}`. Keep them as **numbers without units**.
`.rise` is almost certainly gated on the `.js` class on `<html>`/`<body>` (progressive enhancement: no JS ⇒ no hidden-then-rise). Verify against the CSS; if so, the `.js` class must be set by the same pre-paint inline script that sets `data-theme`.

#### The URL form — exact contract

`<form class="join rise" style="--i:2" data-start novalidate>`

- `data-start` — valueless boolean data attribute, the **JS hook** that wires the form. In JSX: `data-start=""`.
- `novalidate` — native validation is **off on purpose**; all validation and messaging is done in JS into `#msg-top`. In JSX: `noValidate`.
- No `action`, no `method`. The submit handler must `preventDefault()`.

`<input>` attributes, complete and in source order:

| Attribute | Value | Notes |
|---|---|---|
| `id` | `url-top` | referenced by `aria-describedby` wiring below and likely focused by `[data-go]` |
| `name` | `url` | |
| `type` | `text` | **not** `type="url"` — deliberate, so the browser does not reject `your-site.com` |
| `inputmode` | `url` | JSX: `inputMode="url"` |
| `autocomplete` | `url` | JSX: `autoComplete="url"` |
| `autocapitalize` | `none` | JSX: `autoCapitalize="none"` |
| `spellcheck` | `false` | JSX: `spellCheck={false}` |
| `placeholder` | `your-site.com` | |
| `aria-label` | `Website or API address` | there is **no visible `<label>`** |
| `aria-describedby` | `msg-top` | points at the status paragraph |

`<button class="btn btn-f" type="submit">Start monitoring</button>` — inside `.join-row`, after the input.

`<p class="join-msg" id="msg-top" role="status"></p>` — **empty in markup**, sits outside `.join-row` but inside the form. Polite live region; JS writes the validation / progress / success text here. Must render as an empty `<p>` on the server (do not self-close away, do not fill with a placeholder) or the described-by relation and layout reflow change.

### 5.4 `.hv-paper` variant (lines 1352–1362) — verbatim

```html
<!-- Paper: four floating cards, the barcode strip and two oversized words -->
<div class="wrap hv hv-paper" aria-hidden="true">
  <div class="hp-stack">
    <div class="hp-c" style="--r:-5deg;--y:18px;--d:0s"><div><p class="hp-tag h-mono"><i class="h-dot" style="background:var(--t4)"></i>Most monitors</p><b>checkout-api is DOWN</b>HTTP 502. Nothing else.</div></div>
    <div class="hp-c" style="--r:-1.5deg;--y:-6px;--d:-1.5s;z-index:1"><div><p class="hp-tag h-mono"><i class="h-dot" style="background:var(--warn)"></i>Why</p><b>502s began 3 minutes after deploy #482</b>Body, headers and 3 traceroutes attached.</div></div>
    <div class="hp-c" style="--r:2.5deg;--y:8px;--d:-3s;z-index:2"><div><p class="hp-tag h-mono"><i class="h-dot" style="background:var(--down)"></i>Cost</p><span class="h-big" data-cost>$97</span>so far, rising by $200 a minute.</div></div>
    <div class="hp-c" style="--r:5.5deg;--y:26px;--d:-2.2s;z-index:3"><div><p class="hp-tag h-mono"><i class="h-dot"></i>Fix</p><span class="h-btn" data-fix>Roll back #482</span><br>One click. Nothing runs until you approve it.</div></div>
  </div>
  <div class="hp-strip" data-strip></div>
  <div class="hp-words"><p><b>Seconds</b><span>to confirm an outage from three regions.</span></p><p><b>Minutes</b><span>to the cause, the cost and the fix.</span></p></div>
</div>
```

Card-by-card (each `.hp-c` wraps its content in a bare `<div>` — keep that wrapper, the CSS needs it):

| Card | inline style | dot `background` | tag text | `<b>` | trailing text node |
|---|---|---|---|---|---|
| 1 | `--r:-5deg;--y:18px;--d:0s` | `var(--t4)` | `Most monitors` | `checkout-api is DOWN` | `HTTP 502. Nothing else.` |
| 2 | `--r:-1.5deg;--y:-6px;--d:-1.5s;z-index:1` | `var(--warn)` | `Why` | `502s began 3 minutes after deploy #482` | `Body, headers and 3 traceroutes attached.` |
| 3 | `--r:2.5deg;--y:8px;--d:-3s;z-index:2` | `var(--down)` | `Cost` | — (uses `<span class="h-big" data-cost>$97</span>`) | `so far, rising by $200 a minute.` |
| 4 | `--r:5.5deg;--y:26px;--d:-2.2s;z-index:3` | *(none — default)* | `Fix` | — (uses `<span class="h-btn" data-fix>Roll back #482</span>` then `<br>`) | `One click. Nothing runs until you approve it.` |

- Negative `--d` values are **intentional** (animation-delay negatives start the loop mid-cycle). Do not normalise.
- `.hp-tag` always carries `h-mono` as a second class.
- The trailing sentences are **bare text nodes** directly after `</b>` / `</span>` / `<br>` — no wrapping element. Preserve that; the CSS styles the card body text via the parent.
- **Oversized words block**, two `<p>`s, each `<b>` + `<span>`:
  - `<b>Seconds</b><span>to confirm an outage from three regions.</span>`
  - `<b>Minutes</b><span>to the cause, the cost and the fix.</span>`
  - Note there is **no space** between `</b>` and `<span>`; spacing is CSS.

JS-driven elements here:
- `[data-cost]` → `$97` — ticker, overwritten by JS.
- `[data-fix]` → `Roll back #482` — presumably animated/typed by JS.
- `<div class="hp-strip" data-strip></div>` — **empty**; the barcode strip is generated by JS.

### 5.5 `.hv-pixel` variant (lines 1364–1365) — verbatim

```html
<!-- Pixel: the status line under the form -->
<div class="wrap hv hv-pixel" aria-hidden="true"><p class="hp-tick"><i class="h-dot s"></i><span data-tick>checkout-api · 3 of 3 regions passing</span></p></div>
```

- Copy (SSR seed, overwritten by JS): `checkout-api · 3 of 3 regions passing` (U+00B7 middot).
- `[data-tick]` is **JS-driven** — cycles status lines.
- `.h-dot.s` = small variant of the status dot.

### 5.6 `.hv-cloud` variant (lines 1367–1371) — verbatim

```html
<!-- Clouds and glass: the three regions, and the incident -->
<div class="wrap hv hv-cloud" aria-hidden="true">
  <div class="hc" style="--w:300px;--r:-1.5deg;--d:0s"><p class="h-mono">Checked from</p><p class="f1"><i class="h-dot s"></i><b>Singapore</b><span><span class="fine">184 ms</span><span class="bad">502</span></span></p><p><i class="h-dot s"></i><b>Frankfurt</b><span><span class="fine">171 ms</span><span class="bad">502</span></span></p><p><i class="h-dot s"></i><b>Virginia</b><span><span class="fine">203 ms</span><span class="bad">502</span></span></p></div>
  <div class="hc" style="--w:340px;--r:1.5deg;--d:-2.4s"><p class="h-mono">Incident inc_7</p><p class="hq q3"><b>Why</b><span>deploy #482</span></p><p class="hq q4"><b>Cost</b><span data-cost>$97</span></p><p class="hq q5"><b>Fix</b><span data-fix>Roll back #482</span></p></div>
</div>
```

Card 1 — `style="--w:300px;--r:-1.5deg;--d:0s"`:
- Heading `<p class="h-mono">`: `Checked from`
- Three region rows. **Only the first row has class `f1`** (first-row modifier). Each row: `<i class="h-dot s">` + `<b>name</b>` + `<span>` containing **both** a `.fine` and a `.bad` reading, so CSS can cross-fade healthy→failing:

  | Row | class | `<b>` | `.fine` | `.bad` |
  |---|---|---|---|---|
  | 1 | `f1` | `Singapore` | `184 ms` | `502` |
  | 2 | *(none)* | `Frankfurt` | `171 ms` | `502` |
  | 3 | *(none)* | `Virginia` | `203 ms` | `502` |

Card 2 — `style="--w:340px;--r:1.5deg;--d:-2.4s"`:
- Heading `<p class="h-mono">`: `Incident inc_7`
- Three `<p class="hq qN">` rows (note the numbering starts at **q3**, not q1 — do not "fix" it):

  | class | `<b>` | value span |
  |---|---|---|
  | `hq q3` | `Why` | `deploy #482` |
  | `hq q4` | `Cost` | `<span data-cost>$97</span>` — JS-driven |
  | `hq q5` | `Fix` | `<span data-fix>Roll back #482</span>` — JS-driven |

### 5.7 `.hv-poster` variant (lines 1373–1378) — verbatim

```html
<!-- Uptime poster: the number, ninety days of bars, and the label over the bad night -->
<div class="wrap hv hv-poster" aria-hidden="true">
  <div class="hp-n"><b>99.98%</b><span>Ninety days of checkout-api. One bad night, and the reason it happened.</span></div>
  <div class="hp-bars" data-bars></div>
  <p class="hp-note h-mono" data-note>03:01 · deploy #482 · <span data-cost>$97</span> · 6 min 31 s</p>
</div>
```

- Big number: `99.98%`
- Caption: `Ninety days of checkout-api. One bad night, and the reason it happened.`
- `<div class="hp-bars" data-bars></div>` — **empty**; the ninety daily bars are generated by JS.
- `<p class="hp-note h-mono" data-note>` — contains a nested `[data-cost]` span. Full text: `03:01 · deploy #482 · $97 · 6 min 31 s` with U+00B7 middots and real spaces around them, and a space in `6 min 31 s`.
  - **Gotcha:** `data-note` is itself a JS hook *and* contains a `data-cost` hook. If JS rewrites `textContent` of `[data-note]` it will destroy the inner span — check the script before assuming either one is safe to re-render from React state.

`</section>` closes on line 1379, immediately after the poster block (no newline before the closing tag in source: `  </div>\n</section>`).

---

## 6. Complete list of JS-driven elements in this range

Elements that are **empty in markup** and only exist to be filled by script:

| Selector | Location | What JS does |
|---|---|---|
| `p.sr#live[role=status]` | body top, line 1264 | announcement live region |
| `canvas.hx-sky` | `.hx` | aurora drawing; `is-idle` / `is-lit` classes; hosts runtime `.au-spot` |
| `canvas.hx-land` | `.hx` | landscape drawing |
| `canvas.hx-px` | `.hx` | pixel drawing |
| `p.hx-chip > span` | `.hx` | chip label text |
| `p.join-msg#msg-top[role=status]` | hero form | validation / status text |
| `div.hp-strip[data-strip]` | `.hv-paper` | barcode strip generated |
| `div.hp-bars[data-bars]` | `.hv-poster` | 90 day bars generated |

Elements with **seed content that JS replaces or animates**:

| Hook | Occurrences in this range | Seed value |
|---|---|---|
| `[data-cost]` | 4 — `.hv-paper` card 3, `.hv-cloud` card 2 (`q4`), `.hv-poster` note, (inside `[data-note]`) | `$97` |
| `[data-fix]` | 2 — `.hv-paper` card 4, `.hv-cloud` card 2 (`q5`) | `Roll back #482` |
| `[data-tick]` | 1 — `.hv-pixel` | `checkout-api · 3 of 3 regions passing` |
| `[data-note]` | 1 — `.hv-poster` | `03:01 · deploy #482 · $97 · 6 min 31 s` |
| `[data-go]` | 2 — nav CTA, menu-foot CTA | scroll/focus to `#top` form |
| `[data-start]` | 1 — hero `<form>` | form submit handling |
| `#theme` | 1 — nav | theme flip + `aria-label` rewrite |

**Gotcha:** `[data-cost]` appears **four** times. Any JS that uses `querySelector` (singular) will only update the first; the existing script presumably uses `querySelectorAll`. In React, drive all four from one shared state value.

---

## 7. Ancestor-state dependencies to preserve

| Selector hook | Where set | Affects |
|---|---|---|
| `html[data-theme="…"]` | pre-paint inline script + `#theme` button | which of `.t-sun` / `.t-moon` shows; all colour tokens |
| `html[data-hero="…"]` (presumed) | script / inline | which `.hv-*` block is displayed. **UNCLEAR:** exact attribute name and its five values are not visible in this range — confirm in CSS section 19. |
| `.js` on `html`/`body` (presumed) | pre-paint inline script | gates `.rise` entrance animation. **UNCLEAR:** not provable from this range. |
| `details.menu[open]` | native | `.m-open` vs `.m-close`, panel visibility, hamburger→X |
| `.hx-sky.is-idle` | IntersectionObserver | pauses the canvas loop |
| `.hx-sky.is-lit` | pointermove / pointerleave | pointer spotlight |
| `aria-current` on nav links | **not in markup** — runtime only if at all | active-link styling |
| `prefers-reduced-motion` (the `reduce` flag in script) | `matchMedia` | disables the spotlight entirely; expect CSS to disable `.rise`, `.hx-cl` drift and card float too |

---

## 8. Component-boundary recommendation

- **Server components:** the SVG sprite, skip link, `.hero-copy` static text, and all four `.hv-*` blocks' seed markup (they must be in the SSR HTML for layout; only their hooks need client updates).
- **Client components (`"use client"`):**
  - theme toggle button (`#theme`)
  - the whole `.hx` background (three canvases, IntersectionObserver, pointer spotlight, `matchMedia`)
  - the hero `<form data-start>` (preventDefault, validation, writing to `#msg-top`)
  - a small ticker/state provider feeding `[data-cost]`, `[data-fix]`, `[data-tick]`, `[data-note]`, `[data-strip]`, `[data-bars]`
  - any `[data-go]` click handler (can be a single delegated client listener)
- `<details class="menu">` stays uncontrolled/native — no `"use client"` needed for open/close itself.
