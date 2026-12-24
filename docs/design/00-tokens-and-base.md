# 00 — Tokens and Base

Extracted verbatim from two hand-written source files. Every number, colour, easing curve and
string below is literal. Where the two files disagree the difference is called out explicitly.

| Short name used below | File | Lines read |
| --- | --- | --- |
| **A** (marketing homepage) | `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index.html` | 26–162 |
| **B** (app / dashboard page) | `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index-3.html` | 20–133 |

A is the long marketing page ("Tokens and base" + "Layout and shared parts").
B is the app shell ("Tokens and base: the homepage's" + "Shared parts, same shapes as the homepage").
B is deliberately a *reduced, denser* copy of A's base layer: smaller body type, no `.wrap`/`.sec`
section rhythm, and extra app-only primitives (`.kv`, `.seg`, `.tline`, `.ubars`, …).

---

## 1. `<html>` element attributes

**A**

```html
<html lang="en" data-theme="dark" data-hero="pixel">
```

**B**

```html
<html lang="en" data-theme="dark">
```

- `lang="en"` on both.
- `data-theme` is server-rendered as `"dark"` in both files, then immediately re-written by the
  bootstrap script (section 3) before first paint.
- `data-hero="pixel"` exists **only in A**. It is also re-set by A's bootstrap script. The comment
  in A says: `/* this page ships the pixel hero only */`.
- The bootstrap script in A additionally adds the class `js` to `<html>` (`root.classList.add("js")`).
  **B does not add `.js`.**

### Ancestor-state selectors that depend on these

| Selector | Where | Meaning |
| --- | --- | --- |
| `html[data-theme="light"]` | A + B | Entire light token override block. |
| `html[data-theme="light"] .t-sun` | B only | Hides the sun icon when light. |
| `html:not([data-theme="light"]) .t-moon` | B only | Hides the moon icon when not light (i.e. dark). |
| `.js` on `<html>` | A only (set by script) | No selector using `.js` appears inside lines 26–162 of A. UNCLEAR: it must be consumed by CSS later in file A (outside the range read). Treat `.js` as "JavaScript is running" progressive-enhancement hook. |
| `html[data-hero="pixel"]` | A only (set by script) | No selector using `[data-hero]` appears inside lines 26–162. UNCLEAR: consumed later in file A (hero section). |
| `[hidden]{display:none!important}` | B only | Global hard-hide for the `hidden` attribute. A does **not** have this rule in range. |
| `button[aria-pressed="true"]` | B only | `.seg button[aria-pressed="true"]` — selected segment. |

---

## 2. `<head>` — meta, icon, fonts

### 2.1 Meta tags

**A** (verbatim, in DOM order)

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Upcause: uptime monitoring that tells you why it broke</title>
<meta name="description" content="Uptime monitoring that tells you why it broke, what it cost, and how to fix it. Failures are confirmed from three regions, explained in plain language, priced, and fixed with one click.">
<meta name="theme-color" content="#0a0a0a">
<meta name="color-scheme" content="dark light">
```

**B** (verbatim, in DOM order)

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Upcause</title>
<meta name="theme-color" content="#0a0a0a">
<meta name="color-scheme" content="dark light">
```

Differences: B has **no** `<meta name="description">`, and its `<title>` is just `Upcause`.

### 2.2 Favicon (identical byte-for-byte in A and B)

```html
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='12' fill='%230a0a0a'/%3E%3Cg fill='none' stroke-width='6.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M15 24v8a9 9 0 0 0 18 0v-8' stroke='%23f3f3f2'/%3E%3Cpath d='M17 14.5 24 8.5l7 6' stroke='%233dd68c'/%3E%3C/g%3E%3C/svg%3E">
```

Decoded: a 48×48 rounded-rect (`rx=12`) filled `#0a0a0a`; a `U` stroke in `#f3f3f2`
(`M15 24v8a9 9 0 0 0 18 0v-8`) and a chevron/"hat" in `#3dd68c` (`M17 14.5 24 8.5l7 6`);
both `stroke-width="6.5"`, round caps and joins. This is the same mark as `.mark` / `.mark-u` /
`.mark-hat` in B's shared parts.

### 2.3 Google Fonts (exact requests)

Both files first:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

**A** stylesheet link (verbatim, `&amp;` as authored):

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&amp;family=Geist+Mono:wght@100..900&amp;family=Newsreader:ital,opsz,wght@0,6..72,300..600;1,6..72,300..600&amp;display=swap">
```

**B** stylesheet link (verbatim):

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@100..900&amp;family=Geist+Mono:wght@100..900&amp;family=Newsreader:opsz,wght@6..72,300..600&amp;display=swap">
```

| Family | A axes requested | B axes requested |
| --- | --- | --- |
| `Geist` | variable weight `100..900` | variable weight `100..900` |
| `Geist Mono` (`Geist+Mono`) | variable weight `100..900` | variable weight `100..900` |
| `Newsreader` | `ital,opsz,wght` → upright `0,6..72,300..600` **and italic** `1,6..72,300..600` | `opsz,wght` → `6..72,300..600` (**upright only, no italic**) |

Both end with `&display=swap`.
**The only font difference is Newsreader italics: requested in A, not in B.** When unifying, request
A's superset (italics included) so marketing pages keep italic serif.

---

## 3. Theme bootstrap script

Both scripts are inline, synchronous, in `<head>`, **before** the `<style>` block, so they run
before first paint (no flash of wrong theme). Both are browser-only: `localStorage`,
`window.matchMedia`, `document.documentElement`.

### 3.1 A — verbatim

