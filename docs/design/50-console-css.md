# 50 — Console CSS: §3 shell, §4 forms/dialog/toasts/palette, §5 pages outside the console

Source of truth: `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index-3.html`, lines **134–358**.
This is one single `<style>` block in `<head>`; the ranges below are the tail of it:

| Lines | Content |
| --- | --- |
| 134–234 | `/* ===== 3. Console shell ===== */` |
| 236–265 | `/* ===== 4. Forms, dialog, toasts, palette ===== */` |
| 267–298 | `/* ===== 5. Pages outside the console (plans, one-tap acknowledge), public status page, assistant, map ===== */` |
| 300–302 | `@keyframes turn`, `@keyframes evin`, reduced-motion kill switch |
| 303–316 | All five responsive breakpoints |
| 317–318 | `</style></head>` |
| 319–354 | `<body>` skeleton: SVG sprite, `#root`, `#dlg`, `#toasts`, `<noscript>` |
| 356–358 | Start of the app IIFE (`(() => { "use strict";`) — out of scope for this file |

### Tokens this file consumes but does NOT define

All of these come from §1/§2 (earlier in the same `<style>`, documented in `00-tokens-and-base.md`). Do not redefine them here:

`--bg --bgc --card --well --tile --float --s3 --s4 --ol --ol2 --hl --ink --t1 --t2 --t3 --t4 --up --upc --down --downc --warn --warnc --r2 --r3 --mono --serif --ease --tile-sh --float-sh`

Note the `…c` pairs are **raw RGB triplets** used inside `rgba()` (e.g. `rgba(var(--downc),.16)`), while the non-`c` name is a finished colour (`var(--down)`). `--ink` is likewise a triplet (`rgba(var(--ink),.04)`).

### Classes this file styles but does NOT define

These are defined earlier (§1/§2) and only *referenced* / *modified* here. The implementer must already have them: `.box`, `.btn`, `.ic`, `.dot`, `.lab`, `.tag`, `.kv`, `.st`, `.w`, `.hide-s`, `.sub`-adjacent typography, `h1`/`h2` scale.

### Browser-only / client-component surface in this range

| Thing | Why it is client-only |
| --- | --- |
| `<dialog id="dlg">` | needs `showModal()` / `close()` and `::backdrop`; React 19 still needs an effect + ref |
| `#toasts` (`role="status" aria-live="polite"`) | imperatively appended nodes, timers |
| `.pal` command palette | keyboard listener (⌘K / Ctrl-K implied by `.kbtn kbd`), focus trap, `.pal-i.on` roving selection |
| `.side.open` toggle + `.scrim` | click handlers, body-scroll-lock, matchMedia for the 900px breakpoint |
| `@media (prefers-reduced-motion:reduce)` | pure CSS, but any JS-driven animation must check `matchMedia` too |
| `backdrop-filter` on `.top` and `dialog::backdrop` | feature-detect if you care about older Safari (the `-webkit-` prefix is already present) |
| `.plot svg`, `.map svg`, `.wbars`, `.strip`, `.fall` | geometry comes from inline attributes/styles computed in JS — see the UNCLEAR notes |
| `#root` | the entire app is client-rendered into an empty div (see §6 below) |

---

# §3 — Console shell (lines 134–234)

Author's comment, line 134–135:

> `/* ===== 3. Console shell =====`
> `   The sidebar's header is as tall as the top bar, so their two hairlines meet. */`

This is a hard constraint: `.side-h` and `.top` are both `height:56px` with a `1px solid var(--ol)` bottom border. Keep them in sync.

## 3.1 App grid, sidebar, scrim

```css
.app{
  display:grid;
  grid-template-columns:236px minmax(0,1fr);
  min-height:100vh;
}
.side{
  position:sticky; top:0; z-index:30;
  display:flex; flex-direction:column;
  height:100vh;
  padding:0 10px 10px;
  border-right:1px solid var(--ol);
  background:var(--bg);
  overflow-y:auto;
}
.side-h{
  display:flex; align-items:center; flex:none;
  height:56px;
  margin:0 -10px;          /* bleeds through .side's 10px side padding */
  padding:0 18px;
  border-bottom:1px solid var(--ol);
}
.teamc{
  display:flex; align-items:center; justify-content:space-between; gap:8px;
  margin:12px 0 2px;
  padding:9px 10px;
  border-radius:var(--r2);
  background:var(--card);
  box-shadow:inset 0 0 0 1px var(--ol);
  color:var(--t1);
  font-size:13.5px;
}
.teamc b{font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nav-h{padding:16px 10px 6px;font-size:12px;color:var(--t4)}
.nl{
  display:flex; align-items:center; gap:10px;
  height:32px; margin:1px 0; padding:0 10px;
  border-radius:var(--r2);
  color:var(--t3);
  font-size:13.5px;
  text-decoration:none;
  transition:color .2s,background-color .2s;
}
.nl:hover{color:var(--t1);background:rgba(var(--ink),.04)}
.nl[aria-current]{color:var(--t1);background:rgba(var(--ink),.08)}
.nl .ic{width:16px;height:16px}
.cnt{
  margin-left:auto;
  min-width:20px; height:20px; padding:0 6px;
  border-radius:999px;
  background:rgba(var(--downc),.16);
  color:var(--down);
  font:500 12px/20px var(--mono);
  text-align:center;
}
.side-foot{display:grid;gap:10px;margin-top:auto;padding-top:14px}
.livep{display:flex;align-items:center;gap:8px;padding:0 10px;font-size:12.5px;color:var(--t4)}
.mec{
  display:flex; align-items:center; gap:10px;
  padding:10px 6px 2px 10px;
  border-top:1px solid var(--ol);
}
.mec div{flex:1;min-width:0;line-height:1.3}
.mec b{display:block;font-weight:500;color:var(--t1);font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mec span{font-size:12px;color:var(--t4)}
.iconb{color:var(--t3)}
.scrim{display:none}
```

**State / structure dependencies**

- `.nl[aria-current]` — attribute *presence*, not value. The active link must carry `aria-current="page"` (any value matches). In Next.js derive from `usePathname()`; that makes the nav a client component.
- `.side-foot{margin-top:auto}` requires `.side` to stay `display:flex;flex-direction:column` and `.side-foot` to be the **last** flex child, so the footer pins to the bottom of the 100vh column.
- `.cnt{margin-left:auto}` pushes the count badge to the right edge **inside `.nl`** (it is a flex child of the link).
- `.scrim` is `display:none` by default and only becomes visible via `.side.open+.scrim` at ≤900px (§R3). **`.scrim` must be the immediate next sibling of `.side` in the DOM.**
- `.side{height:100vh}` + `overflow-y:auto` → the sidebar scrolls independently. `position:sticky;top:0` is redundant with `height:100vh` in the desktop grid but matters because the mobile breakpoint swaps it to `position:fixed`.

**Implied DOM**

```html
<div class="app">
  <aside class="side">            <!-- + class "open" on mobile -->
    <div class="side-h">…brand / product mark…</div>

    <button class="teamc">        <!-- UNCLEAR: button or div; it has a justify-between
                                        layout implying <b>team name</b> + a chevron/.ic -->
      <b>Team name</b>
      <svg class="ic">…</svg>
    </button>

    <div class="nav-h">Group label</div>
    <nav>
      <a class="nl" href="…" aria-current="page">
        <svg class="ic"><use href="#i-pulse"/></svg>
        Monitors
        <span class="cnt">3</span>   <!-- optional -->
      </a>
      …
    </nav>
    <div class="nav-h">Second group label</div>
    <nav>…</nav>

    <div class="side-foot">
      <div class="livep"><span class="dot ok"></span>…status text…</div>
      <div class="mec">
        <!-- UNCLEAR: an avatar element almost certainly precedes the <div>,
             since .mec div{flex:1} and the row is a 10px-gap flex row -->
        <div>
          <b>User name</b>
          <span>user@example.com</span>
        </div>
        <button class="iconb"><svg class="ic">…</svg></button>
      </div>
    </div>
  </aside>

  <div class="scrim"></div>        <!-- MUST be .side's next sibling -->

  <div class="main">               <!-- UNCLEAR: no .main rule exists in §3.
                                        The second grid column is the top bar + page.
                                        A wrapper is needed because .top and .page are
                                        two separate blocks; it has no styles of its own. -->
    <header class="top">…</header>
    <main class="page">…</main>
  </div>
</div>
```

