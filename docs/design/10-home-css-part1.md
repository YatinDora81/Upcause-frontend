# Home CSS — Part 1 (styles sections 3–7)

Source of truth: `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index.html`, lines **163–386** of the single `<style>` block.
Scope: **3. Top bar**, **4. Hero (promise + URL only)**, **5. The demo: one product window**, **6. Two phones at 3:01**, **7. Cards with a product screen in them**.

## How to read this document

- Every selector and every declaration from lines 163–386 is reproduced below, reformatted (one declaration per line) but **not** changed. Values, units, decimals and ordering are literal.
- Shorthand `font:` declarations are kept as shorthands — do not expand them, the shorthand also resets `font-weight`/`font-style`/`line-height`.
- **No media queries exist in this range.** All responsive overrides for these components live in a later styles section (the file's own comments point at "section 17" for the light-theme phone variants). Do not invent breakpoints here.
- **No copy text exists in this range.** This is a pure stylesheet slice; every user-visible string lives in the markup section of the file and must be specified there. Nothing in this document should be treated as copy.
- Custom properties consumed here but **defined elsewhere** (tokens section, sections 1–2): `--bg`, `--ol`, `--ol2`, `--t1`, `--t2`, `--t3`, `--t4`, `--s3`, `--s4`, `--r2`, `--r4`, `--ink` (an *unwrapped RGB triple*, always used as `rgba(var(--ink),α)`), `--up`, `--down`, `--upc`, `--downc` (triples), `--warn`, `--warnc` (triples), `--tile`, `--well`, `--float`, `--float-sh`, `--ease`, `--mono`, `--ios`, `--ph-sh`.
- Keyframes consumed here but **defined elsewhere**: `prog`, `ring`, `evin`.
- Classes referenced here but **styled elsewhere**: `.ic`, `.tag`, `.mono`, `.spin`, `.ticks`, `.lede`, `.join`, `.pv-dev`, `#toggle`.

### Ancestor / global state this CSS depends on

| Hook | Where it lives | Who sets it | Effect in this range |
| --- | --- | --- | --- |
| `html[data-theme="light"]` | `<html>` | client JS (theme toggle) | hides `.t-sun`; the `html:not([data-theme="light"])` branch hides `.t-moon` |
| `html.js` | `<html>` | client JS adds `js` on boot | `html:not(.js) .theme{display:none}` and `html:not(.js) #toggle{display:none}` — progressive enhancement: theme button and demo play/pause toggle are **hidden until JS runs** |
| `.menu[open]` | `<details class="menu">` | native browser state | swaps `.m-open` / `.m-close` icons |
| `.stage.paused` | `.stage` wrapper | client JS | freezes the `.prog` bar at `scaleX(1)` |
| `.demo.s1 … .demo.s6` | `.demo` element | client JS step machine | the entire incident panel show/hide matrix (section 5) |
| `.demo.go` | `.demo` | client JS | adds the `evin` entrance animation to panels |
| `.demo.fixing`, `.demo.sent` | `.demo` | client JS | fix-flow sub-states |
| `.step.now`, `.step.past` | `<button class="step">` | client JS | step dot/progress/title states |
| `.status .tag.on`, `.v.on` | inner spans | client JS | cross-fades stacked values in place |
| `.is-open` | `.screen` (phone) | static markup (front phone) | dims/blurs the lock screen behind an expanded notification |
| `--dur` | inline on `.step.now` (or an ancestor) | client JS / markup | duration of the `prog` animation, fallback `3s` |
| `--w` | inline on `.bar i` | markup | bar fill width |
| `--s` | `.pp-back` / `.pp-front` | static CSS | phone scale factor (a **length**, e.g. `.86px`) |

### Browser-only concerns (must live in client components)

1. **Theme toggle** — reads/writes `html[data-theme]`; implies `localStorage` + `matchMedia('(prefers-color-scheme: dark)')`. The button itself is `display:none` until `html.js` exists, so the `js` class must be added by a tiny inline/boot script (ideally before paint, to avoid a flash).
2. **Demo step machine** — `.demo.s1…s6`, `.go`, `.fixing`, `.sent`, `.stage.paused`, `.step.now/.past`, and `--dur` are all driven by timers. The `prog` CSS animation ends each step, so `animationend` (or a matching `setTimeout`) advances state.
3. **`#toggle`** (play/pause) — hidden without JS; must be a client component.
4. `.pulse::before` runs `ring` exactly 3 times then rests — purely CSS, but the element is only mounted in certain demo states.
5. Nothing in this range uses `IntersectionObserver`, `canvas`, or `Date.now` directly, but the step machine and the "3:01" clock in section 6 are **static text in markup**, not live clocks — do not wire them to `Date`.

---

## 3. Top bar

### 3.1 What this looks like

A 60px-tall sticky header pinned to the top of the viewport, solid `--bg`, with a 1px `--ol` hairline underneath it. Inside, a centred track `min(100% - 40px, 1160px)` wide holds, left to right: the wordmark (a 20×30 glyph made of two stroked SVG layers — a "U" in text colour and a "hat"/caret in the brand `--up` green — followed by the word in 17px semibold, tight `-0.025em` tracking); a tight row of small 14px muted nav links that brighten to `--t1` on hover; then, pushed to the far right by `margin-left:auto`, a 32×32 square ghost icon button for the theme (transparent fill, 1px inset ring in `--ol2`, fills with `--s3` on hover) and a mobile `<details>` menu that is `display:none` at this breakpoint. On brand hover the hat lifts 9% of its own height over 200ms with the shared `--ease` curve — the only motion in the bar. When the menu opens (narrow screens, enabled elsewhere) a floating panel drops 8px below the bar, stretched edge to edge of the nav track, with `--r4` corners, `--float` background and the `--float-sh` shadow, listing 16px links in `--t1` that highlight with `--s3`.

### 3.2 DOM structure implied

```
header.nav
└─ div.nav-in                      (position:relative — anchors .menu-panel)
   ├─ a.brand
   │  ├─ span.mark
   │  │  ├─ svg.mark-u             (absolutely fills .mark)
   │  │  └─ svg.mark-hat           (absolutely fills .mark)
   │  └─ span.word                 "…"  (copy lives in the markup spec)
   ├─ nav.nav-links
   │  └─ a × n
   └─ div.nav-end
      ├─ button.theme
      │  ├─ svg.ic.t-sun
      │  └─ svg.ic.t-moon
      └─ details.menu
         ├─ summary
         │  ├─ svg.m-open  (or any element with .m-open)
         │  └─ svg.m-close
         └─ div.menu-panel
            └─ a × n
```

UNCLEAR: `.mark-u` / `.mark-hat` could be either two sibling `<svg>` elements inside `.mark` (most likely — `.mark svg{position:absolute;inset:0}` styles them as stacked layers and `translateY(-9%)` on an HTML-level `<svg>` box is unambiguous) **or** two `<path>`s inside one `<svg>` (in which case the `-9%` transform needs `transform-box` to resolve). Confirm against the markup section before building; prefer two stacked `<svg>`s.

### 3.3 Declarations (verbatim)

```css
.nav{
  position:sticky; top:0; z-index:50;
  background:var(--bg);
  border-bottom:1px solid var(--ol);
}
.nav-in{
  position:relative;
  display:flex; align-items:center; gap:28px;
  width:min(100% - 40px,1160px);
  height:60px;
  margin-inline:auto;
}
.brand{
  display:inline-flex; align-items:center; gap:9px;
  color:var(--t1);
  text-decoration:none;
}
.mark{
  position:relative; flex:none;
  width:20px; height:30px;
}
.mark svg{
  position:absolute; inset:0;
  width:100%; height:100%;
  fill:none;
  stroke-width:6; stroke-linecap:round; stroke-linejoin:round;
  overflow:visible;
}
.mark-u{stroke:var(--t1)}
.mark-hat{stroke:var(--up); transition:transform .2s var(--ease)}
.brand:hover .mark-hat{transform:translateY(-9%)}
.word{font-size:17px; font-weight:600; letter-spacing:-.025em}

.nav-links{display:flex; gap:2px}
.nav-links a{
  padding:6px 10px;
  border-radius:var(--r2);
  color:var(--t3);
  font-size:14px;
  text-decoration:none;
  transition:color .2s;
}
.nav-links a:hover{color:var(--t1)}

.nav-end{display:flex; align-items:center; gap:8px; margin-left:auto}

.theme{
  display:grid; place-items:center;
  flex:none; width:32px; height:32px; padding:0;
  border:0; border-radius:var(--r2);
  background:transparent;
  box-shadow:inset 0 0 0 1px var(--ol2);
  color:var(--t1);
  cursor:pointer;
  transition:background-color .2s;
}
.theme:hover{background:var(--s3)}
.theme .ic{width:16px; height:16px}

html[data-theme="light"] .t-sun,
html:not([data-theme="light"]) .t-moon{display:none}

html:not(.js) .theme{display:none}

.menu{display:none}
.menu summary{list-style:none; cursor:pointer}
.menu summary::-webkit-details-marker{display:none}
.m-close,
.menu[open] .m-open{display:none}
.menu[open] .m-close{display:inline}
.menu-panel{
  position:absolute; left:0; right:0; top:calc(100% + 8px);
  display:grid;
  padding:8px;
  border-radius:var(--r4);
  background:var(--float);
  box-shadow:var(--float-sh);
}
.menu-panel a{
  padding:12px 14px;
  border-radius:var(--r2);
  color:var(--t1);
  font-size:16px;
  text-decoration:none;
}
.menu-panel a:hover{background:var(--s3)}
```

### 3.4 Implementation notes

- `.nav-in` width uses the **space-separated** `min(100% - 40px, 1160px)` — the spaces around `-` are required; do not "tidy" it to `100%-40px`.
- `.menu{display:none}` here; the rule that reveals it (and presumably hides `.nav-links`) lives in the responsive section — do not add one.
- The theme icons are hidden by a **global `html[data-theme]`** selector, so in CSS Modules these two class names must be kept **non-hashed** or the rule must be written with `:global`.
- Same for `html:not(.js) .theme` and `html:not(.js) #toggle`.
- `.m-close,.menu[open] .m-open{display:none}` relies on source order: `.m-close` is hidden by default, then re-shown as `inline` when open.

---

## 4. Hero: promise + URL only

File comment, verbatim: `Charts, phones, timeline and incident UI live in later sections — do not repeat them here.`

### 4.1 What this looks like

A centred, vertically-stacked hero that starts `clamp(56px, 8vw, 104px)` below the nav. Everything is centre-aligned text in a column: headline, then a `620px`-max lede paragraph 22px below it, then the signup/URL row 32px below that. Under the row sits a 13.5px line of fine print in the faintest text colour `--t4`, with any inline links one step brighter (`--t2`) and underlines offset 3px from the baseline so they read as quiet, not clickable-loud. `.hero-copy` is `position:relative; z-index:1`, meaning it deliberately stacks **above** whatever decorative background the hero section paints behind it.

### 4.2 DOM structure implied

```
section.hero
└─ div.hero-copy                (position:relative; z-index:1 — sits above hero background art)
   ├─ h1                        (styled elsewhere)
   ├─ p.lede                    (base styles elsewhere; margin-top:22px here)
   ├─ form/div.join             (margin-top:32px here; the URL field + CTA, styled elsewhere)
   └─ p.micro
      └─ a                      (0..n inline links)
```

### 4.3 Declarations (verbatim)

```css
.hero{padding-top:clamp(56px,8vw,104px)}
.hero-copy{
  position:relative; z-index:1;
  display:flex; flex-direction:column; align-items:center;
  text-align:center;
}
.hero .lede{max-width:620px; margin-top:22px}
.hero .join{margin-top:32px}
.micro{font-size:13.5px; color:var(--t4)}
.micro a{color:var(--t2); text-underline-offset:3px}
```

### 4.4 Implementation notes

- `.lede` and `.join` are **descendant-scoped to `.hero`** — their base styles come from elsewhere and these two rules only add hero-specific spacing. Keep the `.hero` ancestor in the selector; do not fold the margins into the base classes.
- `.micro` has no margin-top here; its spacing comes from the `.join`/stack rules elsewhere. UNCLEAR: exact gap between `.join` and `.micro` — check the utilities/base section.

---

## 5. The demo: one product window

File comment, verbatim: `A row of six moments across the top, then the monitor on the left and the incident on the right.`

### 5.1 What this looks like

One large rounded "application window" (`--r4`, clipped) that is the centrepiece of the page. Across its top runs a six-column stepper: each cell is a borderless left-aligned button with a 10px circle in its top-left corner and a 2px rail running right from that circle to the next step (the rail overshoots its own cell by 8px so the segments visually join; the last cell's rail and progress bar are suppressed). A step not yet reached shows a hollow dot (filled `--tile` with a 1.5px inset ring in `--t4`) and a dim `--ol2` rail; a past step shows a solid `--t3` dot with no ring and a fully-swept `--t3` progress bar; the current step shows a solid `--t1` dot inside a 4px translucent halo and animates its progress bar left-to-right over `--dur` (default 3s). Inside each button: a monospace 11.5px step number, a 15px medium title that lifts from `--t3` to `--t1` on hover/now/past, and a 12.5px two-line description in `--t4`. Below the stepper, the window splits into a 1.45 : 1 grid — on the left the monitor, on the right the incident, separated by a hairline.

The **monitor** (left) is a 24/26px-padded column with 18px gaps: a header row with the monitor name at 17px medium and a stack of status tags that cross-fade in place (all tags occupy the same grid cell, hidden ones at `opacity:0; visibility:hidden`); a 124px-tall latency chart drawn as an absolutely-positioned full-bleed SVG with non-scaling 1.5px strokes — green `--up` line over a 10%-alpha green fill in the healthy state, red `--down` line over a 14%-alpha red fill in the bad state, on dim `--ol2` gridlines; a dashed vertical "deploy" marker parked at 90% across that fades in only during step 3, tagged with a small monospace pill; a monospace 10.5px axis row; then a region table of 36px rows laid out `44px | 1fr | auto` with hairline tops, monospace region codes, and tabular-nums values that also cross-fade in place (each value set is a `.v` layer in the same grid cell, each `<i>` inside right-aligned with a 64px minimum). A log line is pushed to the bottom of the column by `margin-top:auto` — a 5%-ink tinted rounded strip with a muted monospace timestamp and the message.

The **incident** (right) starts as an empty, centred, muted placeholder; at step 1 it becomes a "suspecting" state with a 22px amber spinner; from step 2 onward it is a full incident panel: an ID header, then a series of 16px-padded answer blocks separated by hairlines, each with a 12px `--t4` label over a 16.5px `--t1` statement, plus evidence chips, a 36px tabular cost number in `--down` (which turns to `--t1` once resolved at step 5), and a fix row that becomes a "Roll back" button. That button carries `.pulse`, which rings three times via the `ring` keyframes then stops. Under the window a wrapping toolbar row holds the play/pause control.

### 5.2 DOM structure implied

```
section.stage[.paused]                       (scroll-margin-top:84px — anchor target)
└─ div.win.demo[.s1 .s2 .s3 .s4 .s5 .s6 .go .fixing .sent]
   ├─ ol.steps
   │  └─ li × 6
   │     └─ button.step[.past|.now]          (position:relative; ::before = dot, ::after = rail)
   │        ├─ i.prog                        (the animated rail overlay)
   │        ├─ span.sn                       step number (mono)
   │        ├─ span.stt                      step title
   │        └─ span.sd                       step description
   └─ div.app
      ├─ div.main
      │  ├─ div.m-head
      │  │  ├─ div.m-title
      │  │  │  ├─ span.m-name
      │  │  │  └─ …                          (secondary bits)
      │  │  └─ div.status
      │  │     └─ span.tag[.on] × n          (stacked in grid-area 1/1, cross-fade)
      │  ├─ div.chart-block
      │  │  ├─ div.row-b                     (label row above the plot)
      │  │  ├─ div.plot
      │  │  │  ├─ svg
      │  │  │  │  ├─ path.gl × n             gridlines
      │  │  │  │  ├─ path.ar / path.arb      area fills
      │  │  │  │  └─ path.ln / path.lnb      lines
      │  │  │  └─ div.deploy
      │  │  │     └─ b                       deploy pill label
      │  │  └─ div.axis-row
      │  ├─ div.regions
      │  │  ├─ div.row-b                     (header row, padding-bottom:8px)
      │  │  └─ div.rg × n
      │  │     ├─ span.rc                    region code (mono)
      │  │     └─ div.rv
      │  │        └─ span.v[.on] × n         stacked value sets
      │  │           └─ i × n
      │  └─ div.logline
      │     ├─ span.mono                     timestamp
      │     └─ span                          message
      └─ div.side
         ├─ div.p-empty
         │  └─ strong + …
         ├─ div.p-susp
         │  ├─ div.spin
         │  └─ strong + …
         └─ div.p-inc
            ├─ div.inc-head
            │  ├─ span.inc-id
            │  └─ …
            ├─ div.ans                        "what"
            │  ├─ div.ans-l
            │  ├─ div.ans-big
            │  │  ├─ span.tail-ok / span.tail-bad / span.tail-fix
            │  ├─ div.ans-s
            │  └─ div.ev
            │     └─ chip × n
            ├─ div.ans                        "why"
            │  ├─ div.ans-l
            │  ├─ div.why-wait
            │  └─ div.why-done
            ├─ div.ans                        "cost"
            │  └─ div.cost-n
            │     + span.done-only / span.open-only
            └─ div.ans                        "fix"
               ├─ div.ans-w.fix-wait
               ├─ div.ans-w.fix-sent
               ├─ div.ans-w.fix-go
               │  └─ button.pulse             "Roll back"
               ├─ div.ans-w.fix-run
               ├─ div.fix-done
               └─ div.pm-row
   (sibling)
   div.demo-bar
   └─ button#toggle + …
```

UNCLEAR: whether `.demo` and `.win` are the same element or nested, and whether `.demo-bar` is inside `.stage` or inside `.win`. `.win{overflow:hidden}` plus `.demo-bar{padding-top:16px}` suggests `.demo-bar` is **outside** `.win`, inside `.stage`. Confirm in the markup section.
UNCLEAR: `.p-empty`, `.p-susp`, `.p-inc` all use `flex:1`, so they are flex children of `.side` (which is `display:flex; flex-direction:column`). Exact sibling order is not derivable from CSS alone.

### 5.3 Declarations (verbatim)

#### Window shell and stepper

```css
.stage{scroll-margin-top:84px}
.win{border-radius:var(--r4); overflow:hidden}

.steps{
  display:grid;
  grid-template-columns:repeat(6,minmax(0,1fr));
  padding:4px 10px 0;
  border-bottom:1px solid rgba(var(--ink),.09);
}
.step{
  position:relative;
  display:flex; flex-direction:column; gap:2px;
  width:100%; height:100%;
  padding:38px 12px 16px 14px;
  border:0; border-radius:var(--r2);
  background:transparent;
  text-align:left;
  cursor:pointer;
}
.step::before{
  content:"";
  position:absolute; left:14px; top:14px; z-index:2;
  width:10px; height:10px;
  border-radius:50%;
  background:var(--tile);
  box-shadow:inset 0 0 0 1.5px var(--t4);
  transition:background-color .3s, box-shadow .3s;
}
.step::after,
.prog{
  content:"";
  position:absolute; left:30px; right:-8px; top:18px;
  height:2px;
  border-radius:2px;
}
.step::after{background:var(--ol2)}
.steps li:last-child .step::after,
.steps li:last-child .prog{display:none}
.prog{
  z-index:1;
  background:var(--t1);
  transform:scaleX(0);
  transform-origin:0 50%;
}
.step.past::before{background:var(--t3); box-shadow:none}
.step.past .prog{transform:scaleX(1); background:var(--t3)}
.step.now::before{background:var(--t1); box-shadow:0 0 0 4px rgba(var(--ink),.16)}
.step.now .prog{animation:prog var(--dur,3s) linear forwards}
.stage.paused .step.now .prog{animation:none; transform:scaleX(1)}

.sn{font:11.5px var(--mono); color:var(--t4)}
.stt{font-size:15px; font-weight:500; color:var(--t3); transition:color .2s}
.sd{font-size:12.5px; line-height:1.4; color:var(--t4)}
.step:hover .stt,
.step.now .stt,
.step.past .stt{color:var(--t1)}
```

#### Two-pane body

```css
.app{
  display:grid;
  grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);
  font-size:13px; line-height:1.45;
  color:var(--t3);
  text-align:left;
}
.main,
.side{
  display:flex; flex-direction:column;
  min-width:0;
  padding:24px 26px;
}
.main{gap:18px}
.side{border-left:1px solid rgba(var(--ink),.09)}
```

#### Monitor header + status

```css
.m-head{display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap}
.m-title{display:flex; align-items:center; gap:8px; flex-wrap:wrap}
.m-name{margin-right:4px; font-size:17px; font-weight:500; letter-spacing:-.02em; color:var(--t1)}
.status{display:grid; justify-items:end}
.status .tag{grid-area:1/1; opacity:0; visibility:hidden; transition:opacity .2s}
.status .tag.on{opacity:1; visibility:visible}
.row-b{display:flex; justify-content:space-between; gap:12px}
```

#### Chart

```css
.plot{position:relative; height:124px; margin-top:10px}
.plot svg{position:absolute; inset:0; width:100%; height:100%; overflow:visible}
.gl{fill:none; stroke:var(--ol2); vector-effect:non-scaling-stroke}
.ln,
.lnb{fill:none; stroke-width:1.5; stroke-linejoin:round; vector-effect:non-scaling-stroke}
.ln{stroke:var(--up)}
.lnb{stroke:var(--down)}
.ar{fill:rgba(var(--upc),.1)}
.arb{fill:rgba(var(--downc),.14)}
.deploy{
  position:absolute; left:90%; top:0; bottom:0;
  border-left:1px dashed var(--t3);
  opacity:0;
  transition:opacity .3s;
}
.deploy b{
  position:absolute; right:7px; top:2px;
  padding:2px 6px;
  border-radius:5px;
  background:var(--s4);
  font:500 10.5px var(--mono);
  color:var(--t1);
  white-space:nowrap;
}
.axis-row{
  display:flex; justify-content:space-between;
  margin-top:6px;
  font:10.5px var(--mono);
  color:var(--t4);
}
```

#### Region table

```css
.rg{
  display:grid;
  grid-template-columns:44px minmax(0,1fr) auto;
  align-items:center;
  height:36px;
  border-top:1px solid rgba(var(--ink),.08);
}
.regions .row-b{padding-bottom:8px}
.rc{font:12px var(--mono); color:var(--t1)}
.rv{display:grid; justify-items:end; font:12px var(--mono); font-variant-numeric:tabular-nums}
.v{grid-area:1/1; display:inline-flex; gap:10px; opacity:0; visibility:hidden; transition:opacity .2s}
.v.on{opacity:1; visibility:visible}
.v i{min-width:64px; font-style:normal; text-align:right; color:var(--t4)}
```

#### Log line

```css
.logline{
  display:flex; align-items:baseline; gap:12px;
  margin-top:auto;
  padding:10px 12px;
  border-radius:var(--r2);
  background:rgba(var(--ink),.05);
  color:var(--t2);
}
.logline .mono{flex:none; color:var(--t4)}
```

#### Incident panel

```css
.p-empty,
.p-susp{
  flex:1;
  flex-direction:column; align-items:center; justify-content:center; gap:5px;
  padding:24px 0;
  text-align:center;
  color:var(--t4);
}
.p-empty{display:flex}
.p-empty strong,
.p-susp strong{font-size:14px; font-weight:500; color:var(--t1)}
.p-susp .spin{width:22px; height:22px; margin-bottom:10px; border-top-color:var(--warn)}
.p-inc{flex:1; flex-direction:column}
.inc-head{display:flex; align-items:center; justify-content:space-between; gap:10px; padding-bottom:16px}
.inc-id{font-weight:500; color:var(--t1)}
.ans{padding:16px 0; border-top:1px solid rgba(var(--ink),.09)}
.ans:last-child{padding-bottom:0}
.ans-l{margin-bottom:8px; font-size:12px; color:var(--t4)}
.ans-big{font-size:16.5px; line-height:1.4; letter-spacing:-.012em; color:var(--t1)}
.ans-s{font-size:12.5px; color:var(--t4)}
.ans-w{display:flex; align-items:center; gap:10px; min-height:32px}
.ev{display:flex; flex-wrap:wrap; gap:5px; margin-top:10px}
.cost-n{
  font-size:36px; line-height:1.05; letter-spacing:-.045em;
  font-weight:500;
  color:var(--down);
  font-variant-numeric:tabular-nums;
}
.fix-go{flex-direction:column; align-items:flex-start; gap:10px}
.pm-row{align-items:center; gap:8px; margin-top:10px; font-size:12.5px; color:var(--t3)}
```

#### Pulse (file comment, verbatim: `The Roll back button asks for attention three times, then rests`)

```css
.pulse::before{
  content:"";
  position:absolute; inset:0;
  border-radius:inherit;
  animation:ring 1.6s ease-out 3;
}
```

`.pulse` therefore requires `position:relative` (and a `border-radius`) from its own base button class — that base class is defined elsewhere.

#### Step-state show/hide matrix

File comment, verbatim: `What each step of the incident shows and hides`

```css
.p-susp,.p-inc,.why-done,.fix-sent,.fix-go,.fix-run,.fix-done,.pm-row,.done-only,.tail-bad,.tail-fix{display:none}
.demo.s1 .p-empty{display:none}
.demo.s1:not(.s2) .p-susp{display:flex}
.demo.s2 .p-inc{display:flex}
.demo.s3 .why-wait{display:none}
.demo.s3 .why-done{display:block}
.demo.s4 .fix-wait{display:none}
.demo.sent .fix-sent{display:flex}
.demo.s4:not(.s5):not(.fixing):not(.sent) .fix-go{display:flex}
.demo.fixing .fix-run{display:flex}
.demo.s5 .fix-done{display:block}
.demo.s6 .pm-row{display:flex}
.demo.s5 .done-only{display:inline}
.demo.s5 .open-only{display:none}
.demo.s5 .cost-n{color:var(--t1)}
.demo.s1 .tail-ok{display:none}
.demo.s1:not(.s5) .tail-bad{display:inline}
.demo.s5 .tail-fix{display:inline}
.demo.s3 .deploy{opacity:1}
.demo.go .why-done,
.demo.go .fix-sent,
.demo.go .fix-go,
.demo.go .fix-done,
.demo.go .p-susp,
.demo.go .p-inc{animation:evin .4s var(--ease) backwards}
```

**Critical semantics:** the `sN` classes are **cumulative, not exclusive.** At step 4 the element carries `s1 s2 s3 s4` simultaneously. That is why the rules read `.demo.s1:not(.s2)` and `.demo.s4:not(.s5):not(.fixing):not(.sent)`. Reimplementing this as a single `data-step="4"` attribute **will break** every rule above. Keep a class list that accumulates:
`s1` → `s1 s2` → `s1 s2 s3` → `s1 s2 s3 s4` → `s1 s2 s3 s4 s5` → `s1 s2 s3 s4 s5 s6`, with `fixing`, `sent` and `go` toggled independently.

Derived behaviour table:

| State | Visible on the right |
| --- | --- |
| no `sN` | `.p-empty` only |
| `s1` | `.p-susp` (flex); `.p-empty` hidden; `.tail-ok` hidden, `.tail-bad` inline |
| `s2` | `.p-susp` hidden (because `.s2` kills the `:not(.s2)`), `.p-inc` flex |
| `s3` | `.why-wait` hidden, `.why-done` block, `.deploy` opacity 1 |
| `s4` (and not fixing/sent/s5) | `.fix-wait` hidden, `.fix-go` flex |
| `fixing` | `.fix-run` flex, `.fix-go` hidden |
| `sent` | `.fix-sent` flex, `.fix-go` hidden |
| `s5` | `.fix-done` block, `.done-only` inline, `.open-only` hidden, `.cost-n` turns `--t1`, `.tail-bad` hidden + `.tail-fix` inline |
| `s6` | `.pm-row` flex |
| `go` | the six listed panels replay `evin .4s var(--ease) backwards` |

`.demo.go` is an **animation retrigger flag** — JS presumably removes and re-adds it. In React, do this with a key change or by toggling the class in an effect, not by relying on re-render.

#### Toolbar

```css
.demo-bar{display:flex; flex-wrap:wrap; align-items:center; gap:10px 18px; padding-top:16px}
html:not(.js) #toggle{display:none}
```

### 5.4 Implementation notes

- `.prog` is a real element and also inherits the `content:""` from the shared `.step::after,.prog` rule — `content` on a non-pseudo element is inert, keep it anyway for fidelity (harmless) or drop just that one declaration for `.prog` only if you are confident; everything else in that block is load-bearing.
- The rail overshoot `right:-8px` relies on `.step` **not** clipping. Do not add `overflow:hidden` to `.step`.
- `.stt` colour change is transitioned (`.2s`) but the dot (`::before`) transitions `background-color` and `box-shadow` over `.3s` — different durations on purpose.
- Cross-fade panels (`.status .tag`, `.v`) use `grid-area:1/1` stacking + `opacity`/`visibility`. `visibility` is **not** transitioned, only `opacity` is, so the hide is instant for hit-testing but fades visually. Reproduce exactly.
- All `rgba(var(--ink),…)` hairlines are theme-adaptive; `--ink` must stay a bare triple.
- `#toggle` is an **ID selector**. If CSS Modules hashing is a problem, keep it as `:global(#toggle)` and keep the literal id on the element.

---

## 6. Two phones at 3:01

File comment, verbatim:

```
Every size inside a phone is a multiple of --s, so one number scales the whole device.
On wide screens everything in .cmp is placed by exact pixels, so the four lines land on the
rows of the alert they talk about. These are the phones of the dark theme, which fade out
at the bottom. The light theme draws whole handsets instead: see section 17.
```

### 6.1 What this looks like

A 1000px-wide centred stage containing two photoreal iPhones. The back phone is scaled to 0.86, rotated −7°, darkened to 72% brightness and sits lower-left; the front phone is full scale, flush to the right edge of the stage, higher up, and casts a long shadow to its left (`-36px 28px 70px -20px`). Both bodies are a 140° metallic gradient from light grey through near-black and back to grey, with a 66-unit corner radius, a black 9-unit bezel inside, and a screen that is a three-layer radial+linear gradient reading as glass with a highlight at the top centre. A diagonal gloss overlay and an inset vignette sit above everything on the screen. A pill "Dynamic Island" floats at the top centre. The lock screen shows a 19-unit date and a 94-unit rounded bold time with tabular figures, then a stack of iOS notification cards: 36-unit rounded app icons (the product's own icon is near-black with a hairline ring and draws the same U + green hat mark), a semibold title row with a faint right-aligned timestamp, and a body that truncates with an ellipsis per line. One card is expanded (`.is-open`) — behind it the wallpaper darkens 38%, the clock and status bar blur by 6 units and drop to 55% opacity, and the cards go nearly opaque — revealing a grouped action list with 46-unit rows separated by half-pixel hairlines. The whole two-phone group fades to transparent below 78% of its height via a mask. To the right, a 110×480 SVG draws four thin leader lines with dots from the notification rows out to four labelled call-outs stacked at exact tops (226, 285, 338, 394px), each a 15px medium headline over a 13.5px muted line. Two more tag labels float over the phones themselves (one at 66/80, one at 354/8), 14.5px with a 15px bold lead-in and `white-space:nowrap`.

### 6.2 DOM structure implied

```
div.cmp                                   (position:relative; 1000px, centred)
├─ div.duo                                (700×724, masked fade at the bottom)
│  ├─ p.tagl.tl-back    → b + text
│  ├─ p.tagl.tl-front   → b + text
│  ├─ div.pp.pp-back                      (--s:.86px; rotate(-7deg))
│  │  └─ div.phone
│  │     └─ div.bezel
│  │        └─ div.screen                 (::after = gloss + vignette)
│  │           ├─ div.island
│  │           ├─ div.sb                  status bar
│  │           │  └─ svg × n              (signal / wifi / battery)
│  │           ├─ div.lk
│  │           │  ├─ div.lk-date
│  │           │  └─ div.lk-time          "3:01"  (static copy — NOT a live clock)
│  │           ├─ div.lk-foot             (display:none in dark theme)
│  │           ├─ div.nts
│  │           │  └─ div.nt × n
│  │           │     ├─ div.nt-ic[.us]
│  │           │     │  └─ svg → path.u + path.hat
│  │           │     └─ div
│  │           │        ├─ div.nt-h  → text + span (timestamp)
│  │           │        └─ div.nt-b  → span × n (each truncates)
│  │           └─ div.home                (display:none in dark theme)
│  │        └─ div.hw × n                 (display:none in dark theme — side buttons)
│  └─ div.pp.pp-front                     (--s:1px)
│     └─ div.phone
│        └─ div.bezel
│           └─ div.screen.is-open         (::before = 38% scrim)
│              ├─ div.island
│              ├─ div.sb
│              ├─ div.lk                  (blurred)
│              ├─ div.nts
│              │  └─ div.nt × n
│              └─ div.pacts
│                 └─ span × n  → text + svg
├─ svg.wires                              (left:680 top:64, 110×480)
│  ├─ path × 4
│  └─ circle × 4
└─ ol.calls                               (left:800 top:64, 200×480)
   └─ li × 4                              (absolute tops 226 / 285 / 338 / 394)
      ├─ b
      └─ span
```

UNCLEAR: whether `.hw`, `.lk-foot` and `.home` are inside `.phone` or inside `.screen`. The file only says they are hidden in the dark theme and drawn by section 17, so place them where section 17 expects — check that section before finalising.
UNCLEAR: whether `.pacts` is a sibling of `.nts` or a child of the expanded `.nt`. `.is-open .nt, .is-open .pacts` treats them as peers under `.screen.is-open`, and `.nts` has `margin-top`, so **sibling under `.screen`** is the most likely reading. UNCLEAR: the gap between `.nts` and `.pacts` — no margin is declared, so they would touch unless the markup nests `.pacts` inside `.nts` (which has `gap:calc(var(--s)*7)`). Prefer nesting `.pacts` inside `.nts` so the 7-unit gap applies; verify against the markup.

### 6.3 Declarations (verbatim)

#### Stage, group, tags

```css
.cmp{
  position:relative;
  width:1000px; max-width:100%;
  margin:clamp(36px,5vw,64px) auto 0;
}
.duo{
  position:relative;
  width:700px; height:724px;
  -webkit-mask-image:linear-gradient(#000 78%,transparent);
          mask-image:linear-gradient(#000 78%,transparent);
}
.tagl{
  position:absolute; z-index:1;
  display:grid; gap:1px;
  font-size:14.5px; line-height:1.45;
  color:var(--t3);
  text-align:left;
  white-space:nowrap;
}
.tagl b{font-size:15px; font-weight:500; color:var(--t1)}
.tl-back{left:66px; top:80px}
.tl-front{left:354px; top:8px}
```

#### Phone placement and body

```css
.pp{position:absolute}
.pp-back{--s:.86px; left:50px; top:148px; transform:rotate(-7deg)}
.pp-front{--s:1px; right:0; top:64px}

.phone,
.pv-dev{--up:#3dd68c; --upc:61,214,140; --warn:#ffc53d; --warnc:255,197,61}

.phone{
  width:calc(var(--s)*380);
  padding:calc(var(--s)*3);
  border-radius:calc(var(--s)*66);
  background:linear-gradient(140deg,#808187 0%,#3a3b40 14%,#1b1c1f 38%,#141517 62%,#34353a 86%,#6e6f75 100%);
  box-shadow:0 0 0 1px rgba(0,0,0,.75), 0 30px 60px -22px var(--ph-sh);
  font-family:var(--ios);
}
.pp-front .phone{box-shadow:0 0 0 1px rgba(0,0,0,.75), -36px 28px 70px -20px var(--ph-sh)}
.pp-back .phone{filter:brightness(.72)}

.bezel{
  padding:calc(var(--s)*9);
  border-radius:calc(var(--s)*63);
  background:#000;
}
.screen{
  position:relative;
  height:calc(var(--s)*770);
  border-radius:calc(var(--s)*54);
  background:
    radial-gradient(90% 46% at 50% -6%,rgba(255,255,255,.2),rgba(255,255,255,0) 70%),
    radial-gradient(70% 40% at 100% 62%,rgba(255,255,255,.06),rgba(255,255,255,0) 70%),
    linear-gradient(180deg,#1b1c20 0%,#0b0b0d 55%,#050506 100%);
  color:#fff;
  overflow:hidden;
}
.screen::after{
  content:"";
  position:absolute; inset:0; z-index:3;
  border-radius:inherit;
  background:linear-gradient(118deg,rgba(255,255,255,.07) 0%,rgba(255,255,255,0) 26%);
  box-shadow:
    inset 0 0 0 1px rgba(255,255,255,.05),
    inset 0 0 calc(var(--s)*14) rgba(0,0,0,.55);
  pointer-events:none;
}
.island{
  position:absolute; left:50%; top:calc(var(--s)*10); z-index:4;
  width:calc(var(--s)*110); height:calc(var(--s)*32);
  transform:translateX(-50%);
  border-radius:999px;
  background:#000;
}
```

#### Status bar and lock screen

```css
.sb{
  display:flex; align-items:center; justify-content:flex-end;
  gap:calc(var(--s)*5);
  height:calc(var(--s)*48);
  padding-right:calc(var(--s)*28);
}
.sb svg{width:auto; height:calc(var(--s)*10.5); fill:#fff}
.lk{margin-top:calc(var(--s)*28); text-align:center}
.lk-date{font-size:calc(var(--s)*19); font-weight:600; line-height:1.25; color:rgba(255,255,255,.9)}
.lk-time{
  font-family:ui-rounded,"SF Pro Rounded",var(--ios);
  font-size:calc(var(--s)*94);
  font-weight:700;
  line-height:1;
  letter-spacing:-.025em;
  font-variant-numeric:tabular-nums;
}
```

#### Notifications

```css
.nts{
  position:relative; z-index:2;
  display:grid; gap:calc(var(--s)*7);
  margin-top:calc(var(--s)*30);
  padding:0 calc(var(--s)*8);
}
.nt{
  display:grid;
  grid-template-columns:calc(var(--s)*36) minmax(0,1fr);
  gap:calc(var(--s)*10);
  padding:calc(var(--s)*12) calc(var(--s)*14) calc(var(--s)*13) calc(var(--s)*12);
  border-radius:calc(var(--s)*22);
  background:rgba(52,52,56,.78);
  box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12);
  text-align:left;
}
.nt-ic{
  width:calc(var(--s)*36); height:calc(var(--s)*36);
  border-radius:calc(var(--s)*9);
  background:linear-gradient(180deg,#6b6d75,#4c4e55);
  overflow:hidden;
}
.nt-ic svg{
  width:100%; height:100%;
  fill:none; stroke:#fff;
  stroke-width:3.5; stroke-linecap:round; stroke-linejoin:round;
}
.nt-ic.us{background:#08090a; box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.nt-ic.us svg{stroke-width:6.5}
.nt-ic .u{stroke:#f4f5f6}
.nt-ic .hat{stroke:var(--up)}
.nt-h{
  display:flex; align-items:baseline; justify-content:space-between;
  gap:calc(var(--s)*8);
  font-size:calc(var(--s)*14); font-weight:600; line-height:1.35;
  white-space:nowrap;
}
.nt-h span{flex:none; font-size:calc(var(--s)*12); font-weight:400; color:rgba(255,255,255,.5)}
.nt-b{font-size:calc(var(--s)*14); line-height:1.36; color:rgba(255,255,255,.9)}
.nt-b span{display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}
```

#### Expanded-notification action list and `.is-open` state

```css
.pacts{
  display:grid;
  border-radius:calc(var(--s)*18);
  background:rgba(52,52,56,.78);
  box-shadow:inset 0 0 0 .5px rgba(255,255,255,.12);
  overflow:hidden;
}
.pacts span{
  display:flex; align-items:center; justify-content:space-between;
  height:calc(var(--s)*46);
  padding:0 calc(var(--s)*16);
  font-size:calc(var(--s)*14.5);
}
.pacts span+span{border-top:.5px solid rgba(255,255,255,.14)}
.pacts svg{
  width:calc(var(--s)*17); height:calc(var(--s)*17);
  fill:none; stroke:#fff;
  stroke-width:1.6; stroke-linecap:round; stroke-linejoin:round;
}
.is-open::before{content:""; position:absolute; inset:0; background:rgba(0,0,0,.38)}
.is-open .lk,
.is-open .sb{filter:blur(calc(var(--s)*6)); opacity:.55}
.is-open .nt,
.is-open .pacts{background:rgba(44,44,48,.94)}
```

#### Light-theme-only hardware (hidden here)

File comment, verbatim: `Hardware and lock-screen parts that only the light theme draws (section 17): the side buttons, the lock-screen controls and the home bar. In the dark theme they stay hidden.`

```css
.hw,.lk-foot,.home{display:none}
```

#### Leader lines and call-outs

File comment, verbatim: `The four questions, each tied by a thin line to the row that answers it`

```css
.wires{
  position:absolute; left:680px; top:64px; z-index:2;
  width:110px; height:480px;
  overflow:visible;
  fill:none; stroke:var(--t4); stroke-width:1;
}
.wires circle{fill:var(--t1); stroke:none}
.calls{
  position:absolute; left:800px; top:64px;
  width:200px; height:480px;
  text-align:left;
}
.calls li{position:absolute; left:0; display:grid}
.calls b{font-size:15px; font-weight:500; line-height:20px; color:var(--t1)}
.calls span{font-size:13.5px; line-height:1.4; color:var(--t3)}
.calls li:nth-child(1){top:226px}
.calls li:nth-child(2){top:285px}
.calls li:nth-child(3){top:338px}
.calls li:nth-child(4){top:394px}
```

### 6.4 Implementation notes

- **`--s` is a length, not a number.** `.pp-back{--s:.86px}` and `.pp-front{--s:1px}`, used as `calc(var(--s)*380)`. Multiplying a length by a unitless number is valid; do **not** "fix" it to `--s:.86`.
- `--s` is inherited: `.phone`, `.bezel`, `.screen` and everything inside read it from `.pp-back` / `.pp-front`. Changing one value rescales the entire device including hairlines (`calc(var(--s)*14)` blur, etc.). Two literal `.5px` / `1.6` values inside `.pacts`/`.nt` are deliberately **not** scaled.
- `.phone, .pv-dev` **locally redefine** the theme tokens `--up`, `--upc`, `--warn`, `--warnc` to fixed iOS-dark values so the phone looks the same in both themes. This is a token override scoped to a subtree — in CSS Modules it must still apply to descendants, so declare it on the real `.phone` element, not a wrapper.
- `.duo` uses `mask-image` with the `-webkit-` prefix first. Keep both.
- The phone font stack is `var(--ios)` on `.phone`; `.lk-time` overrides with `ui-rounded, "SF Pro Rounded", var(--ios)`.
- Layout inside `.cmp` is **absolute pixels** (680, 800, 226/285/338/394, 66/80, 354/8). It only works at the full 1000px width; the narrow-screen fallback lives in the responsive section. Do not try to make it fluid here.
- `.lk-time` content is static copy ("3:01" per the section title). Do **not** bind it to `Date` — that would cause hydration mismatch and break the whole premise of the section.
- `.wires` and the `.calls` tops are hand-tuned to line up with specific notification rows. If any phone dimension changes, these numbers break. Treat them as a locked set.
- `.is-open::before` requires `.is-open` to be positioned — it is applied to `.screen`, which is `position:relative`. The scrim has no `z-index`, so it paints above the gradient background but **below** `.nts` (`z-index:2`) and `.screen::after` (`z-index:3`), and below `.island` (`z-index:4`). That stacking is load-bearing.
- Accessibility: `.nt-b span` truncates with ellipsis per line — the full text must still be in the DOM. UNCLEAR: whether any of this decorative device art is `aria-hidden`; check the markup section.

---

## 7. Cards with a product screen in them

File comment, verbatim:

```
.bc is one card. .bc-v is the quiet area that holds the screen, .bc-t is the text.
.bc-top puts the text first.
```

### 7.1 What this looks like

A 12-column grid with 16px gutters. Each card is a flex column that spans 4 columns by default, with modifiers for 5, 7 and 12 columns and for spanning 2 rows. The card is in two halves: a "well" (`.bc-v`) — a recessed `--well` panel at least 236px tall, padded 28/24, that centres a miniature product screen both ways — and a text block (`.bc-t`) padded 22/26/26 and separated by a 1px `--ol` hairline. `.bc-top` flips the order so the text sits on top (`order:-1`) and the hairline moves to the bottom edge. Headings are flex rows that wrap, carrying an optional 20px icon beside the words; the body copy is 15px at 1.55 line-height in `--t3`, links in `--t1` with 3px underline offset, and an optional tick list 14px below.

Inside the well, three reusable mini-screens are defined. `.pan` is a generic 380px-max panel at 13px with a 14px medium header, supporting an inset `--note` strip at 5% ink, progress `.bar`s (6px tall, `--s4` track, `--up` fill whose width comes from an inline `--w`), and a `.kv` definition list whose rows are hairline-separated label/value pairs with tabular figures. `.tline` is a 440px-max event timeline: each row is a `70px | 1fr` grid with an 18px left indent and a 7px coloured dot pinned 18px from the top — green `--up` normally, amber `--warn` on `.late`, dim `--ol2` on `.quiet` — a monospace 12px time in the first column and a bold `--t1` lead line over supporting text in the second.

### 7.2 DOM structure implied

```
div.bento
├─ article.bc[.b5|.b7|.b12][.r2][.bc-top]
│  ├─ div.bc-v
│  │  └─ (one mini-screen: .pan | ul.tline | custom art)
│  └─ div.bc-t
│     ├─ h3
│     │  ├─ svg.ic           (optional, 20×20)
│     │  └─ text
│     ├─ p
│     │  └─ a                (optional)
│     └─ ul.ticks            (optional)
└─ … more .bc

.pan variant:
div.pan
├─ div.pan-h
├─ div.bar  → i[style="--w:…"]
├─ div.bar  → i[style="--w:…"]
├─ dl.kv
│  └─ div × n
│     ├─ dt
│     └─ dd
└─ div.note

.tline variant:
ul.tline
└─ li[.late|.quiet] × n      (::before = dot)
   ├─ time
   └─ div
      ├─ b
      └─ text
```

UNCLEAR: whether `.bc` is `<article>`, `<div>` or `<a>`. Nothing in this range says. Pick semantics in the markup spec.

### 7.3 Declarations (verbatim)

```css
.bento{display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:16px}
.bc{
  grid-column:span 4;
  display:flex; flex-direction:column;
  min-width:0;
  overflow:hidden;
  scroll-margin-top:84px;
}
.b5{grid-column:span 5}
.b7{grid-column:span 7}
.b12{grid-column:span 12}
.r2{grid-row:span 2}

.bc-v{
  flex:1;
  display:grid; align-content:center; justify-items:center;
  min-width:0; min-height:236px;
  padding:28px 24px;
  background:var(--well);
}
.bc-v>*{min-width:0}

.bc-t{padding:22px 26px 26px; border-top:1px solid var(--ol)}
.bc-t h3{display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px}
.bc-t h3 .ic{width:20px; height:20px}
.bc-t p{margin-top:6px; font-size:15px; line-height:1.55; color:var(--t3)}
.bc-t a{color:var(--t1); text-underline-offset:3px}
.bc-t .ticks{margin-top:14px}
.bc-top .bc-t{order:-1; border-top:0; border-bottom:1px solid var(--ol)}

.pan{
  width:100%; max-width:380px;
  padding:14px 16px;
  font-size:13px; line-height:1.45;
  color:var(--t2);
  text-align:left;
}
.pan-h{font-size:14px; font-weight:500; color:var(--t1)}
.note{
  margin-top:12px;
  padding:8px 10px;
  border-radius:var(--r2);
  background:rgba(var(--ink),.05);
  font-size:12.5px;
  color:var(--t3);
}
.bar{height:6px; margin:8px 0 14px; border-radius:3px; background:var(--s4); overflow:hidden}
.bar:last-child{margin-bottom:2px}
.bar i{display:block; width:var(--w); height:100%; border-radius:3px; background:var(--up)}
.kv>div{display:flex; justify-content:space-between; gap:12px; padding:8px 0; border-top:1px solid rgba(var(--ink),.09)}
.kv dt{color:var(--t4)}
.kv dd{color:var(--t1); font-variant-numeric:tabular-nums}
```

Timeline — file comment, verbatim: `A list of timed events with a dot in front of each`

```css
.tline{
  display:grid;
  width:100%; max-width:440px;
  padding:4px 16px;
  font-size:13.5px; line-height:1.45;
  color:var(--t2);
  text-align:left;
}
.tline li{
  position:relative;
  display:grid;
  grid-template-columns:70px minmax(0,1fr);
  gap:12px;
  padding:12px 0 12px 18px;
}
.tline li+li{border-top:1px solid rgba(var(--ink),.09)}
.tline li::before{
  content:"";
  position:absolute; left:0; top:18px;
  width:7px; height:7px;
  border-radius:50%;
  background:var(--up);
}
.tline li.late::before{background:var(--warn)}
.tline li.quiet::before{background:var(--ol2)}
.tline time{padding-top:2px; font:12px var(--mono); color:var(--t4)}
.tline b{display:block; font-weight:500; color:var(--t1)}
```

### 7.4 Implementation notes

- `.bc` has **no background, border or radius here.** Those come from a shared card/surface class defined elsewhere (sections 1–2). `.bc` only contributes span, flex column, clipping and scroll offset. Do not add visual chrome.
- `.bc{overflow:hidden}` is what makes the `--r4`-style card corners clip the `--well`. Keep it.
- `.bar i{width:var(--w)}` has **no fallback** — if `--w` is absent the width is invalid-at-computed-value-time and falls back to `auto`, which on a `display:block` child of a 6px-tall flexless box means full width. Always set `--w` inline.
- `.bar:last-child{margin-bottom:2px}` only fires when a `.bar` is genuinely the last child of `.pan` — adding a `.note` after it changes the spacing. Mind element order.
- `.kv>div` is a direct-child selector on wrapper `<div>`s inside a `<dl>` (valid HTML since the `<div>`-in-`<dl>` allowance). Do not flatten to bare `dt`/`dd`.
- `.b5`, `.b7`, `.b12`, `.r2` are **bare utility classes**, not `.bc` modifiers in the selector. In CSS Modules they need to be composable alongside `.bc` on the same element and they must win on source order — they appear after `.bc`, so keep that order in the stylesheet.
- `scroll-margin-top:84px` on both `.bc` and `.stage` is the sticky-nav offset for in-page anchors (60px bar + 24px breathing room).