```html
<script>
(function () {
  var THEME = "dark";   /* what a first-time visitor gets: "dark", "light", or "auto" to follow their device */
  var root = document.documentElement, t = THEME;
  try { var saved = localStorage.getItem("upcause-theme"); if (saved === "dark" || saved === "light") t = saved; } catch (e) {}
  if (t === "auto") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  root.setAttribute("data-theme", t);
  root.setAttribute("data-hero", "pixel");   /* this page ships the pixel hero only */
  root.classList.add("js");
})();
</script>
```

### 3.2 B — verbatim

```html
<script>
(function () {
  var THEME = "dark", root = document.documentElement, t = THEME;   /* same key as the homepage, so the choice carries over */
  try { var saved = localStorage.getItem("upcause-theme"); if (saved === "dark" || saved === "light") t = saved; } catch (e) {}
  if (t === "auto") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  root.setAttribute("data-theme", t);
})();
</script>
```

### 3.3 What it does, exactly

1. `THEME` is the **author-chosen default for a first-time visitor**. Allowed literal values per the
   comment: `"dark"`, `"light"`, `"auto"`. Both files currently ship `"dark"`.
2. Reads `localStorage.getItem("upcause-theme")` inside `try/catch` (so Safari private mode /
   blocked storage cannot break the page — the `catch (e) {}` is intentionally empty).
   **The localStorage key is exactly `upcause-theme`, shared across both pages.**
3. The stored value is honoured **only** if it is exactly `"dark"` or `"light"`. Anything else
   (including a stored `"auto"`) is ignored and the default stands.
4. If the effective value is `"auto"`, it resolves via
   `window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"`.
   Note the test is for **light**, with dark as the fallback — so no-matchMedia ⇒ dark.
   Because `THEME` is `"dark"` and only `"dark"`/`"light"` can come from storage, this branch is
   currently dead code; it exists so flipping `THEME` to `"auto"` is a one-word change.
5. `root.setAttribute("data-theme", t)` — the single switch every light-theme selector keys off.
6. **A only:** `root.setAttribute("data-hero", "pixel")`.
7. **A only:** `root.classList.add("js")`.