> **UNCLEAR: `.main`.** The task brief names a `.main` element, but **no `.main` selector exists anywhere in lines 134–358**. Either the wrapper is unstyled (a bare `<div>`/`<main>` relying on the grid cell) or it is styled outside this range. Ship it as a semantic, class-less wrapper unless a `.main` rule turns up in §1/§2.

## 3.2 Top bar

```css
.top{
  position:sticky; top:0; z-index:20;
  display:flex; align-items:center; gap:10px;
  height:56px; padding:0 28px;
  border-bottom:1px solid var(--ol);
  background:rgba(var(--bgc),.82);
  -webkit-backdrop-filter:saturate(1.4) blur(12px);
  backdrop-filter:saturate(1.4) blur(12px);
}
.crumbs{
  display:flex; align-items:center; gap:8px;
  min-width:0; margin-right:auto;
  color:var(--t4);
  white-space:nowrap; overflow:hidden;
}
.crumbs a{color:var(--t3);text-decoration:none}
.crumbs a:hover{color:var(--t1)}
.crumbs b{font-weight:500;color:var(--t1);overflow:hidden;text-overflow:ellipsis}
.kbtn{
  display:flex; align-items:center; gap:8px;
  width:250px; height:32px; padding:0 8px 0 10px;
  border:0; border-radius:var(--r2);
  background:var(--card);
  box-shadow:inset 0 0 0 1px var(--ol2);
  color:var(--t4);
  font-size:13px;
  cursor:pointer;
}
.kbtn:hover{color:var(--t2)}
.kbtn .ic{width:15px;height:15px}
.kbtn span{margin-right:auto}
kbd{padding:1px 6px;border-radius:5px;background:var(--s3);font:11px var(--mono);color:var(--t3)}
.menu-b{display:none}
```

- `.top` z-index 20 sits **below** `.side` (30) and below `.side.open+.scrim` (25) — so the open mobile drawer and its scrim both cover the top bar.
- `kbd` is a **bare element selector** → must go in the global stylesheet, not a CSS Module, or every `<kbd>` in the app loses it.
- `.crumbs{margin-right:auto}` is what pushes `.kbtn`, theme toggle, etc. to the right.
- `.menu-b` is `display:none` until ≤900px, where it becomes `display:grid` (§R3).
- `.top` background is a translucent `--bgc` triplet, so the blur actually reads. The `-webkit-` prefix is authored first; keep both.

**Implied DOM**

```html
<header class="top">
  <button class="iconb menu-b" aria-label="…">  <!-- UNCLEAR: exact classes/label; it is
                                                     hidden ≥901px and shown ≤900px -->
    <svg class="ic"><use href="#i-menu"/></svg>
  </button>
  <nav class="crumbs">
    <a href="…">Monitors</a>
    <span>/</span>                 <!-- UNCLEAR: separator glyph not in CSS -->
    <b>Current page</b>
  </nav>
  <button class="kbtn">
    <svg class="ic"><use href="#i-search"/></svg>
    <span>Search…</span>           <!-- UNCLEAR: exact placeholder copy -->
    <kbd>⌘K</kbd>                  <!-- UNCLEAR: exact key glyph -->
  </button>
  <!-- theme toggle etc. -->
</header>
```

> Both `.kbtn span` and `.kbtn kbd` are hidden at ≤900px and the button shrinks to a 32×32 icon square (§R3) — so the `<span>` and `<kbd>` must be real separate elements, not text nodes.

## 3.3 Page frame, page header, tabs

```css
.page{
  display:grid; gap:16px; align-content:start;
  width:min(100%,1200px);
  margin-inline:auto;
  padding:28px 28px 88px;
}
.ph{
  display:flex; flex-wrap:wrap; align-items:flex-end; justify-content:space-between;
  gap:14px 20px; margin-bottom:4px;
}
.ph h1{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.sub{
  display:flex; flex-wrap:wrap; align-items:center; gap:6px 8px;
  max-width:70ch; margin-top:10px;
  font-size:15px; color:var(--t3);
}
.tabs{display:flex;gap:2px;border-bottom:1px solid var(--ol);overflow-x:auto}
.tabs a{
  padding:10px 12px; margin-bottom:-1px;
  border-bottom:2px solid transparent;
  color:var(--t3); text-decoration:none; white-space:nowrap;
}
.tabs a:hover{color:var(--t1)}
.tabs a[aria-current]{color:var(--t1);border-color:var(--t1)}
```

- `.page` is the only vertical rhythm: a 16px grid gap between every direct child. Direct children are `.ph`, `.tabs`, `.box`, `.cols`, `.stats`, `.alertb`, … Do not add margins between them.
- Bottom padding 88px (72px at ≤900px) leaves room for the fixed `#toasts`.
- `.ph h1` wraps because a status `.tag`/`.dot` sits beside the title.
- `.tabs a{margin-bottom:-1px}` overlaps the container's hairline so the 2px active underline replaces it.
- `.tabs a[aria-current]` — again attribute presence.

## 3.4 Card internals

```css
.bh{
  display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between;
  gap:10px; min-height:54px; padding:10px 18px;
  border-bottom:1px solid var(--ol);
}
.bh h2{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.bb{padding:18px}
.cols{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(0,1fr);gap:16px;align-items:start}
.cols.eq{grid-template-columns:repeat(2,minmax(0,1fr))}
```