**Porting:** in Next.js 16 this must be a `<Script strategy="beforeInteractive">` or a raw
`<script dangerouslySetInnerHTML>` inside `app/layout.tsx`'s `<head>`, NOT a `useEffect` — a
`useEffect` runs after paint and reintroduces the flash. Reading `localStorage`/`matchMedia` during
render would also break SSR hydration. Any theme **toggle** UI (B's `.theme` button) is a client
component that writes the same `upcause-theme` key and flips `data-theme` on `document.documentElement`.

---

## 4. CSS custom properties

### 4.1 Comment headers (authors' own explanation — keep as docs)

**A:**

```
/* ===== 1. Tokens and base =====
   Four surfaces, from back to front: --bg (the page), --card (a section card), --tile (a product
   screen) and --float (something lying on top). --well is the quiet area of a card that holds a
   screen. --ink is the hairline and overlay colour (white on dark, near-black on light).
   --upc, --warnc and --downc are the status colours as bare numbers, for use at any opacity. */
```

**B:**

```
/* ===== 1. Tokens and base: the homepage's =====
   --bgc is the page colour as bare numbers (for the glass top bar). --hl is the light a card
   catches along its top edge, and --lift a soft light behind the top of the page. */
```

### 4.2 Table 1 — themed tokens (declared on `:root`, overridden in `html[data-theme="light"]`)

Declaration order below follows file A. "In" column: **A+B** = identical in both files;
**A only** / **B only** = present in just that file.

| Token | Dark value (`:root`) | Light value (`html[data-theme="light"]`) | In | What it is for |
| --- | --- | --- | --- | --- |
| *(pseudo)* `color-scheme` | `dark` (set on `html{}`) | `light` (first decl inside the light block) | A+B | UA form-control / scrollbar rendering. |
| `--bg` | `#0a0a0a` | `#f5f5f4` | A+B | Page background, surface 0 (backmost). |
| `--card` | `#101010` | `#fafaf9` | A+B | A section card surface. |
| `--well` | `#0c0c0c` | `#f0f0ee` | A+B | The quiet area of a card that holds a screen. |
| `--tile` | `#171717` | `#fff` | A+B | A product screen surface. |
| `--float` | `#1d1d1d` | `#fff` | A+B | Something lying on top (popovers, floating cards). |
| `--s3` | `#1e1e1e` | `#ebebe8` | A+B | Step-3 fill: chips, code, hover backgrounds. |
| `--s4` | `#292929` | `#dfdfdc` | A+B | Step-4 fill: tags, bars, avatars. |
| `--ol` | `#1f1f1f` | `#e4e4e1` | A+B | Hairline outline (cards). |
| `--ol2` | `#343434` | `#c9c9c5` | A+B | Stronger outline (inputs, outlined buttons, spinner track). |
| `--t1` | `#f3f3f2` | `#111110` | A+B | Primary text / headings / strongest ink. |
| `--t2` | `#c9c9c7` | `#333331` | A+B | Body text (`body` colour). |
| `--t3` | `#9b9b98` | `#5b5b58` | A+B | Secondary text (`.lede`, `.note`). |
| `--t4` | `#878784` | `#686865` | A+B | Tertiary / label text (`.lab`, `.micro`, placeholders, `dt`). |
| `--up` | `#3dd68c` | `#0a7341` | A+B | Status: up / ok / success (green). |
| `--warn` | `#ffc53d` | `#946000` | A+B | Status: degraded / warning (amber). |
| `--down` | `#ff6369` | `#c0272f` | A+B | Status: down / error (red). |
| `--upc` | `61,214,140` | `10,115,65` | A+B | `--up` as bare RGB numbers, for `rgba(var(--upc),α)`. |
| `--warnc` | `255,197,61` | `148,96,0` | A+B | `--warn` as bare RGB numbers. |
| `--downc` | `255,99,105` | `192,39,47` | A+B | `--down` as bare RGB numbers. |
| `--ink` | `255,255,255` | `17,17,16` | A+B | Hairline / overlay colour as bare RGB numbers (white on dark, near-black on light). |
| `--bgc` | `10,10,10` | `245,245,244` | **B only** | `--bg` as bare numbers — used for the translucent "glass" top bar. |
| `--hl` | `rgba(255,255,255,.05)` | `rgba(255,255,255,.9)` | **B only** | The light a card catches along its top edge (`.box` uses `inset 0 1px 0 var(--hl)`). |
| `--lift` | `rgba(255,255,255,.04)` | `rgba(255,255,255,.8)` | **B only** | Soft light behind the top of the page (B's `body` radial-gradient). |
| `--tile-sh` | `0 0 0 1px rgba(255,255,255,.07)` | `0 0 0 1px rgba(17,17,16,.09),0 1px 2px rgba(17,17,16,.04)` | A+B | Tile elevation: hairline ring (dark) / ring + 1px drop (light). |
| `--float-sh` | `0 0 0 1px rgba(255,255,255,.1),0 16px 36px -14px rgba(0,0,0,.9)` | `0 0 0 1px rgba(17,17,16,.1),0 14px 30px -14px rgba(17,17,16,.28)` | A+B | Floating element elevation. |
| `--bf` | `#f3f3f2` | `#111110` | A+B | Filled-button background. |
| `--bf-t` | `#0a0a0a` | `#fff` | A+B | Filled-button text. |
| `--bf-h` | `#fff` | `#2e2e2c` | A+B | Filled-button hover background. |
| `--ph-sh` | `rgba(0,0,0,.8)` | `rgba(17,17,16,.45)` | **A only** | UNCLEAR: not referenced anywhere in A lines 26–162. Name suggests "phone shadow" (device mock-up drop shadow) — used later in file A. |
| `--glow-band` | `linear-gradient(115deg,#071510 0%,#0a3d29 30%,#0f6b49 56%,#1fa766 80%,#9cf06a 100%)` | `linear-gradient(115deg,#f4fbf7 0%,#dff7e8 34%,#b9f0cd 62%,#7fe3a8 84%,#3dd68c 100%)` | **A only** | Decorative green gradient band. Note the light version has **different colour stops AND different stop positions** (0/34/62/84/100 vs 0/30/56/80/100). Not referenced in the range read — used later in file A. |
| `--endc` | `61,214,140` | `31,167,102` | **A only** | Bare RGB for the end of the glow band. Dark value equals `--upc`; light value does **not** equal light `--upc` (`10,115,65`) — it is the band's `#1fa766` end stop. |

### 4.3 Table 2 — static tokens (declared once on `:root`, **not** overridden by theme)

| Token | Value (both themes) | In | What it is for |
| --- | --- | --- | --- |
| `--r1` | `6px` | A+B | Radius 1 — chips. |
| `--r2` | `8px` | A+B | Radius 2 — small buttons, icon buttons, notes, skip link, segmented buttons. |
| `--r3` | `10px` | A+B | Radius 3 — buttons, tiles, inputs. |
| `--r4` | `14px` | A+B | Radius 4 — cards (`.box`). |
| `--serif` | `"Newsreader","Iowan Old Style","Palatino Linotype",Georgia,serif` | A+B | Display serif for `h1`/`h2`. |
| `--sans` | `"Geist","Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif` | A+B | UI/body sans. Set on `body`. |
| `--mono` | `"Geist Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace` | A+B | Numeric/code mono. |
| `--ios` | `-apple-system,BlinkMacSystemFont,"SF Pro Text","Geist","Segoe UI",Roboto,sans-serif` | **A only** | A deliberately *native-iOS-looking* stack, for the phone mock-up UI so it reads as a real device. Not referenced in A lines 26–162 — used later in file A. |
| `--ease` | `cubic-bezier(.23,1,.32,1)` | A+B | The single project easing curve ("ease-out-quint"-ish). Used by `.btn` transform transition and `.mark-hat`. |

> Every font stack above is reproduced **verbatim**, including quoting and ordering. Do not
> normalise `"Geist Mono"` to `Geist Mono` or drop `Arial` — fallback metrics were chosen.

### 4.4 Token deltas, at a glance

- Only in **A**: `--ph-sh`, `--glow-band`, `--endc`, `--ios`.
- Only in **B**: `--bgc`, `--hl`, `--lift`.
- Everything else is byte-identical between the two files (A formats one token per line in groups,
  B packs several per line; values match).
- **Implication:** a single shared token file is safe. Ship the union of all tokens globally.

---

## 5. Base / reset CSS

### 5.1 Identical in A and B

```css
*,*::before,*::after{box-sizing:border-box}

h1,h2,h3,p,ul,ol,dl,dd,figure,pre{margin:0}
ul,ol{padding:0;list-style:none}
svg{display:block}
::selection{background:var(--t1);color:var(--bg)}
```

`::selection` inverts: ink becomes background, page colour becomes the text.

### 5.2 `html` and `body` — different per file

**A**

```css
html{background:var(--bg);color-scheme:dark;scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--t2);font-family:var(--sans);font-size:16px;line-height:1.6;overflow-x:clip;-webkit-font-smoothing:antialiased}
```

**B**

```css
html{background:var(--bg);color-scheme:dark;-webkit-text-size-adjust:100%}
body{margin:0;background:radial-gradient(70% 46% at 58% -8%,var(--lift),transparent 70%) fixed,var(--bg);color:var(--t2);font-family:var(--sans);font-size:14px;line-height:1.55;-webkit-font-smoothing:antialiased}
```

Differences:

| | A | B |
| --- | --- | --- |
| `scroll-behavior:smooth` | yes | **no** |
| base `font-size` | `16px` | `14px` |
| `line-height` | `1.6` | `1.55` |
| `overflow-x:clip` | yes | **no** |
| `body` background | flat `var(--bg)` | `radial-gradient(70% 46% at 58% -8%,var(--lift),transparent 70%) fixed` layered over `var(--bg)` |

Note `color-scheme:dark` is hard-coded on `html` in both; the light block re-declares
`color-scheme:light` via `html[data-theme="light"]`, which wins by specificity.
`font-size:14px` on B's body is the reason every app component's px sizes look small —
do **not** normalise it to 16px.

### 5.3 Links, form controls, hidden, focus

**A**

```css
a{color:inherit}
button,input{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--t1);outline-offset:3px}
```

**B**

```css
a{color:inherit;text-underline-offset:3px}
button,input,select,textarea{font:inherit;color:inherit}
[hidden]{display:none!important}
:focus-visible{outline:2px solid var(--t1);outline-offset:2px}
```

Differences: B adds `text-underline-offset:3px` on `a`, extends the font-inherit reset to
`select`/`textarea`, adds the global `[hidden]` hard-hide, and uses `outline-offset:2px`
(A uses `3px`). The `[hidden]` rule matters: B toggles UI with the `hidden` attribute.

### 5.4 Typography

**A**

```css
h1,h2{font-family:var(--serif);font-weight:400;color:var(--t1);text-wrap:balance}
h1{font-size:clamp(2.5rem,5.2vw,4.4rem);line-height:1.03;letter-spacing:-.028em}
h2{font-size:clamp(2rem,3.6vw,3.1rem);line-height:1.07;letter-spacing:-.022em}
h3{font-size:1.2rem;line-height:1.3;letter-spacing:-.015em;font-weight:500;color:var(--t1)}
.lab{font-size:13px;line-height:1.4;color:var(--t4)}
.lede{font-size:clamp(1.05rem,1.35vw,1.18rem);line-height:1.55;color:var(--t3);text-wrap:pretty}
.mono{font-family:var(--mono);font-size:.92em}
.ok{color:var(--up)} .bad{color:var(--down)} .warn{color:var(--warn)}
```

**B**

```css
h1{font-family:var(--serif);font-weight:400;color:var(--t1);font-size:clamp(1.75rem,2.6vw,2.3rem);line-height:1.1;letter-spacing:-.022em;text-wrap:balance}
h2{font-size:15px;font-weight:500;color:var(--t1);letter-spacing:-.01em}
h3{margin:14px 0 8px;font-size:13px;font-weight:500;color:var(--t1)}
.lab{font-size:12.5px;line-height:1.4;color:var(--t4)}
.lede{font-size:15.5px;line-height:1.55;color:var(--t3);text-wrap:pretty}
.lede2{margin-bottom:16px;font-size:14.5px;color:var(--t2)}
.micro{font-size:13px;color:var(--t4)} .micro a{color:var(--t2)}
.mono{font-family:var(--mono);font-size:.92em}
.ok{color:var(--up)} .bad{color:var(--down)} .warn{color:var(--warn)}
```

Type differences that MUST be preserved (they are not accidental):

- **A** `h1`/`h2` are both **serif 400**, fluid-clamped display sizes. **B** only `h1` is serif;
  B's `h2` is a **15px / 500 sans label**, and B's `h3` is **13px / 500 sans with `margin:14px 0 8px`**
  (B's `h3` therefore *overrides* the `h1,h2,h3{margin:0}` reset above it).
- A's `h3` has no margin and is `1.2rem/1.3`, weight 500.
- `.lab`: 13px (A) vs 12.5px (B). `.lede`: clamped (A) vs fixed 15.5px (B).
- `.lede2` and `.micro` / `.micro a` exist **only in B**.
- `.mono`, `.ok`, `.bad`, `.warn` are byte-identical in both.

### 5.5 Screen-reader + skip link (A only)

```css
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.skip{position:absolute;left:12px;top:-60px;z-index:70;padding:8px 14px;border-radius:var(--r2);background:var(--t1);color:var(--bg);font-size:14px;text-decoration:none}
.skip:focus{top:10px}
```

`.sr` and `.skip` do **not** appear in B lines 20–133. UNCLEAR: whether B has a skip link later in
the file. The rebuilt app should use A's `.sr`/`.skip` globally regardless.
`.skip` slides from `top:-60px` to `top:10px` on `:focus` (note: `:focus`, not `:focus-visible` —
keep it as `:focus` so keyboard focus always reveals it).

### 5.6 Inline code

**A**

```css
:not(pre)>code{padding:1px 5px;border-radius:4px;background:var(--s3);font:.88em var(--mono);color:var(--t1)}
```

**B**

```css
code{padding:1px 5px;border-radius:4px;background:var(--s3);font:.88em var(--mono);color:var(--t1);word-break:break-all}
```

Differences: A scopes to code **not** inside `pre`; B styles all `code` and adds
`word-break:break-all` (B shows long URLs/IDs). Note `4px` is a hard-coded radius, **not** a token.
Note also the `font:` shorthand resets `font-weight`/`font-style` to normal and `line-height` to
`normal` — keep the shorthand, don't expand it to longhands.

---

## 6. Shared layout primitives

### 6.1 Section 2 of A — "Layout and shared parts"

```css
/* ===== 2. Layout and shared parts ===== */
.wrap{width:min(100% - 40px,1160px);margin-inline:auto}
.sec{--pad:clamp(96px,12vw,160px);padding-top:var(--pad)}   /* --pad also places the section rule (section 18) */
.sec.first{--pad:clamp(48px,6vw,80px)}   /* tight handoff from hero — no decorative gap */
/* A section heading: the title on the left, its supporting line on the right, bottoms aligned */
.head{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:14px clamp(32px,6vw,80px);align-items:end}
.head h2{max-width:14em}
.head .lede{max-width:32em}
.body{margin-top:clamp(36px,5vw,60px)}
/* A box is a section card. A tile is a product screen. Both are flat: one colour and a hairline. */
.box{position:relative;border:1px solid var(--ol);border-radius:var(--r4);background:var(--card)}
.tile{border-radius:var(--r3);background:var(--tile);box-shadow:var(--tile-sh)}
.chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 8px;border-radius:var(--r1);background:var(--s3);box-shadow:inset 0 0 0 1px rgba(var(--ink),.06);font-size:12px;font-weight:400;letter-spacing:0;color:var(--t2);white-space:nowrap}
.tag{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;background:var(--s4);font-size:12px;font-weight:500;color:var(--t1);white-space:nowrap}
.tag i{width:6px;height:6px;border-radius:50%;background:currentColor}
.tag.ok{color:var(--up);background:rgba(var(--upc),.12)} .tag.warn{color:var(--warn);background:rgba(var(--warnc),.12)} .tag.bad{color:var(--down);background:rgba(var(--downc),.14)}
.tag .spin{width:10px;height:10px}
/* Icons: plain glyphs from the sprite, or a real logo file once it has loaded */
.ic{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ic.solid{fill:currentColor}
.ic.logo{width:22px;height:22px;object-fit:contain}
.chip .ic{width:13px;height:13px}
.chip .ic.logo{width:14px;height:14px}
.ticks{display:grid;gap:10px;margin-top:20px}
.ticks li{position:relative;padding-left:26px;font-size:15px;color:var(--t2)}
.ticks li::before{content:"";position:absolute;left:3px;top:.42em;width:10px;height:6px;border:solid var(--up);border-width:0 0 2px 2px;transform:rotate(-45deg)}
.spin{flex:none;width:14px;height:14px;border:1.5px solid var(--ol2);border-top-color:var(--t1);border-radius:50%;animation:turn .7s linear infinite}
/* Buttons: one solid, one outlined */
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 18px;border:0;border-radius:var(--r3);font-size:14px;font-weight:500;line-height:1;text-decoration:none;white-space:nowrap;cursor:pointer;transition:transform .16s var(--ease),background-color .2s}
.btn:active{transform:scale(.97)}
.btn:disabled{opacity:.75;cursor:default}
.btn-f{background:var(--bf);color:var(--bf-t)}
.btn-f:hover{background:var(--bf-h)}
.btn-t{background:transparent;color:var(--t1);box-shadow:inset 0 0 0 1px var(--ol2)}
.btn-t:hover{background:var(--s3)}
.btn-s{height:32px;padding:0 12px;border-radius:var(--r2);font-size:13px}
.btn .ic{width:15px;height:15px}
.fake{pointer-events:none}   /* a picture of a button, not a control */
/* The URL field */
.join{width:min(100%,480px)}
.join-row{display:flex;flex-wrap:wrap;gap:8px}
.join input{flex:1 1 200px;min-width:0;height:48px;padding:0 14px;border:1px solid var(--ol2);border-radius:var(--r3);outline:0;background:var(--tile);color:var(--t1);font-size:16px;transition:border-color .2s,box-shadow .2s}
.join input::placeholder{color:var(--t4)}
.join input:focus{border-color:var(--t1);box-shadow:0 0 0 3px rgba(var(--ink),.12)}
.join .btn{height:48px;padding:0 20px;font-size:15px}
.join-msg{min-height:20px;margin-top:8px;font-size:13.5px;color:var(--t3);text-align:center}
.join-msg.err{color:var(--down)}
```

Notes on A's section 2:

- `.wrap` = `width:min(100% - 40px,1160px)` → max content width **1160px**, with a 20px gutter each
  side below that. `margin-inline:auto`.
- `.sec` sets a **local custom property** `--pad` and uses it for `padding-top`. The comment says
  `--pad` also positions the section rule defined later ("section 18") — so `--pad` must stay a
  custom property on `.sec`, not be inlined into `padding-top`.
- `.sec.first` lowers `--pad` to `clamp(48px,6vw,80px)` for the hero handoff.
- `.head` is a 2-column grid, `1.15fr / 0.85fr`, row-gap `14px`, column-gap `clamp(32px,6vw,80px)`,
  `align-items:end` (bottoms aligned). `.head h2{max-width:14em}`, `.head .lede{max-width:32em}`.
  UNCLEAR: no responsive collapse for `.head` appears in lines 26–162 — presumably a media query
  later in file A collapses it to one column.
- `.body` (class, not the element) is just `margin-top:clamp(36px,5vw,60px)`. **Naming hazard:** this
  is a class selector `.body`, colliding conceptually with the `body` element rule above it.
- `.spin` uses `animation:turn .7s linear infinite`. **The `@keyframes turn` is NOT in either range
  read** — it is defined later in both files. Implementer must define
  `@keyframes turn{to{transform:rotate(360deg)}}` (UNCLEAR: exact authored keyframe; verify against
  the source before shipping).
- `.ticks li::before` is a CSS checkmark: a 10×6 box with only the bottom+left borders
  (`border-width:0 0 2px 2px`) in `var(--up)`, rotated `-45deg`, positioned `left:3px;top:.42em`.
- `.fake{pointer-events:none}` marks a button that is only a picture.

### 6.2 Section 2 of B — "Shared parts, same shapes as the homepage"

```css
/* ===== 2. Shared parts, same shapes as the homepage ===== */
.box{position:relative;border:1px solid var(--ol);border-radius:var(--r4);background:var(--card);box-shadow:inset 0 1px 0 var(--hl)}
.tile{border-radius:var(--r3);background:var(--tile);box-shadow:var(--tile-sh)}
.chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 8px;border:0;border-radius:var(--r1);background:var(--s3);box-shadow:inset 0 0 0 1px rgba(var(--ink),.06);font-size:12px;color:var(--t2);white-space:nowrap}
button.chip{height:30px;cursor:pointer} button.chip:hover{color:var(--t1);background:var(--s4)}
.tag{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:999px;background:var(--s4);font-size:12px;font-weight:500;color:var(--t1);white-space:nowrap}
.tag i{width:6px;height:6px;border-radius:50%;background:currentColor}
.tag.ok{color:var(--up);background:rgba(var(--upc),.12)} .tag.warn{color:var(--warn);background:rgba(var(--warnc),.12)} .tag.bad{color:var(--down);background:rgba(var(--downc),.14)}
.ic{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ic.solid{fill:currentColor} .chip .ic{width:13px;height:13px} .btn .ic{width:15px;height:15px}
.spin{flex:none;width:14px;height:14px;border:1.5px solid var(--ol2);border-top-color:var(--t1);border-radius:50%;animation:turn .7s linear infinite}
.btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 18px;border:0;border-radius:var(--r3);font-size:14px;font-weight:500;line-height:1;text-decoration:none;white-space:nowrap;cursor:pointer;transition:transform .16s var(--ease),background-color .2s}
.btn:active{transform:scale(.97)}
.btn-f{background:var(--bf);color:var(--bf-t)} .btn-f:hover{background:var(--bf-h)}
.btn-t{background:transparent;color:var(--t1);box-shadow:inset 0 0 0 1px var(--ol2)} .btn-t:hover{background:var(--s3)}
.btn-d{background:transparent;color:var(--down);box-shadow:inset 0 0 0 1px rgba(var(--downc),.4)} .btn-d:hover{background:rgba(var(--downc),.1)}
.btn-s{height:32px;padding:0 12px;border-radius:var(--r2);font-size:13px}
.brand{display:inline-flex;align-items:center;gap:9px;color:var(--t1);text-decoration:none}
.mark{position:relative;flex:none;width:20px;height:30px}
.mark svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-width:6;stroke-linecap:round;stroke-linejoin:round;overflow:visible}
.mark-u{stroke:var(--t1)} .mark-hat{stroke:var(--up);transition:transform .2s var(--ease)} .brand:hover .mark-hat{transform:translateY(-9%)}
.word{font-size:17px;font-weight:600;letter-spacing:-.025em}
.theme,.iconb,.x{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:0;border-radius:var(--r2);background:transparent;color:var(--t1);cursor:pointer}
.theme{box-shadow:inset 0 0 0 1px var(--ol2)} .theme:hover,.iconb:hover,.x:hover{background:var(--s3)} .theme .ic,.x .ic{width:16px;height:16px}
html[data-theme="light"] .t-sun,html:not([data-theme="light"]) .t-moon{display:none}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px} .sb{justify-content:space-between}
.stack{display:grid;gap:16px;align-content:start}
.note{padding:10px 12px;border-radius:var(--r2);background:rgba(var(--ink),.05);font-size:13px;color:var(--t3)}
.note.bad{background:rgba(var(--downc),.08);box-shadow:inset 0 0 0 1px rgba(var(--downc),.22);color:var(--t2)}
.dot{display:inline-block;flex:none;width:9px;height:9px;border-radius:50%;background:var(--t4)}
.dot.ok{background:var(--up)} .dot.bad{background:var(--down)} .dot.warn{background:var(--warn)}
.who{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%;background:var(--s4);font:500 10.5px var(--mono);color:var(--t1)}
.kv>div{display:flex;justify-content:space-between;gap:16px;padding:9px 0;border-top:1px solid rgba(var(--ink),.09)}
.kv>div:first-child{border-top:0;padding-top:0}
.kv dt{flex:none;color:var(--t4)} .kv dd{color:var(--t1);text-align:right;font-variant-numeric:tabular-nums}
.bar{height:6px;margin:8px 0 2px;border-radius:3px;background:var(--s4);overflow:hidden} .bar i{display:block;width:var(--w);height:100%;border-radius:3px;background:var(--t1)}
.seg{display:flex;flex-wrap:wrap;gap:6px}
.seg button{height:30px;padding:0 12px;border:0;border-radius:var(--r2);background:var(--s3);color:var(--t3);font-size:12.5px;cursor:pointer;transition:background-color .2s,color .2s}
.seg button:hover{color:var(--t1)} .seg button[aria-pressed="true"]{background:var(--t1);color:var(--bg)}
.tline{display:grid}
.tline li{position:relative;display:grid;grid-template-columns:70px minmax(0,1fr);gap:12px;padding:11px 0 11px 18px}
.tline li+li{border-top:1px solid rgba(var(--ink),.09)}
.tline li::before{content:"";position:absolute;left:0;top:17px;width:7px;height:7px;border-radius:50%;background:var(--up)}
.tline li.late::before{background:var(--warn)} .tline li.quiet::before{background:var(--ol2)} .tline li.bad::before{background:var(--down)}
.tline time{padding-top:2px;font:12px var(--mono);color:var(--t4)} .tline b{display:block;font-weight:500;color:var(--t1)}
.ubars{display:grid;grid-template-columns:repeat(90,minmax(0,1fr));gap:2px;height:28px}
.ubars i{border-radius:1px;background:var(--s4)} .ubars i.ok{background:var(--up);opacity:.85} .ubars i.part{background:var(--warn)} .ubars i.bad{background:var(--down)}
```

Notes on B's section 2:

- `.mark` is the Upcause logo lockup: a 20×30 box holding two absolutely-positioned SVGs —
  `.mark-u` stroked `var(--t1)`, `.mark-hat` stroked `var(--up)` with
  `transition:transform .2s var(--ease)`; on `.brand:hover` the hat lifts `translateY(-9%)`.
  `stroke-width:6`, round caps/joins, `overflow:visible` so the stroke is not clipped.
- `.word` is the "Upcause" wordmark: 17px / 600 / `letter-spacing:-.025em`.
- The theme toggle icon swap is **pure CSS off the ancestor attribute**:
  `html[data-theme="light"] .t-sun,html:not([data-theme="light"]) .t-moon{display:none}`
  — i.e. in light mode you see the moon, in dark mode you see the sun. Both icons are always in the
  DOM; only one is displayed. (Note `:not([data-theme="light"])` rather than `[data-theme="dark"]`,
  so an unset/invalid attribute still shows the dark-mode icon.)
- `.bar i` reads a per-instance custom property `--w` for its width — set inline via
  `style="--w:72%"` (browser-safe; no JS needed, but the value is data-driven).
- `.ubars` is a fixed **90-column** grid (90 days of uptime), `gap:2px`, `height:28px`.
  Column count is hard-coded in CSS: `repeat(90,minmax(0,1fr))`.
- `.tline li` is a 2-column grid `70px minmax(0,1fr)` with a status dot drawn as `::before` at
  `left:0;top:17px`; state classes `.late` (warn), `.quiet` (`--ol2`), `.bad` (down).
- `.kv` is a `<dl>`-style key/value list; `dd` uses `font-variant-numeric:tabular-nums`.
- `.seg button[aria-pressed="true"]` — the **aria attribute is the styling hook**; the component
  must set `aria-pressed`, not a class.

### 6.3 Where A and B differ on the *same* selector

| Selector | A | B | Resolution |
| --- | --- | --- | --- |
| `.box` | no shadow | adds `box-shadow:inset 0 1px 0 var(--hl)` (top-edge highlight) | Needs a variant. Keep the base flat (A) and add a `--hl` top-light modifier for app surfaces, or ship `--hl` globally and accept the highlight everywhere. UNCLEAR which is intended; they are visually different. |
| `.chip` | has `font-weight:400;letter-spacing:0`, **no** `border:0` | has `border:0`, **no** `font-weight`/`letter-spacing` | Union is safe: `border:0;font-weight:400;letter-spacing:0`. |
| `button.chip` | absent | `height:30px;cursor:pointer` + hover `color:var(--t1);background:var(--s4)` | Add as an interactive chip variant. |
| `.btn` | adds `.btn:disabled{opacity:.75;cursor:default}` | no disabled rule | Keep A's disabled rule globally. |
| `.btn-d` | absent | destructive outlined button | Add; B-only variant. |
| `.tag .spin{width:10px;height:10px}` | present | absent | Keep A's rule. |
| `.ic.logo` / `.chip .ic.logo` | present (`22px`/`14px`, `object-fit:contain`) | absent | A-only (third-party logo images in the marketing page). |
| `.fake` | present | absent | A-only. |
| `.ticks` | present | absent | A-only. |
| `.wrap`, `.sec`, `.sec.first`, `.head`, `.head h2`, `.head .lede`, `.body` | present | absent | A-only — the marketing page's section rhythm. B's app shell has its own layout (outside the range read). |
| `.join*` (field + message) | present | absent | A-only. |
| `.row/.sb/.stack/.note/.dot/.who/.kv/.bar/.seg/.tline/.ubars/.brand/.mark/.word/.theme/.iconb/.x` | absent | present | B-only app primitives. |
| `.tile`, `.tag`, `.tag i`, `.tag.ok/.warn/.bad`, `.ic`, `.ic.solid`, `.chip .ic`, `.btn .ic`, `.spin`, `.btn`, `.btn:active`, `.btn-f(+hover)`, `.btn-t(+hover)`, `.btn-s` | — | — | **Byte-identical in both files.** These are the true shared primitives. |

---

## 7. Copy / user-visible strings in this range

Only two user-visible strings appear in the ranges read (both are `<head>` metadata, not body copy):

1. A `<title>`: `Upcause: uptime monitoring that tells you why it broke`
2. A `<meta name="description">`: `Uptime monitoring that tells you why it broke, what it cost, and how to fix it. Failures are confirmed from three regions, explained in plain language, priced, and fixed with one click.`
3. B `<title>`: `Upcause`

No `aria-label` / visible text nodes occur in these ranges. The one aria hook referenced by CSS is
`aria-pressed="true"` on `.seg button` (B).

---

## 8. Browser-only / client-component call-outs

| Thing | Where | Why it is client-only |
| --- | --- | --- |
| `localStorage.getItem("upcause-theme")` | both bootstrap scripts | No `localStorage` on the server. Must be in an inline pre-hydration script, inside `try/catch`. |
| `window.matchMedia("(prefers-color-scheme: light)")` | both bootstrap scripts | Browser API; guarded with `window.matchMedia &&`. |
| `document.documentElement.setAttribute("data-theme" / "data-hero")` | both | DOM mutation before paint. |
| `document.documentElement.classList.add("js")` | A only | Progressive-enhancement flag; CSS that depends on `.js` must assume the no-JS state by default. |
| Theme toggle button `.theme` + `.t-sun`/`.t-moon` | B | Must be a `"use client"` component that writes `upcause-theme` and flips `data-theme`. |
| `.bar i { width: var(--w) }` | B | `--w` is supplied per-instance (inline style); fine in a server component if the value is known server-side. |
| `@keyframes turn` (`.spin`) | both | Pure CSS, **not** in the range read — must be ported from elsewhere in the source. |
| `scroll-behavior:smooth` (A) | A `html` | Pure CSS; no JS needed. Consider a `prefers-reduced-motion` guard — UNCLEAR: none exists in the range read. |

There is **no** `IntersectionObserver`, `Date.now`, or `canvas` usage in the ranges read.

---

## 9. Porting notes (Next.js 16 + React 19 + CSS Modules)

**Global stylesheet (`app/globals.css`, imported once in `app/layout.tsx`):**

- The whole `:root` token block and the `html[data-theme="light"]` override block (ship the
  **union** of A's and B's tokens — `--ph-sh`, `--glow-band`, `--endc`, `--ios`, `--bgc`, `--hl`,
  `--lift` included).
- The reset: `*,*::before,*::after`, `html`, `body`, heading/list/`a`/`button,input,select,textarea`/
  `svg` margin+appearance resets, `[hidden]`, `::selection`, `:focus-visible`.
- `.sr`, `.skip`, `.skip:focus` (accessibility utilities used by many components).
- `:not(pre)>code` inline-code styling.
- `@keyframes turn` (once, globally — the `.spin` animation name is referenced from two places).
- **Conflict to resolve first:** A and B disagree on `body` font-size/line-height, `h1/h2/h3`,
  `.lab`, `.lede`, `:focus-visible` offset and the `code` selector. Do **not** merge these blindly.
  Recommended: put A's values in the global sheet (marketing is the public surface) and scope B's
  denser app typography under a body/route-group class (e.g. `body.app { font-size:14px;
  line-height:1.55; }` plus app-scoped `h2`/`h3`/`.lab`/`.lede` rules), or put B's base in the
  `app/(app)` route group's own layout stylesheet. B's `body` radial-gradient (`--lift`) and B's
  `scroll-behavior`-less `html` belong to the app shell, not the marketing page.

**Tailwind v4 `@theme` block (so they become utilities):**

- Colours: `--bg --card --well --tile --float --s3 --s4 --ol --ol2 --t1 --t2 --t3 --t4 --up --warn
  --down --bf --bf-t --bf-h` → map as `--color-*` so `bg-card`, `text-t3`, `border-ol` etc. exist.
- Radii: `--r1 --r2 --r3 --r4` → `--radius-*` (`rounded-r3`).
- Fonts: `--serif --sans --mono --ios` → `--font-*` (`font-sans`, `font-serif`, `font-mono`, `font-ios`).
- Easing: `--ease` → `--ease-*` (`ease-brand`).
- Shadows: `--tile-sh --float-sh` → `--shadow-*`.
- **Keep as raw custom properties (NOT `@theme`)**, because they are bare RGB number triples or
  gradients consumed inside `rgba()`/`background`: `--upc --warnc --downc --ink --bgc --endc
  --hl --lift --ph-sh --glow-band`. Tailwind cannot generate sane utilities from `61,214,140`.
  Every `rgba(var(--ink),.06)` style usage must stay hand-written CSS.
- Because the light theme is an **attribute** override (`html[data-theme="light"]`), not a media
  query, configure Tailwind's dark variant accordingly (custom variant on `[data-theme="dark"]` /
  `[data-theme="light"]`) — do not use `prefers-color-scheme`.

**Component-scoped CSS Modules:**

- A's layout primitives `.wrap`, `.sec`, `.sec.first`, `.head`, `.head h2`, `.head .lede`, `.body`
  → a `Section` / `SectionHead` component. Keep `--pad` as a declared custom property on `.sec`
  (a later rule positions the section divider from it).
- Shared atoms, each its own module + variant prop: `Box` (`.box`), `Tile` (`.tile`),
  `Chip` (`.chip`, `button.chip`), `Tag` (`.tag`, `.tag i`, `.tag.ok/.warn/.bad`, `.tag .spin`),
  `Icon` (`.ic`, `.ic.solid`, `.ic.logo`, size overrides), `Spinner` (`.spin`),
  `Button` (`.btn`, `:active`, `:disabled`, `.btn-f`, `.btn-t`, `.btn-d`, `.btn-s`, `.btn .ic`,
  `.fake`), `Ticks` (`.ticks`), `JoinField` (`.join`, `.join-row`, `.join input`, placeholder,
  focus ring, `.join .btn`, `.join-msg`, `.join-msg.err`).
- B's app atoms: `Brand` (`.brand`, `.mark`, `.mark svg`, `.mark-u`, `.mark-hat`, `.word`),
  `IconButton` (`.theme`, `.iconb`, `.x`), `Row`/`Stack` (`.row`, `.sb`, `.stack`),
  `Note` (`.note`, `.note.bad`), `Dot` (`.dot` + states), `Avatar` (`.who`), `KeyValue` (`.kv`),
  `Meter` (`.bar`, `.bar i` + `--w`), `Segmented` (`.seg`, `aria-pressed`), `Timeline` (`.tline`),
  `UptimeBars` (`.ubars`).
- The theme icon-swap rule `html[data-theme="light"] .t-sun, html:not([data-theme="light"]) .t-moon`
  reaches **outside** the component, so it must live in the global sheet (or use
  `:global(html[data-theme="light"])` inside the ThemeToggle module).
- `.ok` / `.bad` / `.warn` / `.mono` / `.lab` / `.lede` / `.lede2` / `.micro` are used as ancestor-
  agnostic text utilities across many components — keep them **global** (or Tailwind utilities),
  not module-scoped, otherwise the `.tag.ok` / `.dot.ok` / `.tline li.bad` composite selectors break.