`.bh` = box header, `.bb` = box body. The 18px horizontal padding is deliberately the same as `.tbl th:first-child/td:first-child{padding-left:18px}` so a table lines up with the card header (author's comment at line 196).

```html
<section class="box">
  <div class="bh"><h2>Title <span class="tag">…</span></h2> <a class="btn">Action</a></div>
  <div class="bb">…</div>
</section>
```

## 3.5 Stats

```css
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px}
.stat{display:grid;gap:2px;padding:16px 18px}
.stat b{
  font-size:26px; line-height:1.15; letter-spacing:-.03em; font-weight:500;
  color:var(--t1); font-variant-numeric:tabular-nums;
}
.stat b.bad{color:var(--down)}
.stat small{font-size:12.5px;color:var(--t4)}
.stat a{color:var(--t2)}
```

`.stat` has no background of its own → it is used **together with `.box`** (`<div class="box stat">`). Auto-fit at 180px min means the column count is intrinsic; there is no breakpoint for `.stats`.

```html
<div class="stats">
  <div class="box stat"><b>99.98%</b><small>Uptime, 30 days</small></div>
  <div class="box stat"><b class="bad">2</b><small>Down now</small></div>
</div>
```

## 3.6 Monitors summary (`.sum-*`)

Author's comment, line 174:

> `/* The summary on Monitors: the state in one sentence, 90 days of uptime, six facts in a row */`

```css
.sum-top{
  display:grid;
  grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);
  gap:18px 44px; align-items:center;
  padding:22px 22px 20px;
}
.sum-s{
  display:flex; align-items:center; gap:12px;
  font-size:21px; line-height:1.25; font-weight:500; letter-spacing:-.02em;
  color:var(--t1);
}
.sum-s .dot{width:10px;height:10px;box-shadow:0 0 0 4px rgba(var(--ink),.08)}
.sum-s .dot.ok  {box-shadow:0 0 0 4px rgba(var(--upc),.16)}
.sum-s .dot.warn{box-shadow:0 0 0 4px rgba(var(--warnc),.16)}
.sum-s .dot.bad {box-shadow:0 0 0 4px rgba(var(--downc),.18)}
.sum-s+.lab{margin-top:6px}
.sum-u{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-bottom:8px}
.sum-u b{font:500 14px var(--mono);color:var(--t1)}
.sum-f{
  display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:1px;
  border-top:1px solid var(--ol);
  border-radius:0 0 13px 13px;
  background:var(--ol);          /* the 1px gap IS the hairline grid */
  overflow:hidden;
}
.sum-f>div{padding:14px 18px;background:var(--card)}
.sum-f dt{font-size:12.5px;color:var(--t4)}
.sum-f dd{
  margin-top:3px; font-size:15px; font-weight:500; color:var(--t1);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
  font-variant-numeric:tabular-nums;
}
.sum-f dd.bad{color:var(--down)}
.sum-f dd.warn{color:var(--warn)}
.sum-f dd a{text-decoration:none}
.sum-f dd a:hover{text-decoration:underline}
```

- `.sum-f` is a `<dl>` whose children are `<div>` wrappers each holding one `<dt>` + `<dd>`. The 1px grid `gap` over a `var(--ol)` background draws all internal hairlines at once — do **not** replace with borders.
- The hard-coded `13px` bottom radius is the card radius minus the 1px hairline; the same magic number appears in `.box>.scroll:last-child`. **UNCLEAR:** `--r3` (or whatever the `.box` radius token is) is presumably 14px; the author wrote `13px` literally in both places. Keep `13px`.
- Responsive: 6 → 3 columns at ≤1100px, → 2 columns at ≤560px (§R1, §R5). `.sum-top` collapses to 1 column at ≤1000px (§R2).

```html
<section class="box">
  <div class="sum-top">
    <div>
      <div class="sum-s"><span class="dot ok"></span>All 24 monitors are up.</div>
      <div class="lab">…secondary line…</div>
    </div>
    <div>
      <div class="sum-u"><span>Uptime, 90 days</span><b>99.982%</b></div>
      <div class="strip">…90 bars…</div>   <!-- UNCLEAR: .strip is 126px wide/20px tall;
                                                 for 90 days it is probably a wider variant
                                                 set inline, or a different element -->
    </div>
  </div>
  <dl class="sum-f">
    <div><dt>Checks today</dt><dd>12,480</dd></div>
    … six total …
  </dl>
</section>
```

> **UNCLEAR:** the exact copy for `.sum-s` / `.sum-f` labels lives in the JS templates (lines 356+), not in this CSS range.

## 3.7 Toolbar strip above a table

```css
.bar-t{
  display:flex; flex-wrap:wrap; align-items:center; gap:8px 10px;
  padding:12px 14px; border-bottom:1px solid var(--ol);
}
```

Holds `.in.q` (the flex-grow search field), `.in.sel` selects, and buttons.

## 3.8 Tables

Author's comment, line 189:

> `/* A table that is the first or the last thing in a card takes the card's corners, so a row's hover never pokes out */`

```css
.scroll{overflow-x:auto}
.box>.scroll:first-child{border-top-left-radius:13px;border-top-right-radius:13px}
.box>.scroll:last-child,
.box>:last-child>.scroll:last-child{border-bottom-left-radius:13px;border-bottom-right-radius:13px}

.tbl{width:100%;border-collapse:collapse;font-size:13.5px}
.tbl th{
  padding:10px 14px; border-bottom:1px solid var(--ol);
  font-size:12.5px; font-weight:400; color:var(--t4);
  text-align:left; white-space:nowrap;
}
.tbl td{
  padding:12px 14px;
  border-bottom:1px solid rgba(var(--ink),.06);
  vertical-align:middle;
  transition:background-color .15s;
}
.tbl th:first-child,.tbl td:first-child{padding-left:18px}
.tbl th:last-child, .tbl td:last-child {padding-right:18px}   /* in line with the card's header */
.tbl tr:last-child td{border-bottom:0}
.tbl .num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.tbl tr.go{cursor:pointer}
.tbl tr.go:hover td{background:rgba(var(--ink),.035)}
.tbl.sm th,.tbl.sm td{padding:6px 10px}
```

- The corner rules are **structural selectors on `.box`'s direct children.** `.box>:last-child>.scroll:last-child` covers the case where the scroller is wrapped (e.g. inside a `.bb` that is itself last). Any extra wrapper div you add in React will silently break the radius.
- `.tbl.sm` overrides padding but **not** the `:first-child`/`:last-child` 18px rules — those have the same specificity (0,2,1) vs `.tbl.sm th` (0,2,1), so **source order wins and `.tbl.sm` (line 200) comes after line 196** → in a `.tbl.sm`, first/last cells get `padding:6px 10px` on all sides *except* that the longhand `padding-left/right:18px` from line 196 loses to the later shorthand. Net: `.tbl.sm` cells are uniformly `6px 10px`. Verify when porting; do not reorder these two rules.
- `tr.go` = whole-row link. In React this needs a click handler + `role="link"`/keyboard support, or an `<a>` stretched inside the first cell. **UNCLEAR:** the HTML's accessibility approach for `tr.go` is not visible in this range.

```html
<section class="box">
  <div class="bar-t">…filters…</div>
  <div class="scroll">
    <table class="tbl">
      <thead><tr><th>Monitor</th><th>Last 60</th><th class="num">p95</th></tr></thead>
      <tbody>
        <tr class="go">
          <td><div class="nm"><span class="dot ok"></span><div><b>api.example.com</b><small>https://…</small></div></div></td>
          <td><div class="strip"><i class="ok"></i>…</div></td>
          <td class="num">142 ms</td>
        </tr>
      </tbody>
    </table>
  </div>
</section>
```

## 3.9 Name cell, strips, waterfall

```css
.nm{display:flex;align-items:center;gap:10px;min-width:0}
.nm b{font-weight:500;color:var(--t1)}
.nm small{
  display:block; max-width:34ch; font-size:12.5px; color:var(--t4);
  overflow:hidden; text-overflow:ellipsis; white-space:nowrap;
}

.strip{display:flex;gap:2px;width:126px;height:20px}
.strip i{flex:1;border-radius:1px;background:var(--s4)}
.strip i.ok  {background:var(--up);opacity:.85}
.strip i.bad {background:var(--down)}
.strip i.slow{background:var(--warn)}

.fall{display:flex;width:140px;height:8px;border-radius:2px;background:var(--s4);overflow:hidden}
.fall i:nth-child(1){background:var(--t4)}
.fall i:nth-child(2){background:var(--t3)}
.fall i:nth-child(3){background:var(--t2)}
.fall i:nth-child(4){background:var(--t1)}
```

- `.strip` is a fixed 126×20 box of equal-flex `<i>` bars; the bar count is whatever the markup contains (each gets `flex:1`). Default (no class) is the "no data" grey `--s4`.
- `.fall` is a **4-segment waterfall** (DNS / connect / TLS / transfer, darkening left→right). **UNCLEAR:** `.fall i` has no width/flex rule at all, so each segment's width must be supplied inline (`style="width:38%"` or `flex:…`) by the renderer. Treat segment widths as data-driven inline styles.

## 3.10 Empty state

```css
.empty{display:grid;justify-items:center;gap:6px;padding:44px 20px;text-align:center;color:var(--t4)}
.empty b{font-size:15px;font-weight:500;color:var(--t1)}
.empty p{max-width:48ch}
.empty .btn{margin-top:10px}
```

```html
<div class="empty">
  <b>Headline</b>
  <p>Explanation sentence.</p>
  <a class="btn">Call to action</a>
</div>
```
(Copy is generated in JS, not present in this range.)

## 3.11 Alert banner

```css
.alertb{
  display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between;
  gap:8px 16px; padding:12px 16px;
  border-radius:var(--r3);
  background:rgba(var(--downc),.08);
  box-shadow:inset 0 0 0 1px rgba(var(--downc),.25);
  color:var(--t1);
  text-decoration:none;             /* it is an <a> */
}
.alertb.warn{background:rgba(var(--warnc),.07);box-shadow:inset 0 0 0 1px rgba(var(--warnc),.25)}
.alertb>span:first-child{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
```

Default tone is **down/red**; `.warn` is the only modifier. `text-decoration:none` implies `<a class="alertb">`. Structure: first child `<span>` is the left cluster (dot + text + tag), second child is the right-hand meta/chevron.

## 3.12 Plot (latency chart)

```css
.plot{position:relative;height:190px;margin-top:6px}
.plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.gl{fill:none;stroke:var(--ol2);vector-effect:non-scaling-stroke}
.ln{fill:none;stroke:var(--up);stroke-width:1.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.ar{fill:rgba(var(--upc),.1)}
.band{fill:rgba(var(--downc),.3)}
.ymax{position:absolute;left:0;top:-4px;font:10.5px var(--mono);color:var(--t4)}
.axis-row{display:flex;justify-content:space-between;margin-top:6px;font:10.5px var(--mono);color:var(--t4)}
```

`.gl` grid lines, `.ln` the series line, `.ar` its area fill, `.band` a red incident band. `vector-effect:non-scaling-stroke` means the SVG uses a **non-uniform `viewBox` stretched by `width:100%;height:100%`** — strokes stay 1px/1.5px regardless. `.ymax` is positioned against `.plot` (the `position:relative` ancestor) and sits 4px above it.

```html
<div class="plot">
  <span class="ymax">500 ms</span>
  <svg viewBox="0 0 N 100" preserveAspectRatio="none">
    <path class="gl" …/><rect class="band" …/><path class="ar" …/><path class="ln" …/>
  </svg>
</div>
<div class="axis-row"><span>24h ago</span><span>now</span></div>
```
(**UNCLEAR:** axis labels' exact copy and the viewBox are produced in JS.)

## 3.13 Region rows, heartbeat timeline, copy row, event log

```css
.rg{
  display:grid; grid-template-columns:44px minmax(0,1fr) auto;
  align-items:center; min-height:38px;
  border-top:1px solid rgba(var(--ink),.08);
}
.rg:first-child{border-top:0}

.beats{position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));margin:6px 0}
.beats::before{content:"";position:absolute;left:7%;right:7%;top:9px;border-top:1px dashed var(--ol2)}
.beats li{position:relative;display:grid;justify-items:center;gap:6px;font-size:11.5px;color:var(--t4)}
.beats li::before{
  content:""; position:relative;
  width:19px; height:19px; border-radius:50%;
  background:var(--up);
  box-shadow:0 0 0 4px var(--card);   /* knocks a hole in the dashed line */
}
.beats li.miss::before{background:var(--down)}
.beats li.due::before{background:var(--card);box-shadow:inset 0 0 0 2px var(--ol2),0 0 0 4px var(--card)}

.copy{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}

pre.ev{
  padding:12px 14px; max-height:260px; overflow:auto;
  border-radius:var(--r2);
  background:var(--well);
  box-shadow:inset 0 0 0 1px var(--ol);
  font:12.5px/1.7 var(--mono);
  color:var(--t2);
  white-space:pre-wrap; word-break:break-word;
}
```

- `.beats` is **exactly 7 columns** (a week of cron heartbeats) — a `<ul>` with 7 `<li>`. The dashed connector is a pseudo-element inset 7% on each side (half a column) and the `0 0 0 4px var(--card)` ring on each dot masks the line behind it. **This means `.beats` must sit on a `var(--card)` background**; on `--well` or `--bg` the rings will show as wrong-coloured halos.
- `.beats li.due` = future/pending (hollow ring), `.miss` = missed (red), default = received (green).
- `.rg` three-column grid: 44px (flag/region code) | flexible (name/bar) | auto (value).
- `pre.ev` is the raw event JSON viewer; note `.copy` is the button row beneath it.

## 3.14 Screenshot figure (status-page preview)

```css
.shot svg{width:100%;height:auto;border-radius:var(--r2);box-shadow:var(--tile-sh)}
.shot figcaption{margin-top:6px}
.sh-bg {fill:#fff}
.sh-bar{fill:#e9e9e7}
.sh-c  {fill:#c9c9c5}
.sh-h  {font:600 15px Georgia,serif;fill:#111}
.sh-s  {font:10px sans-serif;fill:#666}
```

`.sh-*` are **hard-coded light-mode hex values** — this is a picture of a white status page, so it must NOT react to `html[data-theme="dark"]`. Keep the literal hexes; do not tokenise them. `.shot` is a `<figure>` containing an inline `<svg>` plus `<figcaption>`.

## 3.15 Escalation ladder and provider flow

```css
.esc{display:grid;gap:8px}
.esc li,.pflow li{display:grid;gap:6px;padding:12px 14px}
.esc li.ring{box-shadow:inset 0 0 0 1.5px var(--warn)}
.esc li.hit {box-shadow:inset 0 0 0 1.5px var(--up)}
.esc li.off,.esc li.idle{opacity:.55}
.esc li.ring .st{color:var(--warn)}
.esc li.hit  .st{color:var(--up)}

.pflow{display:flex;flex-wrap:wrap;gap:10px}
.pflow li{flex:1 1 220px;align-content:start}
.pflow .w{color:var(--t1)}
```

- `.esc li` / `.pflow li` have padding but no background → they are `<li class="box">` (or `.tile`) in the markup. **UNCLEAR:** which base class; `box-shadow:inset …` on `.ring`/`.hit` *replaces* any inset hairline the base class provides, which is consistent with `.box`'s 1px inset outline being overridden by a 1.5px coloured one.
- Four mutually-meaningful states on `.esc li`: `.ring` (currently paging, amber), `.hit` (acknowledged, green), `.off` and `.idle` (both 55% opacity).
- `.st` is the status line inside the item (defined in §1/§2).

---

# §4 — Forms, dialog, toasts, palette (lines 236–265)

## 4.1 Form grid and fields

```css
.f{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.f>*{grid-column:1/-1}
.f>.half{grid-column:span 1}

.fd{display:grid;gap:6px;align-content:start}
.fd label,.lbl{font-size:13px;color:var(--t2)}

.in{
  width:100%; height:38px; padding:0 12px;
  border:1px solid var(--ol2); border-radius:var(--r2);
  outline:0;
  background:var(--tile); color:var(--t1);
  font-size:14px;
  transition:border-color .2s,box-shadow .2s;
}
textarea.in{height:auto;padding:10px 12px;font:12.5px/1.6 var(--mono);resize:vertical}
.in::placeholder{color:var(--t4)}
.in:focus{border-color:var(--t1);box-shadow:0 0 0 3px rgba(var(--ink),.12)}
.in[aria-invalid="true"]{border-color:var(--down)}
.in[readonly]{color:var(--t3)}
.in.q  {flex:1 1 220px;height:34px}
.in.sel{width:auto;height:34px}
.in.sm {width:74px;height:30px;padding:0 8px}
.in.sm6{width:110px;height:32px}

.checks{display:flex;flex-wrap:wrap;gap:6px 14px}
.ck{display:inline-flex;align-items:center;gap:7px;min-height:26px;font-size:13.5px;color:var(--t2);cursor:pointer}
.ck input{width:16px;height:16px;accent-color:var(--t1)}

.hint{font-size:12.5px;color:var(--t4)}
.errm{font-size:12.5px;color:var(--down)}
.errm:empty{display:none}

.fa{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
```

**Critical cascade notes**

- `.f>*{grid-column:1/-1}` makes **every** direct child full-width; only `.half` opts into one column. `.f>.half` (0,2,0) beats `.f>*` (0,1,0). At ≤720px `.f>.half` reverts to `1/-1` (§R4).
- `outline:0` with a replacement focus ring (`box-shadow 0 0 0 3px rgba(var(--ink),.12)` + `border-color:var(--t1)`). **Accessibility:** this is only applied on `:focus`, not `:focus-visible` — reproduce as written, but consider that removing `outline` wholesale means keyboard focus on non-`.in` controls relies on §1/§2 rules outside this range.
- `.in[aria-invalid="true"]` — exact string value required, so React must render `aria-invalid="true"` (the string), not `aria-invalid={true}` collapsing to `""`. React renders `aria-invalid={true}` as `aria-invalid="true"`, so that is fine; `aria-invalid={false}` renders `"false"` and correctly does not match.
- `.errm:empty{display:none}` — the error paragraph is **always rendered** and emptied, never unmounted. Keep that pattern (`<p class="errm">{error}</p>` with `error` as `""`), otherwise the `:empty` rule is pointless. Note: whitespace inside the element defeats `:empty` — render `{error}` with no surrounding spaces or newlines inside the tag.
- `.in` is used on `<input>`, `<textarea>` (`textarea.in` resets the fixed height) and `<select>` (`.in.sel{width:auto}`). `.in.q` assumes a flex parent (`.bar-t`).
- `accent-color:var(--t1)` styles native checkboxes — no custom checkbox markup.

```html
<form class="f">
  <div class="fd half">
    <label for="name">Name</label>
    <input id="name" class="in" aria-invalid="false">
    <p class="hint">Helper text.</p>
    <p class="errm"></p>
  </div>
  <div class="fd">
    <span class="lbl">Notify via</span>
    <div class="checks">
      <label class="ck"><input type="checkbox">Email</label>
      <label class="ck"><input type="checkbox">Slack</label>
    </div>
  </div>
  <div class="fa"><button class="btn pri">Save</button><button class="btn">Cancel</button></div>
</form>
```
(`.btn pri` modifier name is **UNCLEAR** — `.btn` variants live outside this range.)

## 4.2 Dialog

```css
dialog{
  width:min(100% - 32px,560px);
  max-height:min(88vh,880px);
  padding:0; border:0; border-radius:16px;
  background:var(--card); color:var(--t2);
  box-shadow:inset 0 1px 0 var(--hl),var(--float-sh);
  overflow-y:auto;
}
dialog[open]{animation:evin .25s var(--ease)}
dialog.wide{width:min(100% - 32px,720px)}
dialog::backdrop{
  background:rgba(0,0,0,.62);
  -webkit-backdrop-filter:blur(3px);
  backdrop-filter:blur(3px);
}
.dh{
  position:sticky; top:0; z-index:1;
  display:flex; align-items:center; justify-content:space-between; gap:12px;
  padding:14px 14px 14px 20px;
  border-bottom:1px solid var(--ol);
  background:var(--card);
}
.db{padding:20px}
.ed{display:grid;gap:10px}
.ed li{display:grid;gap:10px;padding:12px 14px}
.ed-t{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr) auto;gap:10px;align-items:center}
```

- `dialog` is a **bare element selector** → global stylesheet. There is exactly one dialog node in the document (`<dialog id="dlg" aria-labelledby="dlg-t">`, line 352) whose contents are swapped by JS. In React, either keep one portal-mounted `<dialog>` or scope these styles globally.
- `aria-labelledby="dlg-t"` is on the **element**, so the dialog's title must always render with `id="dlg-t"` (it lives in `.dh`).
- `dialog[open]{animation:evin …}` only animates the dialog box, not the backdrop. There is no exit animation.
- Asymmetric `.dh` padding (`14px 14px 14px 20px`) — the 14px right is tighter because a close icon button sits there; the 20px left aligns with `.db`'s 20px.
- The dialog itself scrolls (`overflow-y:auto`) with a sticky header — `.db` must NOT be its own scroller.
- `width:min(100% - 32px, …)` needs the spaces around `-` (calc-style inside `min()`); do not minify them away.
- `.ed` = escalation/destination editor list inside a dialog; `.ed-t` is its 3-column row (label/select 220px · value 1fr · action auto). At ≤720px it drops to 2 columns and `.ed-t .checks` moves to a full-width second row (§R4).

```html
<dialog id="dlg" aria-labelledby="dlg-t">
  <div class="dh"><h2 id="dlg-t">Title</h2><button class="iconb"><svg class="ic"><use href="#i-x"/></svg></button></div>
  <div class="db">
    <ul class="ed">
      <li class="box">
        <div class="ed-t"><select class="in sel">…</select><input class="in"><button class="iconb">…</button>
          <div class="checks">…</div>   <!-- reflows to row 2 at ≤720px -->
        </div>
      </li>
    </ul>
  </div>
</dialog>
```

## 4.3 Toasts

```css
#toasts{
  position:fixed; right:16px; bottom:16px; z-index:90;
  display:grid; gap:8px;
  width:min(100% - 32px,400px);
}
.toast{
  display:flex; gap:10px; align-items:baseline;
  padding:12px 14px;
  border-radius:var(--r3);
  background:var(--float);
  box-shadow:var(--float-sh);
  color:var(--t1);
  font-size:13.5px;
  animation:evin .35s var(--ease) backwards;
}
.toast i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--t3)}
.toast.ok  i{background:var(--up)}
.toast.warn i{background:var(--warn)}
.toast.bad i{background:var(--down)}
```

- `#toasts` is an **ID selector** on a node that lives directly in `<body>` (line 353): `<div id="toasts" role="status" aria-live="polite"></div>`. Keep the id, the role and the aria-live — screen-reader announcement depends on the container existing in the DOM *before* children are appended.
- `animation:… backwards` applies the `from` state during the (zero) delay so the toast never flashes at full opacity.
- z-index 90 — above everything except whatever is ≥90 elsewhere. The native `<dialog>` top layer still paints above it.

## 4.4 Command palette and demo list

```css
.pal{display:grid;gap:2px;margin:10px 0}
.pal-i,.demo-i{
  display:flex; align-items:center; gap:10px;
  width:100%; min-height:38px; padding:6px 10px;
  border:0; border-radius:var(--r2);
  background:transparent; color:var(--t2);
  text-align:left; cursor:pointer;
}
.pal-i.on,.pal-i:hover,.demo-i:hover{background:var(--s3);color:var(--t1)}
.pal-i small{margin-left:auto;color:var(--t4)}

.demo-l{display:grid;gap:8px}
.demo-i{display:grid;gap:2px;padding:12px 14px;background:var(--tile);box-shadow:var(--tile-sh)}
.demo-i b{font-weight:500;color:var(--t1)}
.demo-i span{color:var(--t3);font-size:13px}
```

**Cascade gotcha:** `.demo-i` is declared twice. The later rule (line 265) overrides `display:flex`→`grid`, `padding:6px 10px`→`12px 14px`, and `background:transparent`→`var(--tile)`, but **keeps** `align-items:center`, `gap` is overridden to 2px, `width:100%`, `border:0`, `border-radius:var(--r2)`, `color:var(--t2)`, `text-align:left`, `cursor:pointer` from the shared rule. When splitting into CSS Modules, compose them in this order or flatten into one `.demoI` with the merged result:

```
display:grid; align-items:center; gap:2px; width:100%; min-height:38px;
padding:12px 14px; border:0; border-radius:var(--r2);
background:var(--tile); box-shadow:var(--tile-sh); color:var(--t2);
text-align:left; cursor:pointer;
```
(`align-items:center` on a grid still applies; `min-height:38px` is below the padded content height so it is inert.)

- `.pal-i.on` is the **keyboard-highlighted** row (roving selection), visually identical to `:hover`. Client-only state; pair with `aria-selected`/`aria-activedescendant`. **UNCLEAR:** the HTML's ARIA pattern for the palette is not in this range.
- `.pal-i small{margin-left:auto}` right-aligns the shortcut hint / section name.
- `.pal` lives inside the `<dialog>` (`.db`), given the `margin:10px 0`.

---

# §5 — Pages outside the console (lines 267–298)

Author's section title: `/* ===== 5. Pages outside the console (plans, one-tap acknowledge), public status page, assistant, map ===== */`

## 5.1 Bare page shell (plans, one-tap acknowledge, auth)

```css
.bare{display:flex;flex-direction:column;min-height:100vh}
.bare-top{
  display:flex; align-items:center; justify-content:space-between;
  width:min(100% - 40px,1160px); height:60px; margin-inline:auto;
}
.bare-in{
  display:grid; gap:18px; align-content:start;
  width:min(100% - 40px,440px);
  margin:clamp(28px,8vh,88px) auto 56px;
}
.bare-in.wide{width:min(100% - 40px,1040px)}
.pad{padding:22px}
```

- `.bare` replaces `.app` entirely — no sidebar, no `.top`. 60px header vs the console's 56px.
- Two content widths: 440px narrow (sign-in / acknowledge), 1040px wide (`.wide`, used by plans).
- `clamp(28px,8vh,88px)` top margin — `vh`, so it reacts to viewport height, not width.
- `.pad` is a generic 22px padding utility (pairs with `.box`).

```html
<div class="bare">
  <header class="bare-top">…logo… …right-hand link/theme toggle…</header>
  <div class="bare-in wide">
    <div class="ph"><h1>…</h1></div>
    <div class="plans">…</div>
  </div>
</div>
```

## 5.2 Plans

```css
.plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.pcard{display:flex;flex-direction:column;gap:16px;padding:22px}
.pcard.cur{box-shadow:inset 0 0 0 1.5px var(--t1)}
.pcard h2{font-family:var(--serif);font-size:26px;font-weight:400}
.pcard .kv{flex:1}
.price{font-size:22px;color:var(--t1)}
```

- Exactly **3 columns**, collapsing to 1 at ≤900px (§R3). No 2-column intermediate.
- `.pcard.cur` = the plan the team is on; the 1.5px inset ring replaces `.box`'s hairline.
- `.pcard .kv{flex:1}` pushes the CTA button to the bottom so all three cards align.
- `.pcard h2` is the only place in this range that uses `var(--serif)`.

```html
<div class="plans">
  <section class="box pcard cur">
    <h2>Plan name</h2>
    <div class="price">$0<span>/mo</span></div>   <!-- UNCLEAR: exact price markup/copy -->
    <dl class="kv">…feature rows…</dl>
    <button class="btn">Current plan</button>     <!-- UNCLEAR: exact copy -->
  </section>
  ×3
</div>
```

## 5.3 Public status page

```css
.pub{display:grid;gap:24px;width:min(100% - 40px,760px);margin:0 auto;padding:28px 0 72px}

.sp-ban{
  display:flex; align-items:center; gap:10px;
  padding:14px 16px; border-radius:var(--r2);
  background:rgba(var(--upc),.1);
  box-shadow:inset 0 0 0 1px rgba(var(--upc),.24);
  font-size:15px; font-weight:500; color:var(--up);
}
.sp-ban i{width:8px;height:8px;border-radius:50%;background:currentColor}
.sp-ban.warn {background:rgba(var(--warnc),.1);box-shadow:inset 0 0 0 1px rgba(var(--warnc),.26);color:var(--warn)}
.sp-ban.bad  {background:rgba(var(--downc),.1);box-shadow:inset 0 0 0 1px rgba(var(--downc),.26);color:var(--down)}
.sp-ban.quiet{background:var(--s3);box-shadow:none;color:var(--t1)}

.sp-row{padding:16px 0;border-top:1px solid var(--ol)}
.sp-l{display:flex;justify-content:space-between;gap:12px;margin-bottom:8px;color:var(--t1)}
```

- Default `.sp-ban` tone is **up/green**; three modifiers: `.warn`, `.bad`, `.quiet` (neutral, no ring).
- `.sp-ban i{background:currentColor}` — the dot inherits the banner's tone automatically; do not hard-code it per variant.
- Note the alpha asymmetry copied verbatim: ring alpha is `.24` for up but `.26` for warn and bad.
- `.sp-row` has a **top** border and vertical padding only (no horizontal) — it is a flush list inside `.pub`, not inside a card. The first `.sp-row` will show a top hairline (there is **no** `:first-child` reset here, unlike `.rg`). That is intentional — it separates the list from the section heading. Reproduce as written.
- `.sp-l` is the row's label line (name left, status/uptime right); the `.strip` or bar goes beneath it, hence `margin-bottom:8px`.

```html
<div class="pub">
  <div class="sp-ban"><i></i>All systems operational</div>   <!-- UNCLEAR: exact copy -->
  <section>
    <div class="sp-row">
      <div class="sp-l"><span>API</span><span>99.98%</span></div>
      <div class="strip">…</div>
    </div>
    …
  </section>
</div>
```

## 5.4 Assistant chat

```css
.chat{display:grid;gap:10px;min-height:120px;margin-bottom:14px}
.bub{padding:11px 14px;border-radius:14px;font-size:14px;line-height:1.5}
.bub.me {justify-self:end;  max-width:80%; border-bottom-right-radius:4px; background:var(--t1); color:var(--bg)}
.bub.bot{justify-self:start;max-width:88%; border-bottom-left-radius:4px;  background:var(--tile); box-shadow:var(--tile-sh)}

.planc{display:grid;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid rgba(var(--ink),.09)}
.planc b{font-weight:500;color:var(--t1)}
.plan li{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline}
.plan li::before{content:"+";font:500 12px var(--mono);color:var(--up)}
.sugg{display:flex;flex-wrap:wrap;gap:8px;align-content:start}
.askf .in{flex:1 1 240px}
```

- `.bub.me` inverts: `background:var(--t1)` / `color:var(--bg)` — in dark mode that is a light bubble with dark text. The tail is faked by a 4px corner on the speaking side.
- `.bub` has **no** colour of its own; `.me`/`.bot` are required. A bare `.bub` would be transparent.
- `.planc` is the "here's what I'll do" block appended inside a `.bot` bubble (note the `rgba(var(--ink),.09)` divider — works on both bubble backgrounds).
- `.plan li::before{content:"+"}` — a literal plus sign as the bullet, mono, green. **This is a visible character for screen readers in some engines**; consider `aria-hidden` wrapper or leave as pseudo-content (pseudo-content is generally not announced by modern SRs — fine as-is).
- `.sugg` is the suggested-prompt chip row; `.askf` is the composer form (`display:flex` must come from §1/§2 or from a parent utility — **UNCLEAR: `.askf` itself has no rule here**, only `.askf .in`, so `.askf` must already be a flex container via another class such as `.copy` or an inline `form` utility).

```html
<div class="chat">
  <div class="bub me">User question verbatim</div>
  <div class="bub bot">
    Answer text.
    <div class="planc">
      <b>Plan</b>
      <ul class="plan"><li>Create a monitor for …</li><li>…</li></ul>
    </div>
  </div>
</div>
<div class="sugg"><button class="btn">Suggested prompt</button>…</div>
<form class="askf …"><input class="in" placeholder="…"><button class="btn"><svg class="ic"><use href="#i-send"/></svg></button></form>
```
(All chat copy is generated in JS — **not** in this range.)

## 5.5 Map

```css
.map{position:relative;width:100%;max-width:720px;margin:0 auto}
.map svg{width:100%;height:auto;overflow:visible}
.land{fill:none;stroke:var(--ol2);stroke-width:4.6;stroke-linecap:round;stroke-dasharray:0 10}
.mk-d{fill:var(--up)}
.mk-h{fill:var(--up);opacity:.2}
.mk-d.warn,.mk-h.warn{fill:var(--warn)}
.mk-d.bad, .mk-h.bad {fill:var(--down)}
.mk-l{
  position:absolute;
  display:inline-flex; align-items:center; gap:7px;
  padding:3px 10px; border-radius:999px;
  background:var(--float); box-shadow:var(--float-sh);
  font-size:12px; color:var(--t2); white-space:nowrap;
  transform:translate(13px,-50%);
}
.mk-l b{font:500 12px var(--mono);color:var(--t1)}
.mk-l.lf{transform:translate(calc(-100% - 13px),-50%)}
```

- **The continents are a dotted stroke, not a fill:** `stroke-dasharray:0 10` + `stroke-linecap:round` + `stroke-width:4.6` renders a path as a row of 4.6px dots every 10px. Keep all four declarations together or the map disappears.
- `.mk-d` = marker dot, `.mk-h` = its 20%-opacity halo. Tone modifiers `.warn` / `.bad` apply to both.
- `.mk-l` labels are **HTML positioned absolutely over the SVG** (hence `.map{position:relative}`); each needs inline `left`/`top` percentages from JS. `.lf` flips the label to the left of its dot. Labels are `display:none` at ≤720px (§R4), so the map must still be readable without them.
- `overflow:visible` on the SVG lets halos bleed past the viewBox.

```html
<div class="map">
  <svg viewBox="…"><path class="land" d="…"/>
    <circle class="mk-h" …/><circle class="mk-d" …/>
    <circle class="mk-h bad" …/><circle class="mk-d bad" …/>
  </svg>
  <span class="mk-l"    style="left:62%;top:38%"><b>142 ms</b>Frankfurt</span>
  <span class="mk-l lf" style="left:22%;top:44%"><b>88 ms</b>Virginia</span>
</div>
```
(**UNCLEAR:** label order/copy and coordinate values come from JS.)

## 5.6 Weekly bars

```css
.wbars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;align-items:end;height:110px}
.wbars i{min-height:2px;border-radius:2px 2px 0 0;background:var(--ol2)}
.wbars i.on{background:var(--t1)}
```

Exactly **12 columns**, 110px tall, bars bottom-aligned. `min-height:2px` keeps a zero value visible. **UNCLEAR:** each `<i>`'s height must come from an inline style (`style="height:64%"`); there is no height rule.

---

# Animations and the reduced-motion kill switch (lines 300–302)

```css
@keyframes turn{to{transform:rotate(360deg)}}
@keyframes evin{from{opacity:0;transform:translateY(6px)}}

@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important}
}
```

- `turn` is the spinner (its consumer is in §1/§2, not here).
- `evin` ("enter view in") is used by `dialog[open]` (.25s) and `.toast` (.35s, `backwards`). It is a **one-sided keyframe** — only `from` is declared, so the `to` state is each element's computed value.
- The reduced-motion block is a universal `!important` override and must be the **last** thing in the global stylesheet, after every module, or `!important` ties get decided by source order. In a CSS-Modules build, put it in `globals.css` and import that last.

---

# Responsive breakpoints (lines 303–316)

All five are `max-width` (desktop-first). Port them as-is; do not convert to min-width without re-deriving every value.

### R1 — `@media (max-width:1100px)`
```css
.sum-f{grid-template-columns:repeat(3,minmax(0,1fr))}
```
Six summary facts → 3 columns (2 rows).

### R2 — `@media (max-width:1000px)`
```css
.cols,.cols.eq,.sum-top{grid-template-columns:minmax(0,1fr)}
```
Both two-column layouts and the monitor summary head stack. Note `.cols.eq` is listed explicitly because `.cols.eq` (0,2,0) would otherwise beat a `.cols`-only override.

### R3 — `@media (max-width:900px)` — the sidebar becomes a drawer
```css
.app{grid-template-columns:minmax(0,1fr)}
.side{
  position:fixed; inset:0 auto 0 0; width:264px;
  transform:translateX(-102%);
  transition:transform .22s var(--ease);
}
.side.open{transform:none;box-shadow:var(--float-sh)}
.side.open+.scrim{display:block;position:fixed;inset:0;z-index:25;background:rgba(0,0,0,.5)}
.menu-b{display:grid}
.kbtn{width:32px;padding:0;justify-content:center}
.kbtn span,.kbtn kbd{display:none}
.top{padding:0 14px}
.page{padding:20px 14px 72px}
.plans{grid-template-columns:minmax(0,1fr)}
```

Everything that changes at 900px:

| Selector | Desktop | ≤900px |
| --- | --- | --- |
| `.app` | `236px minmax(0,1fr)` | single column |
| `.side` | sticky, 236px grid cell, `height:100vh`, `padding:0 10px 10px` | `position:fixed; inset:0 auto 0 0; width:264px`, slid out by `translateX(-102%)`, `.22s var(--ease)` |
| `.side.open` | n/a | `transform:none` + `box-shadow:var(--float-sh)` |
| `.scrim` | `display:none` | `display:block` **only** when preceded by `.side.open`; fixed full-screen, `z-index:25`, `rgba(0,0,0,.5)` |
| `.menu-b` | `display:none` | `display:grid` |
| `.kbtn` | 250px wide, `padding:0 8px 0 10px` | 32px square, `padding:0`, `justify-content:center` |
| `.kbtn span`, `.kbtn kbd` | visible | `display:none` |
| `.top` padding | `0 28px` | `0 14px` |
| `.page` padding | `28px 28px 88px` | `20px 14px 72px` |
| `.plans` | 3 columns | 1 column |

Notes:
- **`-102%`, not `-100%`** — the extra 2% hides the drawer's own box-shadow.
- `.side` keeps `height:100vh` from the base rule; `inset:0 auto 0 0` pins top/bottom anyway.
- The `.side.open+.scrim` adjacent-sibling selector is the whole mechanism — **`.scrim` must immediately follow `.side`** and `.open` must be toggled on `.side` itself (not on `body` or a wrapper).
- `.side` z-index stays 30, scrim 25, top bar 20 → correct stacking.
- The `.kbtn` icon (`.ic`, 15px) survives; only the label and `<kbd>` go.
- Nothing here locks body scroll — if that is wanted it is JS, and it is not specified in this range (**UNCLEAR**).

### R4 — `@media (max-width:720px)`
```css
.hide-s{display:none}
.f>.half{grid-column:1/-1}
.ed-t{grid-template-columns:minmax(0,1fr) auto}
.ed-t .checks{grid-column:1/-1;grid-row:2}
.mk-l{display:none}
```
- `.hide-s` = "hide on small" utility (defined elsewhere; used on table columns and secondary chrome).
- Form half-width fields go full width.
- `.ed-t` drops its 220px first column to two columns and reflows `.checks` to a full-width second row.
- Map labels disappear entirely.

### R5 — `@media (max-width:560px)`
```css
.sum-f{grid-template-columns:repeat(2,minmax(0,1fr))}
.sum-top{padding:18px 16px 16px}
.sum-f>div{padding:12px 16px}
```
Summary facts → 2 columns (3 rows) and both paddings tighten.

### Breakpoint summary

| Width | `.sum-f` cols | `.cols`/`.sum-top` | sidebar | `.plans` | misc |
| --- | --- | --- | --- | --- | --- |
| >1100 | 6 | 2-col | fixed rail | 3 | — |
| ≤1100 | 3 | 2-col | rail | 3 | — |
| ≤1000 | 3 | 1-col | rail | 3 | — |
| ≤900 | 3 | 1-col | **drawer + scrim** | 1 | compact top/page/kbtn, menu button |
| ≤720 | 3 | 1-col | drawer | 1 | `.hide-s` off, `.half` full, `.ed-t` 2-col, map labels off |
| ≤560 | **2** | 1-col | drawer | 1 | tighter summary padding |

---

# §6 — Document skeleton and icon sprite (lines 319–354)

These sit outside the styles but the components above depend on them.

## 6.1 Body skeleton

```html
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true"> … 28 <symbol>s … </svg>

<div id="root"></div>
<dialog id="dlg" aria-labelledby="dlg-t"></dialog>
<div id="toasts" role="status" aria-live="polite"></div>
<noscript><p style="padding:24px">These pages need JavaScript.</p></noscript>
```

Verbatim copy, the only user-visible string in the static HTML:

> **These pages need JavaScript.**

- `#root`, `#dlg`, `#toasts` are **siblings of each other**, all direct children of `<body>`. `#dlg` and `#toasts` are outside `#root` — in Next.js render them via `createPortal(…, document.body)` from a client component, or put them in the root layout *after* `{children}`.
- The sprite `<svg>` has `width="0" height="0" style="position:absolute" aria-hidden="true"` — keep all four or it will take layout space / be announced.
- The `<noscript>` block uses an inline style (`padding:24px`).

## 6.2 Icon sprite — all 28 symbol ids (lines 321–348)

Every symbol is `viewBox="0 0 24 24"`. Stroke/fill comes from the consuming `.ic` class in §1/§2 (**UNCLEAR:** presumably `fill:none;stroke:currentColor` with a stroke-width — `#i-play` and `#i-check` suggest a mixed set, `#i-play`'s `M8 5.5v13l10.5-6.5z` is a closed shape that reads as a triangle either way).

| id | geometry (verbatim) |
| --- | --- |
| `i-mail` | `<rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="m4.5 8.5 7.5 5 7.5-5"/>` |
| `i-hash` | `<path d="M9.5 4 8 20M16 4l-1.5 16M4.5 9.5H20M4 14.5h15.5"/>` |
| `i-headset` | `<path d="M5 13v-1a7 7 0 0 1 14 0v1"/><rect x="3.5" y="13" width="3.5" height="5.5" rx="1.5"/><rect x="17" y="13" width="3.5" height="5.5" rx="1.5"/>` |
| `i-bell` | `<path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>` |
| `i-bubble` | `<path d="M6 4.5h12A2.5 2.5 0 0 1 20.5 7v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20v-3.5H6A2.5 2.5 0 0 1 3.5 14V7A2.5 2.5 0 0 1 6 4.5Z"/>` |
| `i-phone` | `<path d="M8.6 4.5H6.5a2 2 0 0 0-2 2.2c.5 6.6 5.7 11.8 12.3 12.3a2 2 0 0 0 2.2-2v-2.1a1.5 1.5 0 0 0-1.1-1.45l-2.6-.75a1.5 1.5 0 0 0-1.5.4l-.9.9a9.5 9.5 0 0 1-4.4-4.4l.9-.9a1.5 1.5 0 0 0 .4-1.5l-.75-2.6A1.5 1.5 0 0 0 8.6 4.5Z"/>` |
| `i-hook` | `<path d="M9 7.5H7.5a4.5 4.5 0 0 0 0 9H9M15 7.5h1.5a4.5 4.5 0 0 1 0 9H15M8.5 12h7"/>` |
| `i-users` | `<circle cx="9" cy="8.5" r="3.2"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0M15.5 5.6a3.2 3.2 0 0 1 0 5.8M18 14a6.2 6.2 0 0 1 3.5 5.5"/>` |
| `i-check` | `<path d="M4.5 12.5 9.5 17.5 19.5 7"/>` |
| `i-play` | `<path d="M8 5.5v13l10.5-6.5z"/>` |
| `i-sun` | `<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>` |
| `i-moon` | `<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/>` |
| `i-send` | `<path d="M20 4 3.5 10.5l6.5 3 3 6.5zM10 13.5 20 4"/>` |
| `i-code` | `<path d="m8.5 7.5-4.5 4.5 4.5 4.5M15.5 7.5l4.5 4.5-4.5 4.5M13.5 5l-3 14"/>` |
| `i-lock` | `<rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>` |
| `i-clock` | `<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>` |
| `i-chart` | `<path d="M4 19.5h16M7 16v-4M12 16V7M17 16V9.5"/>` |
| `i-page` | `<path d="M7 3.5h7l4.5 4.5v10a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18V6A2.5 2.5 0 0 1 7 3.5Z"/><path d="M13.5 3.5v5h5M8.5 13h7M8.5 16.5H13"/>` |
| `i-plug` | `<path d="M9 3.5v4M15 3.5v4M6.5 7.5h11V11a5.5 5.5 0 0 1-11 0zM12 16.5v4"/>` |
| `i-spark` | `<path d="m12 4 1.8 4.7 4.7 1.8-4.7 1.8L12 17l-1.8-4.7-4.7-1.8 4.7-1.8zM18.5 15.5v4M16.5 17.5h4"/>` |
| `i-pulse` | `<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>` |
| `i-gear` | `<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.5"/><circle cx="9" cy="17" r="2.5"/>` |
| `i-search` | `<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>` |
| `i-plus` | `<path d="M12 5v14M5 12h14"/>` |
| `i-x` | `<path d="M6 6l12 12M18 6 6 18"/>` |
| `i-menu` | `<path d="M4 7h16M4 12h16M4 17h16"/>` |
| `i-copy` | `<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5v-2a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>` |
| `i-out` | `<path d="M14 4.5h3.5a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14M10 8l-4 4 4 4M6 12h9"/>` |

Usage is `<svg class="ic"><use href="#i-name"/></svg>`. **In Next.js the sprite must be inlined in the server-rendered layout** (a `<use href="/sprite.svg#i-name">` external reference works but costs a request and breaks `currentColor` in some browsers when cross-origin).

---

# Porting checklist / traps

1. `kbd`, `dialog`, `.in::placeholder` are element-level selectors → **globals.css**, not a module.
2. `#toasts` and `#dlg` are ID selectors on body-level nodes → globals.css + portal.
3. `.side.open + .scrim` — adjacent sibling; the two nodes cannot be wrapped separately.
4. `.box>.scroll:first-child` / `.box>:last-child>.scroll:last-child` — direct-child structural selectors; extra React wrapper divs break the card corners.
5. `.errm:empty` — render the element always, with no whitespace inside.
6. `.demo-i` is declared twice (lines 263 and 265); merge in order.
7. `13px` appears literally in `.sum-f` and the `.box>.scroll` corner rules — keep the magic number, it is card-radius-minus-hairline.
8. `.f>*{grid-column:1/-1}` means every new child of `.f` is full width unless it has `.half`.
9. The reduced-motion `!important` block must stay last in the cascade.
10. Geometry supplied by inline styles (not CSS): `.fall i` widths, `.wbars i` heights, `.mk-l` left/top, `.plot svg` viewBox/paths, `.strip` bar count.
11. `.sum-f` relies on `gap:1px` over a `var(--ol)` background to draw its hairlines — do not swap to borders, the corners will break.
12. `.beats li::before` rings are `var(--card)`-coloured; `.beats` only works on a card background.
13. `.sh-*` hexes are intentionally theme-independent (a picture of a white page).
14. Every `aria-current` selector matches on **presence**, so `aria-current="false"` would still match — render the attribute only on the active item.
