# Home CSS — Part 3: Motion, Responsive Cascade, Light-Theme Phones, Backdrop

Source of truth: `temp/index.html` lines **694–1035**.
Covers style sections **15 (Motion)**, **16 (Smaller screens)**, **17 (The two phones in the light theme)**,
**18 (The backdrop)**, and the whole separate `<style id="upcause-backdrop">` block (lines 900–1035).

Everything below is reproduced literally. Property order inside a rule is preserved. Nothing has been
invented; where the source is ambiguous it is flagged `UNCLEAR:`.

Tokens referenced but **defined outside this range** (sections 1–14 of the same file): `--ink`, `--bg`,
`--card`, `--well`, `--ol`, `--ol2`, `--t2`, `--t3`, `--t4`, `--mono`, `--ios`, `--ease`, `--pad`, `--s`,
`--warnc`, `--downc`, `--endc`, `--glow-band`, `--d`, `--p`. Do **not** redefine them here.

---

## 0. Where this CSS lives, and the two-stylesheet cascade

There are **two separate `<style>` elements**:

1. The main stylesheet (sections 1–18), ending at line 899 `</style>`.
2. `<style id="upcause-backdrop">` (lines 900–1035), which comes **after** and therefore **overrides**
   same-specificity rules from section 18.

This is load-bearing. Several selectors are declared in **both** blocks (`.hero`, `.end`, `.cmp::before`,
`.bc-v`, `.sec`, `main`, `.nav`, `.dock`, `body`). In CSS Modules you must preserve the later-wins order,
or re-flatten the rules by hand. The known overrides are called out in §4.9.

Recommended port: keep them as two ordered chunks, e.g. `home.module.css` then `backdrop.module.css`
imported in that order — but because many selectors are **global/structural** (`body`, `html[data-theme]`,
`main`, `@keyframes`) a global stylesheet is more faithful than CSS Modules for the backdrop block.

---

## 1. Section 15 — Motion

> Comment (verbatim):
> `One entrance when the page loads (.rise, on the hero text only). Everything else moves only in
> answer to something the visitor did, or to play the demo incident.`

### 1.1 Keyframes declared in section 15 (all 9, full frame lists)

```css
@keyframes turn  { to   { transform: rotate(360deg) } }
@keyframes prog  { to   { transform: scaleX(1) } }
@keyframes evin  { from { opacity: 0; transform: translateY(6px) } }
@keyframes ring  { from { box-shadow: 0 0 0 0  rgba(var(--ink),  .55) }
                   to   { box-shadow: 0 0 0 10px rgba(var(--ink), 0)   } }
@keyframes ringw { from { box-shadow: 0 0 0 0  rgba(var(--warnc), .5)  }
                   to   { box-shadow: 0 0 0 12px rgba(var(--warnc), 0)  } }
@keyframes dash  { to   { stroke-dashoffset: -9 } }
@keyframes blink { 50%  { opacity: .3 } }
@keyframes tick  { from { transform: translateY(-10%); opacity: .25 } }
@keyframes rise  { from { opacity: 0; transform: translateY(14px) } }
```

Note `turn`, `prog`, `evin`, `ring`, `ringw`, `dash`, `blink`, `tick` have **no consumer inside lines
694–1035** — they are applied by rules in sections 1–14 and/or by the script. Keep them global and
un-hashed (CSS Modules will rename `@keyframes` names; either use `:global(@keyframes turn)` or put all
keyframes in a global stylesheet).

### 1.2 The one entrance animation

```css
.rise { animation: rise .8s var(--ease) backwards; animation-delay: var(--d, 0s) }
```

- `backwards` fill: the element sits at the `from` state before the delay elapses.
- Per-element stagger comes from an inline `--d` custom property on the element (default `0s`).
- `--ease` is the shared easing token from section 1.

### 1.3 Reduced motion (line 707) — global kill switch

```css
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto }
  *, *::before, *::after { animation: none !important; transition: none !important }
}
```

**Critical:** this is `!important` and applies to `*`, `*::before`, `*::after`. Because of `!important`
it still beats every animation/transition declared **later** in the backdrop block (`au-a`, `au-b`,
`au-c`, `twinkle`, `travel`, `alarm`, the scroll-driven `dawn`, and the `.stage` / `#sim` / `.au-spot` /
`.glow-band canvas` / `.dock` opacity transitions). Do not reorder it after the backdrop block, and do not
drop the `!important`.

`animation: none !important` also disables the scroll-timeline `dawn` animation on `body::after`, so under
reduced motion `body::after` stays at `opacity:0` (its static value) — the dawn layer never appears.

### 1.4 Every other animation / transition declaration in range

| Selector | Declaration | Source line |
|---|---|---|
| `.rise` | `animation: rise .8s var(--ease) backwards; animation-delay: var(--d,0s)` | 706 |
| `.dock` (inside `@media (max-width:720px)`) | `transition: opacity .2s` | 756 |
| `body::after` (inside `@supports (animation-timeline:scroll())`) | `animation: dawn linear both; animation-timeline: scroll(root block)` | 934 |
| `.au-1` | `animation: au-a 46s ease-in-out infinite alternate` | 951 |
| `.au-2` | `animation: au-b 62s ease-in-out infinite alternate` | 952 |
| `.au-3` | `animation: au-c 13s ease-in-out infinite alternate` | 953 |
| `.star-a` | `animation: twinkle 4.8s ease-in-out infinite alternate` | 959 |
| `.star-b` | `animation: twinkle 6.6s ease-in-out -2.4s infinite alternate` (negative delay = starts mid-cycle) | 960 |
| `.au-spot` | `transition: opacity .5s` | 965 |
| `.atmo.is-idle .au`, `.atmo.is-idle .au-stars` | `animation-play-state: paused` | 967 |
| `.stage::before`, `.stage::after` | `transition: opacity 1s var(--ease)` | 973 |
| `.via::after` | `animation: travel 2.6s cubic-bezier(.45,0,.55,1) infinite` | 991 |
| `#sim:has(.nd.ringing)::before` | `animation: alarm 1.4s ease-in-out infinite` | 998 |
| `.glow-band canvas` | `transition: opacity .8s` | 1021 |

### 1.5 Keyframes declared in the backdrop block (all 6, full frame lists)

```css
@keyframes dawn    { 0%, 55% { opacity: 0 }  100% { opacity: 1 } }
@keyframes au-a    { from { transform: translateX(-5%) skewX(-7deg) }
                     to   { transform: translateX(5%)  skewX(5deg)  } }
@keyframes au-b    { from { transform: translateX(6%)  skewX(8deg)  }
                     to   { transform: translateX(-6%) skewX(-4deg) } }
@keyframes au-c    { from { opacity: .65 } to { opacity: 1 } }
@keyframes twinkle { from { opacity: .25 } to { opacity: 1 } }
@keyframes travel  { 0%      { transform: translateY(-28px); opacity: 0 }
                     25%,75% { opacity: 1 }
                     100%    { transform: translateY(76px);  opacity: 0 } }
@keyframes alarm   { 50% { opacity: .4 } }
```

**Browser-only / progressive enhancement:** `animation-timeline: scroll(root block)` is wrapped in
`@supports (animation-timeline: scroll())`. It is pure CSS scroll-driven animation — no JS, no
IntersectionObserver. Where unsupported, `body::after` simply stays `opacity:0`. Next.js SSR is fine;
no client component needed for this one.

---

## 2. Section 16 — Smaller screens (the complete responsive cascade)

Listed in **source order**. Later blocks override earlier ones where they overlap, and `max-width`
queries stack (a 500px viewport matches 1099, 900, 780, 720 and 560 simultaneously).

### 2.1 `@media (min-width: 720px)` — line 710
```css
.wrap, .nav-in { width: min(100% - 64px, 1160px) }
```
(Below 720px the base rule from section 1 applies — gutter is narrower there. UNCLEAR: the base value is
outside this range; read §1 of the file.)

### 2.2 `@media (max-width: 1099px)` — lines 711–717
> Comment: `No room beside the phones: the lines go, and the four questions sit in a row underneath`
```css
.cmp   { width: 700px }
.wires { display: none }
.calls { position: static; display: grid;
         grid-template-columns: repeat(4, minmax(0,1fr));
         gap: 20px; width: auto; height: auto; margin-top: 4px }
.calls li { position: static }
```
The `.wires` SVG (the four connector lines from the questions to the alert) is removed entirely here, so
the four `.calls` items go from absolutely positioned around the phones to a 4-up grid underneath.

### 2.3 `@media (max-width: 900px)` — lines 718–740
```css
.nav-links { display: none }
.menu      { display: block }
h1 br      { display: none }

.head, .app, .calc, .tk3, .split { grid-template-columns: minmax(0,1fr) }

.steps { grid-template-columns: repeat(2, minmax(0,1fr)) }
.step::after, .prog { right: 8px }
.steps li:last-child .step::after,
.steps li:last-child .prog { display: block }

.side { border-left: 0; border-top: 1px solid rgba(var(--ink), .09) }

.strip, .rules { grid-template-columns: repeat(2, minmax(0,1fr)) }
.strip > div:nth-child(3)     { border-left: 0 }
.strip > div:nth-child(n+3)   { border-top: 1px solid var(--ol) }

.bc, .b5, .b7, .fc, .c5, .c7 { grid-column: 1 / -1 }
.r2 { grid-row: auto }
#ch .bc:nth-child(2) { order: -1 }   /* the channel buttons come first, with the alert right under them */

.split-h { position: static }
.flow    { grid-template-columns: minmax(0,1fr) }
.wire    { justify-self: center; width: 2px; height: 32px; margin: 8px 0 }
.wire i  { transform: scaleY(var(--p, 0)); transform-origin: 50% 0 }
.wire span { left: 14px; bottom: auto; top: 50%; transform: translateY(-50%) }

.foot-grid  { grid-template-columns: repeat(2, minmax(0,1fr)) }
.foot-brand { grid-column: 1 / -1 }
```
Key behaviour changes:
- Desktop nav links hide; the hamburger `.menu` appears. (Its toggle JS lives outside this range.)
- `.wire` flips from a **horizontal** connector to a **vertical** one: the fill `i` switches from an
  X-axis scale to `scaleY(var(--p,0))` driven by the same `--p` progress variable, with origin at the top.
  Its label `span` moves from below to vertically centred at `left:14px`.
- The last step's trailing rule/progress bar, normally hidden, is re-shown because the 2-column grid
  puts a step in the left column of the final row.

### 2.4 `@media (max-width: 780px)` — lines 741–754
> Comment: `The two phones stop overlapping: name, phone, name, phone, then the four questions`
```css
.cmp { display: grid; justify-items: center; gap: 12px; width: auto }
.duo { display: contents }
.tagl { position: static; text-align: center; white-space: normal }

.tl-back  { order: 1 }
.pp       { position: static; transform: none;
            --s: min(.84px, calc((100vw - 40px) / 380));
            overflow: hidden }
.pp-back  { order: 2; height: calc(var(--s) * 430);
            -webkit-mask-image: linear-gradient(#000 70%, transparent);
                    mask-image: linear-gradient(#000 70%, transparent) }
.tl-front { order: 3; margin-top: 22px }
.pp-front { order: 4; height: calc(var(--s) * 600);
            -webkit-mask-image: linear-gradient(#000 83%, transparent);
                    mask-image: linear-gradient(#000 83%, transparent) }
.calls    { order: 5; grid-template-columns: repeat(2, minmax(0,1fr));
            gap: 16px 20px; width: min(100%, 340px); margin-top: 10px }

.pp-back  .phone { filter: brightness(.85) }
.pp-front .phone { box-shadow: 0 0 0 1px rgba(0,0,0,.75) }
```
Notes:
- `.duo { display: contents }` dissolves the wrapper so `.tl-back`, `.pp-back`, `.tl-front`, `.pp-front`
  become direct grid items of `.cmp` and can be ordered against `.calls`. **`display:contents` removes
  the box from the a11y/layout tree — keep the element semantically neutral.**
- The phone scale token `--s` becomes viewport-derived: `min(.84px, calc((100vw - 40px) / 380))`, i.e. the
  380-unit-wide phone always fits a 20px gutter either side, capped at 0.84px/unit.
- Each phone is clipped to a fixed height and faded out with a linear-gradient mask (dark theme only —
  see §3.11 where the light theme removes the masks and uses whole handsets instead).
- `.calls` overrides §2.2: 2 columns instead of 4.

### 2.5 `@media (max-width: 720px)` — lines 755–759 (the sticky mobile dock)
```css
.dock {
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 40;
  display: flex;
  padding: 10px 20px calc(10px + env(safe-area-inset-bottom, 0px));
  background: var(--bg);
  border-top: 1px solid var(--ol);
  opacity: 0; visibility: hidden;
  transition: opacity .2s;
}
.dock.on { opacity: 1; visibility: visible }
.dock .btn { flex: 1; height: 46px }
```
- `.dock` only exists as a fixed bar at ≤720px. Above that it is laid out by section 6/14 rules.
- The `.on` class is toggled by script (scroll position) — **client component**.
- The backdrop block later replaces `.dock`'s background with glass (see §4.3).
- `env(safe-area-inset-bottom, 0px)` → iOS notch padding; requires `viewport-fit=cover` in the meta
  viewport tag (outside this range — verify it is present).

### 2.6 `@media (max-width: 560px)` — lines 760–776
```css
.nav .btn-f { display: none }
.join .btn  { flex: 1 1 100% }
.main, .side { padding: 20px 18px }
.facts, .strip, .rules { grid-template-columns: minmax(0,1fr) }
.strip > div + div { border-left: 0; border-top: 1px solid var(--ol) }
.ubars  { gap: 1px }
.bc-v   { padding: 22px 16px }
.bc-t   { padding-inline: 20px }
.cloudv { padding-inline: 0 }
.mk-l   { display: none }
.map-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px }
.draft    { margin-top: 10px }
.via-pill { font-size: 13px; gap: 8px }
.sim-btns { width: 100% }
.sim-btns .btn { flex: 1 }
```
`.strip > div + div` here supersedes the `nth-child(3)` / `nth-child(n+3)` border fixes from §2.3 because
the strip is now a single column.

### 2.7 `@media (max-width: 780px)` — lines 830–834 (second one; light-theme phones)
See §3.11. It appears **after** §2.6 in source order, so it wins over anything it overlaps, but it is
scoped to `html[data-theme="light"] .scene …` so there is no real conflict.

### 2.8 `@media (min-width: 720px)` — line 875
```css
.sec { --edge: max(32px, 50% - 580px) }
```
Widens the section-rule inset from the base `max(20px, 50% - 580px)`.

### 2.9 `@media (min-width: 1300px)` — lines 876–880 (rails + cross-ended rules)
See §4.5. This is the only breakpoint that adds the two vertical ruler rails and turns the dashed section
rules into cross-terminated rules.

### 2.10 `@media (max-width: 560px)` — line 897
```css
.hz.on .hz-note { display: none }
```
The halftone-horizon callout labels are hidden on small phones even when the script has added `.on`.

### 2.11 `@media (forced-colors: active)` — line 898
```css
.sky, .hz, .cmp::before, .bc-v::before, main::before, .sec::after { display: none }
```

### 2.12 `@media (max-width: 720px)` — line 968 (atmosphere)
```css
.au-sky .au-2 { display: none }
.atmo { --spill: 110px; bottom: -110px }
```
Drops one of the two aurora curtains inside `.au-sky` (the `.au-led` copy of `.au-2` is unaffected) and
shortens the atmosphere's bleed below the hero from 140px to 110px.

### 2.13 `@media (forced-colors: active)` — line 1034 (second one)
```css
.atmo, body::before, body::after,
.stage::before, .stage::after,
.win::before, .win::after,
.cmp::before,
#ch::before,
#sim::before, #sim::after,
.sec::before,
.via::after,
.glow, .hbg { display: none }
```

### 2.14 `@supports (animation-timeline: scroll())` — line 934
```css
body::after { animation: dawn linear both; animation-timeline: scroll(root block) }
```

### 2.15 Breakpoint summary (implementer checklist)

| Order | Query | What it is for |
|---|---|---|
| 1 | `prefers-reduced-motion: reduce` | kill all motion |
| 2 | `min-width: 720px` | wider page gutter (`.wrap`, `.nav-in`) |
| 3 | `max-width: 1099px` | drop `.wires`, `.calls` → 4-up row |
| 4 | `max-width: 900px` | mobile nav, all 2-col/split grids collapse, `.wire` goes vertical |
| 5 | `max-width: 780px` | phones un-stack into a vertical sequence, `--s` becomes fluid |
| 6 | `max-width: 720px` | fixed bottom `.dock` |
| 7 | `max-width: 560px` | single-column everything, legend wraps, smaller pills |
| 8 | `max-width: 780px` (2nd) | light-theme whole-handset stacking |
| 9 | `min-width: 720px` (2nd) | `.sec --edge` 32px |
| 10 | `min-width: 1300px` | rails + cross-ended section rules |
| 11 | `max-width: 560px` (2nd) | hide `.hz-note` |
| 12 | `forced-colors: active` | hide decorative layers (set 1) |
| 13 | `@supports animation-timeline` | scroll-driven dawn |
| 14 | `max-width: 720px` (3rd) | hide `.au-2` in `.au-sky`, shrink `--spill` |
| 15 | `forced-colors: active` (2nd) | hide decorative layers (set 2) |

There is **no** `min-width` mobile-first ladder. The design is desktop-first with `max-width` overrides
plus two `min-width` enhancements (720 and 1300).

---

## 3. Section 17 — The two phones in the light theme

> Comment (verbatim):
> `On the dark page the phones are dark and fade out. On a light page that fade turns to fog and
> the plain frame reads as flat, so the light theme draws them as whole handsets, the way a
> product photo would: a black-titanium rail with antenna seams and side buttons, the bright
> edge of the cover glass, a thin black bezel, a lens in the island, a sheen across the glass,
> a deep-black lock screen with frosted alerts, a home bar, and two shadows underneath (one
> near, one far). Nothing fades and nothing is boxed in: .scene only scopes these rules.
> The extra parts (.hw side buttons, .lk-foot lock-screen controls, .home bar) are in the markup
> for both themes and stay hidden in the dark one (see section 6).
> Every size still multiplies --s, so the back phone and the stacked phones on small screens
> scale as before, and the alert rows stay where the four lines expect them.`

**Ancestor-state dependency:** every rule in this section is prefixed `html[data-theme="light"] .scene`.
`data-theme` is set on `<html>` (localStorage + `matchMedia('(prefers-color-scheme: dark)')` — script
outside this range). `.scene` scopes the rules to the hero phone comparison only.

**Markup requirement:** `.hw` (`.hw-l`/`.hw-r` + `.hw-1`…`.hw-4`), `.lk-foot`, `.lk-btn` (with inline
`<svg>`), and `.home` must exist in the DOM in **both** themes; section 6 hides them in dark.
UNCLEAR: the exact `.hw` element nesting and which of `.hw-1…4` pairs with `.hw-l` vs `.hw-r` — the
comment says "action and two volume keys on the left, power on the right", and `.hw-4` (86 units,
top 218) is the only lone one, so `.hw-1/2/3` are left and `.hw-4` is right. Confirm against markup.

### 3.1 The container

```css
html[data-theme="light"] .scene .duo {
  height: 920px;
  -webkit-mask-image: none;
          mask-image: none;
}
```
Fixed height, and the dark-theme fade-out mask is removed.

### 3.2 The phone body becomes a stacking context with no own chrome

```css
html[data-theme="light"] .scene .phone {
  position: relative; z-index: 0; background: none; box-shadow: none;
}
html[data-theme="light"] .scene .pp-back .phone { filter: none }   /* cancels brightness(.85) */
```

### 3.3 The titanium rail — `.phone::before`

> Comment: `The rail is a ring drawn behind the phone: 5 units outside its box and 3 inside`

```css
html[data-theme="light"] .scene .phone::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: calc(var(--s) * -5);
  border-radius: calc(var(--s) * 71);
  background:
    /* four antenna seams: 8x1.5 unit black bars, two at 92 units from the top, two 92 from the bottom */
    linear-gradient(#0e0e10,#0e0e10) left  0 top    calc(var(--s)*92) / calc(var(--s)*8) calc(var(--s)*1.5) no-repeat,
    linear-gradient(#0e0e10,#0e0e10) right 0 top    calc(var(--s)*92) / calc(var(--s)*8) calc(var(--s)*1.5) no-repeat,
    linear-gradient(#0e0e10,#0e0e10) left  0 bottom calc(var(--s)*92) / calc(var(--s)*8) calc(var(--s)*1.5) no-repeat,
    linear-gradient(#0e0e10,#0e0e10) right 0 bottom calc(var(--s)*92) / calc(var(--s)*8) calc(var(--s)*1.5) no-repeat,
    /* the brushed-metal ring itself */
    conic-gradient(from 0deg,
      #6a6b6f,
      #3b3c40  18deg,
      #2a2b2e  28deg,
      #47484c  60deg,
      #333437  90deg,
      #2b2c2f 130deg,
      #1f2023 155deg,
      #2e2f32 180deg,
      #232427 205deg,
      #3a3b3f 240deg,
      #45464a 270deg,
      #55565a 310deg,
      #7b7c80 334deg,
      #6a6b6f);
  box-shadow:
    inset 0 0 0 calc(var(--s)*.8) rgba(255,255,255,.3),              /* bright inner lip */
    0 0 0 .5px rgba(0,0,0,.7),                                        /* hairline outer edge */
    0 calc(var(--s)*14) calc(var(--s)*24) calc(var(--s)*-8)  rgba(var(--ink),.3),   /* near shadow */
    0 calc(var(--s)*50) calc(var(--s)*80) calc(var(--s)*-24) rgba(var(--ink),.4);   /* far shadow */
}
```
The "5 outside, 3 inside" in the comment: `inset: -5 units` pushes the ring 5 units beyond the phone box;
the phone's own `border-radius` (section 6) sits 3 units inside the ring's `71`-unit radius.
UNCLEAR: the phone's own radius value is outside this range.

### 3.4 Front-phone shadow is thrown left

> Comment: `The front phone throws its shadow to the left, onto the phone behind it`
```css
html[data-theme="light"] .scene .pp-front .phone::before {
  box-shadow:
    inset 0 0 0 .8px rgba(255,255,255,.3),
    0 0 0 .5px rgba(0,0,0,.7),
    -10px 14px 24px  -8px rgba(var(--ink),.3),
    -30px 46px 80px -24px rgba(var(--ink),.42);
}
```
Note: here the inner lip is `.8px` **literal**, not `calc(var(--s)*.8)`, and the shadows are in raw `px`,
not `--s` units. That is intentional in the source (overlap shadow is fixed-size on desktop) and is
re-unitised back to `--s` at ≤780px (§3.11).

### 3.5 Side buttons

> Comment: `Side buttons: action and two volume keys on the left, power on the right`
```css
html[data-theme="light"] .scene .hw {
  display: block; position: absolute; z-index: -2;
  width: calc(var(--s)*4.5);
  border-radius: calc(var(--s)*1.6);
}
html[data-theme="light"] .scene .hw-l { left:  calc(var(--s)*-7.6); background: linear-gradient(90deg,  #8a8b8f, #4a4b4f 50%, #2c2d30) }
html[data-theme="light"] .scene .hw-r { right: calc(var(--s)*-7.6); background: linear-gradient(270deg, #8a8b8f, #4a4b4f 50%, #2c2d30) }
html[data-theme="light"] .scene .hw-1 { top: calc(var(--s)*152); height: calc(var(--s)*26) }
html[data-theme="light"] .scene .hw-2 { top: calc(var(--s)*208); height: calc(var(--s)*56) }
html[data-theme="light"] .scene .hw-3 { top: calc(var(--s)*278); height: calc(var(--s)*58) }
html[data-theme="light"] .scene .hw-4 { top: calc(var(--s)*218); height: calc(var(--s)*86) }
```
`z-index:-2` puts the buttons **behind** the rail (`-1`), so only the protruding sliver shows.

### 3.6 Glass, bezel, sheen, camera lens

> Comment: `The glass: its bright edge, then the black bezel, then a sheen over the screen and a lens in the island`
```css
html[data-theme="light"] .scene .bezel {
  box-shadow:
    inset 0 0 0 calc(var(--s)*.8)  #33343a,
    inset 0 0 0 calc(var(--s)*2.6) #84868b;
}
html[data-theme="light"] .scene .screen {
  background:
    radial-gradient(110% 50% at 50% -6%, rgba(255,255,255,.18), rgba(255,255,255,0) 70%),
    linear-gradient(180deg, #16171b, #050506 60%);
}
html[data-theme="light"] .scene .screen::after {
  z-index: 5;
  background: linear-gradient(112deg,
    rgba(255,255,255,.14)   0%,
    rgba(255,255,255,.03)  14%,
    rgba(255,255,255,0)    30%,
    rgba(255,255,255,0)    62%,
    rgba(255,255,255,.06)  79%,
    rgba(255,255,255,0)   100%);
  box-shadow: none;
}
html[data-theme="light"] .scene .island::after {
  content: "";
  position: absolute; right: calc(var(--s)*10); top: 50%;
  width: calc(var(--s)*10); height: calc(var(--s)*10);
  border-radius: 50%;
  transform: translateY(-50%);
  background: radial-gradient(circle at 35% 30%, rgba(120,150,190,.55), transparent 60%), #0a0d12;
}
```
`.screen::after` already exists in the dark theme (section 6) — this only swaps its background, z-index
and removes its box-shadow.

### 3.7 Lock screen text and frosted surfaces

> Comment: `The lock screen`
```css
html[data-theme="light"] .scene .lk-date { color: rgba(255,255,255,.88) }
html[data-theme="light"] .scene .lk-time { font-family: var(--ios); font-weight: 600; letter-spacing: -.03em }

html[data-theme="light"] .scene .nt,
html[data-theme="light"] .scene .pacts,
html[data-theme="light"] .scene .lk-btn {
  background: rgba(124,130,150,.3);
  box-shadow:
    inset 0 calc(var(--s)*.7) 0 rgba(255,255,255,.26),
    inset 0 0 0 calc(var(--s)*.6) rgba(255,255,255,.1),
    0 calc(var(--s)*10) calc(var(--s)*28) calc(var(--s)*-10) rgba(0,0,0,.5);
}
html[data-theme="light"] .scene .nt-h span { color: rgba(255,255,255,.55) }
html[data-theme="light"] .scene .nt-b      { color: rgba(255,255,255,.92) }
html[data-theme="light"] .scene .pacts span + span { border-top-color: rgba(255,255,255,.16) }
```

### 3.8 Lock-screen footer controls and home bar

```css
html[data-theme="light"] .scene .lk-foot {
  display: flex; justify-content: space-between;
  position: absolute; left: 0; right: 0;
  bottom: calc(var(--s)*40);
  padding: 0 calc(var(--s)*44);
}
html[data-theme="light"] .scene .lk-btn {
  display: grid; place-items: center;
  width:  calc(var(--s)*50);
  height: calc(var(--s)*50);
  border-radius: 50%;
}
html[data-theme="light"] .scene .lk-btn svg {
  width: calc(var(--s)*22); height: calc(var(--s)*22);
  fill: none; stroke: #fff; stroke-width: 1.6;
  stroke-linecap: round; stroke-linejoin: round;
}
html[data-theme="light"] .scene .home {
  display: block; position: absolute;
  left: 50%; bottom: calc(var(--s)*8);
  z-index: 3;
  width:  calc(var(--s)*136);
  height: calc(var(--s)*5);
  transform: translateX(-50%);
  border-radius: 99px;
  background: rgba(255,255,255,.9);
}
```

### 3.9 The opened-alert state

> Comment: `The opened alert: the wallpaper dims, the clock melts into a glow, the alert turns more solid`
```css
html[data-theme="light"] .scene .is-open::before { background: rgba(0,0,0,.3) }
html[data-theme="light"] .scene .is-open .lk,
html[data-theme="light"] .scene .is-open .sb  { filter: blur(calc(var(--s)*12)); opacity: .8 }
html[data-theme="light"] .scene .is-open .nt,
html[data-theme="light"] .scene .is-open .pacts { background: rgba(86,90,108,.56) }
```
`.is-open` is toggled by the demo script — **client component state**.

### 3.10 The wire end-dots

> Comment: `The dots where the four lines touch the alert sit on dark glass, so they are white here`
```css
html[data-theme="light"] .scene .wires circle { fill: #fff }
```

### 3.11 `@media (max-width: 780px)` — light-theme stacked phones (lines 830–834)

> Comment: `Stacked: each phone is shown whole, a little smaller, with room under it for its shadow`
```css
@media (max-width: 780px) {
  html[data-theme="light"] .scene .pp {
    --s: min(.78px, calc((100vw - 64px) / 380));
    height: auto;
    margin: calc(var(--s)*8) 0 calc(var(--s)*46);
    overflow: visible;
    -webkit-mask-image: none;
            mask-image: none;
  }
  html[data-theme="light"] .scene .pp-front .phone::before {
    box-shadow:
      inset 0 0 0 calc(var(--s)*.8) rgba(255,255,255,.3),
      0 0 0 .5px rgba(0,0,0,.7),
      0 calc(var(--s)*14) calc(var(--s)*24) calc(var(--s)*-8)  rgba(var(--ink),.3),
      0 calc(var(--s)*50) calc(var(--s)*80) calc(var(--s)*-24) rgba(var(--ink),.4);
  }
}
```
Differences from the dark-theme ≤780px rules (§2.4), all of which it overrides:
- `--s` cap is **.78px** (dark: .84px) and the gutter is **64px** (dark: 40px).
- `height:auto` instead of fixed `430` / `600` unit heights.
- `overflow:visible` (dark: hidden) and both fade masks removed, so the rail and shadows are not clipped.
- Bottom margin of 46 units reserves room for the far shadow; 8 units of top margin.
- The front phone's left-thrown shadow reverts to a straight-down, `--s`-scaled shadow.

---

## 4. Section 18 — The backdrop (first style block, lines 836–899)

> Comment (verbatim, full):
> `The page used to sit on one flat colour, so every gap between sections read as empty. Now the
> page has a surface of its own, built from quiet layers. None of them adds a hue, so colour
> still only means up, suspect or down; the one red thing is the outage itself.
>   1. Grain: a fine film grain on the page, the top bar and the phone bar (light specks on dark,
>      ink specks on paper). Cards and screens stay clean, so the product reads as glass lying
>      on a textured desk.
>   2. Light: a soft lift from above the hero, behind the two phones and over the night clock.
>   3. Structure: a dashed rule between sections with its number and name (data-mark on each
>      .sec). On wide screens two rails with ruler ticks run just outside the content column,
>      and each rule ends in a cross where it meets them.
>   4. Halftone horizons, drawn by part 11 of the script: under the hero, the response-time line
>      as dots, with the 3:01 outage standing up out of it; at the foot of the last card, a calm
>      one with a mark where your next 3:01 a.m. will be. Without the script a plain dot band
>      stands in.
>   5. The product wells get a faint dot canvas that fades toward the card edges.
> To quiet it: lower the .36 and .32 in --grain, the alpha in --lift, or the .hz fills.
> To drop a layer: delete its block. Nothing here moves.`

### 4.1 Tokens added by section 18

```css
:root{
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .36 0 0 0 -.2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
  --lift: rgba(255,255,255,.055);
  --mk:   rgba(var(--ink),.3);
}
html[data-theme="light"]{
  --grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .07 0 0 0 0 .07 0 0 0 0 .06 -.32 0 0 0 .14'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
  --lift: rgba(255,255,255,.85);
}
```
**Both grain URLs must be copied character-for-character**, including the `%25` percent-escapes and the
`%23g` filter reference. They are inline SVG `feTurbulence fractalNoise` noise tiles, 240×240,
`baseFrequency .8`, `numOctaves 3`, `stitchTiles stitch`. The `feColorMatrix` differs per theme:
- dark: RGB forced to `1,1,1` (white specks), alpha row `.36 0 0 0 -.2` → alpha = `.36*R − .2`.
- light: RGB forced to `.07,.07,.06` (near-black specks), alpha row `-.32 0 0 0 .14` → alpha = `.14 − .32*R`.

Next.js note: the data URI contains `#` escaped as `%23`. Keep it escaped; some CSS minifiers un-escape it
and break the filter reference. Do not move it to a `.svg` file unless you also update both themes.

### 4.2 Layer 1 — Grain
```css
body, .nav, .dock { background: var(--grain) 0 0 / 240px 240px, var(--bg) }
```
Three surfaces only: the page, the top bar, the mobile dock. Cards and phone screens stay clean.
**This is overridden later** — see §4.9.

### 4.3 Layer 2 — Light
```css
.hero { position: relative; isolation: isolate; --band: 0px; padding-bottom: clamp(48px,7vw,88px) }
.sky  { position: absolute; inset: 0; z-index: -1; pointer-events: none;
        background: radial-gradient(64% 80% at 50% -12%, var(--lift), transparent 72%) }
.cmp::before { content: ""; position: absolute; inset: -10% -4% -2% -12%; z-index: -1;
               background: radial-gradient(closest-side, var(--lift), transparent);
               pointer-events: none }
.end  { overflow: hidden; isolation: isolate;
        --band: clamp(96px,11vw,150px);
        padding-bottom: calc(var(--band) + 12px);
        background: radial-gradient(56% 46% at 50% 0, var(--lift), transparent 72%), var(--card) }
```
Markup: `.hero` needs a `<div class="sky">` child (purely decorative, `aria-hidden`).
`--band` is what sizes `.hz` (see §4.6) — hero gets `0px`, `.end` gets `clamp(96px,11vw,150px)`.
`isolation: isolate` on both is what keeps the `z-index:-1` layers from escaping behind the page.

### 4.4 Layer 3 — Numbered section rules
> Comment: `Structure: section rules — skipped on the first section so hero → demo has no empty ornament`
```css
main { position: relative; z-index: 0; counter-reset: sec }
.sec { position: relative; counter-increment: sec; --edge: max(20px, 50% - 580px) }

.sec:not(.first)::before {
  content: counter(sec, decimal-leading-zero) "\2002\2002" attr(data-mark);
  position: absolute;
  left: var(--edge);
  top: calc(var(--pad) / 2 - 12px);
  transform: translateY(-100%);
  font: 11.5px/1.2 var(--mono);
  letter-spacing: .02em;
  color: var(--t4);
  white-space: nowrap;
  pointer-events: none;
}
.sec:not(.first)::after {
  content: "";
  position: absolute;
  left: var(--edge); right: var(--edge);
  top: calc(var(--pad) / 2);
  height: 1px;
  background: repeating-linear-gradient(90deg, var(--ol2) 0 3px, transparent 3px 8px);
  pointer-events: none;
}
@media (min-width: 720px) { .sec { --edge: max(32px, 50% - 580px) } }
```
Markup contract:
- `<main>` is the counter scope (`counter-reset: sec`).
- Every section carries `class="sec"` plus a `data-mark="…"` attribute whose value is printed verbatim
  after the number. The first section additionally carries `class="first"` to suppress the rule.
- Label format: `01` `\2002\2002` `data-mark` — two **EN SPACE** (U+2002) characters, not regular spaces.
  `decimal-leading-zero` gives `01, 02, …`.
- The rule is a dashed line made of `repeating-linear-gradient(90deg, var(--ol2) 0 3px, transparent 3px 8px)`
  → 3px dash, 5px gap, 8px period.
- Because CSS counters are used, section numbering is automatic in DOM order. In React, do **not**
  hard-code numbers; keep the counter so reordering sections re-numbers them.
- `--pad` is each section's vertical padding token (outside this range); the rule is drawn at half of it.

### 4.5 Layer 3b — Rails and cross-ended rules, `@media (min-width: 1300px)` only
> Comment: `Rails start below the hero so the promise→demo handoff stays clean`
```css
@media (min-width: 1300px) {
  main::before {
    content: "";
    position: absolute;
    top: min(720px, 85vh);
    bottom: 0;
    left: 50%;
    z-index: -1;
    width: 1238px;
    margin-left: -619px;
    pointer-events: none;
    background:
      /* left rail line */
      linear-gradient(var(--ol), var(--ol)) 6px 0 / 1px 100% no-repeat,
      /* right rail line */
      linear-gradient(var(--ol), var(--ol)) right 6px top 0 / 1px 100% no-repeat,
      /* left ruler ticks: 1px mark every 48px, inside a 6px-wide strip */
      repeating-linear-gradient(var(--ol) 0 1px, transparent 1px 48px) 0 0 / 6px 100% no-repeat,
      /* right ruler ticks */
      repeating-linear-gradient(var(--ol) 0 1px, transparent 1px 48px) right 0 top 0 / 6px 100% no-repeat;
    -webkit-mask-image: linear-gradient(transparent, #000 80px, #000 calc(100% - 240px), transparent);
            mask-image: linear-gradient(transparent, #000 80px, #000 calc(100% - 240px), transparent);
  }
  .sec:not(.first)::after {
    left:  calc(50% - 617px);
    right: calc(50% - 617px);
    top: calc(var(--pad) / 2 - 4px);
    height: 9px;
    background:
      /* left cross: horizontal arm */
      linear-gradient(var(--mk), var(--mk)) 0 4px / 9px 1px no-repeat,
      /* left cross: vertical arm */
      linear-gradient(var(--mk), var(--mk)) 4px 0 / 1px 9px no-repeat,
      /* right cross: horizontal arm */
      linear-gradient(var(--mk), var(--mk)) right 0 top 4px / 9px 1px no-repeat,
      /* right cross: vertical arm */
      linear-gradient(var(--mk), var(--mk)) right 4px top 0 / 1px 9px no-repeat,
      /* the dashed rule, now vertically centred in a 9px-tall box */
      repeating-linear-gradient(90deg, var(--ol2) 0 3px, transparent 3px 8px) 0 4px / 100% 1px no-repeat;
  }
}
```
Geometry notes the implementer must not fudge:
- Rails: a single 1238px-wide pseudo-element centred by `left:50%; margin-left:-619px`. Each rail strip is
  6px wide; the vertical line sits at x=6px (left) and 6px from the right. Ticks repeat every 48px.
- The rails fade in over the first 80px and fade out over the last 240px via a `mask-image`.
- They start at `top: min(720px, 85vh)` — below the hero.
- The section rules widen to `calc(50% − 617px)` so their ends land on the rails (1234px span vs the
  1238px rail box → the cross centres sit on the rail lines).
- Cross arms use `--mk` (`rgba(var(--ink),.3)`); the dashes use `--ol2`.

### 4.6 Layer 4 — Halftone horizons
> Comment: `Halftone horizons (part 11 of the script writes the dots)`
```css
.hz     { position: absolute; left: 0; right: 0; bottom: 0; z-index: -1;
          height: var(--band); pointer-events: none }
.hz svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible }
.hz-ink  { fill: rgba(var(--ink), .15) }
.hz-line { fill: rgba(var(--ink), .38) }
.hz-hot  { fill: rgba(var(--downc), .66) }
.hz-mark { fill: none; stroke: rgba(var(--ink), .38); stroke-width: 1; stroke-dasharray: 2 4 }
.hz-ring { fill: var(--card); stroke: var(--t3); stroke-width: 1.5 }
.hz-note { position: absolute; left: 0; top: 0; display: none;
           align-items: baseline; gap: 8px;
           font: 11.5px/1 var(--mono); color: var(--t4);
           white-space: nowrap; transform: translateY(-50%) }
.hz-note b { font-weight: 500; color: var(--t2) }
.hz.on .hz-note { display: inline-flex }

html:not(.js) .hz {
  background: radial-gradient(circle, rgba(var(--ink), .16) 1.5px, transparent 2px) 0 0 / 11px 11px;
  -webkit-mask-image: linear-gradient(transparent 30%, #000 55%, transparent);
          mask-image: linear-gradient(transparent 30%, #000 55%, transparent);
}
@media (max-width: 560px) { .hz.on .hz-note { display: none } }
```
How it is drawn:
- **With JS**: part 11 of the script injects an `<svg>` into each `.hz` and emits `<circle>`/`<rect>`
  elements classed `hz-ink` (the dot field), `hz-line` (the response-time curve as darker dots),
  `hz-hot` (the 3:01 outage spike, red via `--downc`), `hz-mark` (a dashed guide line, `stroke-dasharray:
  2 4`), `hz-ring` (a ringed marker filled with `--card`). It also positions absolutely-placed
  `.hz-note` labels and adds `.on` to the `.hz` element to reveal them.
  **UNCLEAR: the exact dot spacing, data series and label copy live in script part 11, outside this range.
  Read the script before implementing — the note text is not in the CSS.**
- **Without JS** (`html:not(.js)`): a plain CSS dot band stands in — a 11×11px repeating
  `radial-gradient` dot (1.5px dot, 2px falloff) masked so it fades in from 30% and out at the bottom.
- `.js` is added to `<html>` by an inline bootstrap script — **client-side**. In Next.js this must be a
  `beforeInteractive` inline script or a `useEffect` on a client component; if you only add it in an
  effect you get a no-JS flash of the fallback dot band.
- `height: var(--band)` — hero sets `--band: 0px`, `.end` sets `clamp(96px,11vw,150px)`.
  UNCLEAR: with `--band:0px` the hero's `.hz` box has zero height; `.hz svg { overflow: visible }`
  lets the drawn dots spill out, so the script presumably sizes it. Confirm in script part 11.

### 4.7 Layer 5 — Dot canvas in the product wells
> Comment: `A dot canvas in the product wells, strongest behind the screen. Not behind the map.`
```css
.bc-v { position: relative; isolation: isolate }
.bc-v::before {
  content: "";
  position: absolute; inset: 0; z-index: -1;
  background: radial-gradient(circle, rgba(var(--ink), .1) 1px, transparent 1.5px) 50% 50% / 16px 16px;
  -webkit-mask-image: radial-gradient(closest-side, #000 25%, transparent);
          mask-image: radial-gradient(closest-side, #000 25%, transparent);
  pointer-events: none;
}
#map .bc-v::before { display: none }
```
Despite the name, **this is not a `<canvas>` element** — it is a pure-CSS repeating radial-gradient dot
grid (16×16px cell, 1px dot) on a pseudo-element, radially masked so it is opaque in the middle 25% and
fades to nothing at the well's edges. No markup and no JS required. It is suppressed inside `#map`.
(The only real `<canvas>` elements in this range are `.glow-band canvas` — see §5.11.)

### 4.8 Forced colors (line 898)
```css
@media (forced-colors: active) {
  .sky, .hz, .cmp::before, .bc-v::before, main::before, .sec::after { display: none }
}
```
Note `.sec::before` (the number + data-mark label) is deliberately **kept** here; the second forced-colors
block at line 1034 hides `.sec::before` instead. Net effect under forced colors: both are hidden.

### 4.9 Section 18 declarations that the backdrop block later overrides

| Selector | Section 18 says | Backdrop block says | Net result |
|---|---|---|---|
| `body` background | `var(--grain) 0 0/240px 240px, var(--bg)` (L864) | `background: transparent` (L930) | **transparent**; the grain/sky moves to `body::before` using `--grain2` |
| `.nav` background | grain + `--bg` | `rgba(var(--bgc),.7)` + backdrop-filter (L937) | glass bar, no `--grain` |
| `.dock` background | grain + `--bg` | `rgba(var(--bgc),.78)` + backdrop-filter (L938) | glass bar |
| `.hero` | `isolation:isolate; --band:0px; padding-bottom:clamp(48px,7vw,88px)` | L942 `--hz:0px; background:transparent`; L1030 `margin:0;border:0;border-radius:0;overflow:visible;background:transparent!important` | `--band:0px` and `isolation:isolate` survive (not re-declared); background forced transparent |
| `.sky` | the `--lift` radial | L1031 `.hero .sky { background: none }` | the hero's `.sky` is blanked; the `.sky` rule still applies to any `.sky` outside `.hero` |
| `.cmp::before` | `inset:-10% -4% -2% -12%`, `--lift` radial | L985 `inset:-12% -6% 0 6%`, `rgba(var(--screen),var(--screen-a))` radial | the later one wins entirely |
| `.end` | `--band:clamp(96px,11vw,150px); padding-bottom:calc(var(--band)+12px);` `--lift` radial + `--card` | L1023 `padding-bottom:calc(clamp(48px,7vw,96px)+70px); box-shadow:inset 0 1px 0 rgba(var(--rim),.3)`; L1024/L1025 theme-scoped backgrounds | `--band` survives (sizes `.end .hz`); padding and background replaced |
| `.bc-v` | `position:relative; isolation:isolate` | L1014 adds a `background` | both apply |
| `main` | `position:relative; z-index:0; counter-reset:sec` | L939 `position:relative; z-index:0` | identical, harmless |
| `.sec` | `position:relative; counter-increment:sec; --edge:…` | L1003 `position:relative` | identical, harmless |

---

## 5. `<style id="upcause-backdrop">` (lines 900–1035)

A second, later stylesheet. It supersedes much of section 18's "page surface" with a **fixed sky**.

### 5.1 Part 1 — Tokens
> Comment: `Tokens. Each theme has its own palette: --au1 to --au4 colour the sky, --rim the horizon,
> --g-up / --g-down / --g-warn the status glows. Turn --fa, --au-o and --led-o up or down to taste.`

Dark (`:root`):
```css
--bgc: 10,10,10;        --sky: #06080c;
--au1: 61,214,140;      --au2: 36,206,196;   --au3: 90,170,220;   --au4: 40,160,120;
--g-up: 61,214,140;     --g-down: 255,99,105;  --g-warn: 255,197,61;
--rim: 150,255,212;     --land: 0,0,0,.42;     --dawn: 255,138,96;
--screen: 150,205,255;  --screen-a: .15;
--spot: 190,255,225;    --spot-a: .09;
--lamp: 205,225,255;    --lamp-a: .11;
--fa: .1;  --au-o: .48;  --led-o: .75;
--wl: rgba(255,255,255,.035);  --hl: rgba(255,255,255,.05);
--grain2: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.78' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .5 0 0 0 -.27'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
```
Light (`html[data-theme="light"]`):
```css
--bgc: 245,245,244;     --sky: #fcfbf8;
--au1: 96,206,156;      --au2: 110,178,255;  --au3: 255,160,120;  --au4: 70,180,140;
--g-up: 70,200,140;     --g-down: 240,90,90;   --g-warn: 255,170,50;
--rim: 255,148,82;      --land: 255,255,255,.55;  --dawn: 255,178,122;
--screen: 255,255,255;  --screen-a: .85;
--spot: 96,206,156;     --spot-a: .2;
--lamp: 255,196,130;    --lamp-a: .3;
--fa: .22;  --au-o: .5;  --led-o: .45;
--wl: rgba(255,255,255,.75);  --hl: rgba(255,255,255,.9);
--grain2: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.78' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .07 0 0 0 0 .07 0 0 0 0 .06 -.42 0 0 0 .19'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
```
`--land` is an **RGBA quad without alpha wrapping** (`0,0,0,.42`) and is used as `rgba(var(--land))` —
four components inside one `rgba()`. Keep the comma list exactly as written.

`--grain2` is a 220×220 tile, `baseFrequency .78`; dark alpha row `.5 0 0 0 -.27`, light `-.42 0 0 0 .19`.
Distinct from `--grain` (240px, `.8`) — both exist; do not merge them.

### 5.2 Part 2 — The fixed sky
> Comment: `The sky behind the whole page: grain, two faint colour fields and a deeper top.
> It is fixed, so scrolling never repaints it. The dawn layer rises as you reach the end.`
```css
body { background: transparent }

body::before {
  content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background:
    var(--grain2) 0 0 / 220px 220px,
    radial-gradient(58% 48% at 50% -6%, rgba(255,255,255,.045), transparent 62%),
    radial-gradient(50% 42% at  8% -2%, rgba(var(--au1), var(--fa)), transparent 70%),
    radial-gradient(46% 40% at 96%  4%, rgba(var(--au2), calc(var(--fa) * .85)), transparent 70%),
    linear-gradient(180deg, var(--sky), var(--bg) 55%);
}
body::after {
  content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  opacity: 0;
  background: radial-gradient(75% 45% at 50% 112%,
                rgba(var(--dawn), .2), rgba(var(--au4), .05) 45%, transparent 72%);
}
@supports (animation-timeline: scroll()) {
  body::after { animation: dawn linear both; animation-timeline: scroll(root block) }
}
@keyframes dawn { 0%, 55% { opacity: 0 } 100% { opacity: 1 } }

.nav  { background: rgba(var(--bgc), .7);
        -webkit-backdrop-filter: saturate(1.6) blur(16px);
                backdrop-filter: saturate(1.6) blur(16px) }
.dock { background: rgba(var(--bgc), .78);
        -webkit-backdrop-filter: saturate(1.6) blur(16px);
                backdrop-filter: saturate(1.6) blur(16px) }
main  { position: relative; z-index: 0 }
```
The whole sky is two `position: fixed` pseudo-elements at `z-index:-1`. Because `body` is transparent and
`main` makes a `z-index:0` stacking context, the sky sits behind everything without a wrapper element.
`body::after` is the "dawn" that scroll-fades in over the last 45% of the document scroll.

### 5.3 Part 3 — Hero and the atmosphere (`.atmo`)
> Comment: `Hero shares the page sky (body::before). No second surface, no aurora, no horizon strip.`
```css
.hero { position: relative; --hz: 0px; padding-bottom: clamp(48px,7vw,88px); background: transparent }
html:not(.js) .hero { background: transparent }

.atmo {
  position: absolute; left: 0; right: 0; top: -61px; bottom: -140px;
  --spill: 140px;
  z-index: -1; overflow: hidden; pointer-events: none;
  display: none;            /* <- turned off by this stylesheet; see note */
}
.atmo::after {
  content: ""; position: absolute; inset: 0;
  background: var(--grain2) 0 0 / 220px 220px;
  opacity: .8;
  -webkit-mask-image: linear-gradient(#000 60%, transparent);
          mask-image: linear-gradient(#000 60%, transparent);
}
```
**Important:** `.atmo { display: none }` — the whole aurora/stars/horizon apparatus (§5.4–§5.8) is
**switched off in the shipped design**, but all of its CSS is still present. The comment on part 3 says the
hero now just shares `body::before`. Port the rules, keep `display:none`, and treat the aurora as a
dormant layer. **UNCLEAR: whether any script re-enables `.atmo` by setting `display` inline — grep the
script for `atmo` before deleting anything.**

### 5.4 Aurora curtains
```css
.au-sky, .au-led { position: absolute; left: 0; right: 0; top: 0 }
.au-sky {
  height: min(80%, 820px);
  -webkit-mask-image: radial-gradient(75% 92% at 50% 0%, #000 25%, transparent 75%);
          mask-image: radial-gradient(75% 92% at 50% 0%, #000 25%, transparent 75%);
}
.au-led {
  height: min(72%, 720px);
  opacity: var(--led-o);
  -webkit-mask-image: radial-gradient(60% 88% at 50% 0%, #000 18%, transparent 70%);
          mask-image: radial-gradient(60% 88% at 50% 0%, #000 18%, transparent 70%);
}
.au-dots {
  position: absolute; inset: 0;
  -webkit-mask: radial-gradient(circle, #000 .9px, transparent 1.4px) 0 0 / 5px 5px;
          mask: radial-gradient(circle, #000 .9px, transparent 1.4px) 0 0 / 5px 5px;
}
.au { position: absolute; top: 0; bottom: 0; left: -30%; width: 160% }

.au-1 {
  background: repeating-linear-gradient(100deg,
    transparent 0%,
    rgba(var(--au1), .8)   6%,
    transparent 11% 15%,
    rgba(var(--au2), .7)  20%,
    transparent 25% 28%,
    rgba(var(--au1), .6)  32%,
    transparent 36% 40%,
    rgba(var(--au3), .55) 45%,
    transparent 50% 53%,
    rgba(var(--au4), .5)  58%,
    transparent 63%);
  animation: au-a 46s ease-in-out infinite alternate;
}
.au-2 {
  background: repeating-linear-gradient(78deg,
    transparent 0% 5%,
    rgba(var(--au2), .6) 10%,
    transparent 15% 22%,
    rgba(var(--au4), .5) 27%,
    transparent 32% 38%,
    rgba(var(--au1), .55) 43%,
    transparent 48% 58%);
  animation: au-b 62s ease-in-out infinite alternate;
}
.au-3 {
  left: 0; width: 100%;
  background:
    radial-gradient(42% 60% at 28% 0%, rgba(var(--au1), .4),  transparent 70%),
    radial-gradient(36% 52% at 72% 0%, rgba(var(--au3), .3),  transparent 70%),
    radial-gradient(28% 44% at 50% 0%, rgba(var(--au4), .24), transparent 70%);
  animation: au-c 13s ease-in-out infinite alternate;
}
.au-sky .au-1, .au-sky .au-2 { opacity: var(--au-o) }
```
Markup shape implied: `.atmo > .au-sky > (.au.au-1, .au.au-2, .au.au-3)` and a parallel
`.atmo > .au-led.au-dots > (.au.au-1, .au.au-2 …)` — the `.au-led` copy is masked into a 5px dot grid so
it reads as an LED panel. **UNCLEAR: the exact nesting and whether `.au-dots` is on `.au-led` itself or a
child. Confirm against the markup section.**

### 5.5 Stars
```css
.au-stars {
  position: absolute; left: 0; right: 0; top: 0; height: 64%;
  -webkit-mask-image: linear-gradient(#000 35%, transparent);
          mask-image: linear-gradient(#000 35%, transparent);
}
.star-a {
  background-image:
    radial-gradient(1.2px 1.2px at  6% 14%, #fff, transparent),
    radial-gradient(1px   1px   at 14% 38%, rgba(255,255,255,.8),  transparent),
    radial-gradient(1.4px 1.4px at 22%  9%, #fff, transparent),
    radial-gradient(1px   1px   at 31% 27%, rgba(255,255,255,.7),  transparent),
    radial-gradient(1.2px 1.2px at 39%  6%, #fff, transparent),
    radial-gradient(1px   1px   at 47% 33%, rgba(255,255,255,.7),  transparent),
    radial-gradient(1.6px 1.6px at 58% 12%, #fff, transparent),
    radial-gradient(1px   1px   at 66% 36%, rgba(255,255,255,.75), transparent),
    radial-gradient(1.2px 1.2px at 73%  8%, #fff, transparent),
    radial-gradient(1px   1px   at 81% 24%, rgba(255,255,255,.8),  transparent),
    radial-gradient(1.4px 1.4px at 89% 15%, #fff, transparent),
    radial-gradient(1px   1px   at 95% 41%, rgba(255,255,255,.7),  transparent),
    radial-gradient(1px   1px   at  3% 47%, rgba(255,255,255,.6),  transparent),
    radial-gradient(1.2px 1.2px at 53% 49%, rgba(255,255,255,.6),  transparent);
  animation: twinkle 4.8s ease-in-out infinite alternate;
}
.star-b {
  background-image:
    radial-gradient(1px   1px   at 10% 26%, #fff, transparent),
    radial-gradient(1.3px 1.3px at 18%  4%, #fff, transparent),
    radial-gradient(1px   1px   at 27% 44%, rgba(255,255,255,.7), transparent),
    radial-gradient(1.2px 1.2px at 35% 17%, #fff, transparent),
    radial-gradient(1px   1px   at 44%  3%, rgba(255,255,255,.8), transparent),
    radial-gradient(1.5px 1.5px at 62% 25%, #fff, transparent),
    radial-gradient(1px   1px   at 70% 46%, rgba(255,255,255,.7), transparent),
    radial-gradient(1.2px 1.2px at 77% 19%, #fff, transparent),
    radial-gradient(1px   1px   at 85%  6%, rgba(255,255,255,.8), transparent),
    radial-gradient(1.3px 1.3px at 92% 31%, #fff, transparent),
    radial-gradient(1px   1px   at 98% 11%, rgba(255,255,255,.7), transparent),
    radial-gradient(1px   1px   at 57% 39%, rgba(255,255,255,.6), transparent);
  animation: twinkle 6.6s ease-in-out -2.4s infinite alternate;
}
@keyframes twinkle { from { opacity: .25 } to { opacity: 1 } }
html[data-theme="light"] .au-stars { display: none }
```
14 stars in `.star-a`, 12 in `.star-b`. Copy the percentages exactly — they are hand-placed.
`.star-b`'s `-2.4s` negative delay desynchronises the two layers.
Stars are hidden entirely in the light theme (ancestor `html[data-theme="light"]`).

### 5.6 Horizon glow and rim
```css
.au-glow {
  position: absolute; left: 50%;
  width: min(1500px, 130vw); height: 280px;
  top: calc(100% - var(--spill) - var(--hz) * .5 - 280px);
  transform: translateX(-50%);
  background: radial-gradient(50% 100% at 50% 100%,
                rgba(var(--rim), .24), rgba(var(--au2), .09) 42%, transparent 72%);
}
.au-rim {
  position: absolute; left: 50%;
  width: 170vw; height: 60vw;
  top: calc(100% - var(--spill) - var(--hz) * .5);
  transform: translateX(-50%);
  border-radius: 50%;
  border-top: 1px solid rgba(var(--rim), .9);
  background:
    radial-gradient(44% 12% at 50% 0%, rgba(var(--rim), .22), transparent 100%),
    linear-gradient(rgba(var(--land)), transparent 22%);
  -webkit-mask-image: linear-gradient(90deg, transparent 20%, #000 40%, #000 60%, transparent 80%);
          mask-image: linear-gradient(90deg, transparent 20%, #000 40%, #000 60%, transparent 80%);
}
```
`.au-rim` is a giant ellipse (`border-radius:50%`) whose lit top edge reads as a planet horizon, masked so
only the middle 40–60% band is fully visible. Both are positioned off `--spill` (140px, 110px at ≤720px)
and `--hz` (declared as `0px` on `.hero`).

### 5.7 The moving spotlight
```css
.au-spot {
  position: absolute; left: 0; top: 0;
  width: 620px; height: 620px;
  margin: -310px 0 0 -310px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(var(--spot), var(--spot-a)), transparent);
  opacity: 0;
  transition: opacity .5s;
}
.atmo.is-lit .au-spot { opacity: 1 }
.atmo.is-idle .au, .atmo.is-idle .au-stars { animation-play-state: paused }
```
`.au-spot` is positioned at the origin with a −310px centring offset, so script moves it by writing
`left`/`top` (or a transform) from pointer coordinates — **client-only pointer tracking**. `.is-lit` and
`.is-idle` are script-set classes (idle pauses the curtains and the twinkle to save battery).
**UNCLEAR: how the script positions `.au-spot` and what the idle timeout is — see the script.**

### 5.8 Atmosphere at ≤720px
```css
@media (max-width: 720px) {
  .au-sky .au-2 { display: none }
  .atmo { --spill: 110px; bottom: -110px }
}
```

### 5.9 Part 4 — The demo halo
> Comment: `The demo: a halo that is red while checkout is down and turns green when you roll back.
> The product window catches the same light along its top edge.`
```css
.stage { position: relative }
.stage::before, .stage::after {
  content: ""; position: absolute; z-index: -1; inset: -6% -7% -4%;
  pointer-events: none; transition: opacity 1s var(--ease);
}
.stage::before {
  background:
    radial-gradient(52% 46% at 50% 42%, rgba(var(--g-up), .16), transparent 70%),
    radial-gradient(36% 40% at 16% 88%, rgba(var(--au2), .1),  transparent 70%);
}
.stage::after {
  opacity: 0;
  background:
    radial-gradient(46% 44% at 72% 40%, rgba(var(--g-down), .2),  transparent 70%),
    radial-gradient(34% 38% at 26% 70%, rgba(var(--g-warn), .08), transparent 70%);
}
.stage.is-down::before { opacity: .3 }
.stage.is-down::after  { opacity: 1 }

.win { position: relative; isolation: isolate }
.win::before {
  content: ""; position: absolute; z-index: 5;
  top: 0; left: 10%; right: 10%; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(var(--g-up), .85), transparent);
  pointer-events: none;
}
.win::after {
  content: ""; position: absolute; z-index: -1;
  left: 0; right: 0; top: 0; height: 160px;
  background: radial-gradient(60% 100% at 50% 0%, rgba(var(--g-up), .08), transparent 70%);
  pointer-events: none;
}
.stage.is-down .win::before { background: linear-gradient(90deg, transparent, rgba(var(--g-down), .85), transparent) }
.stage.is-down .win::after  { background: radial-gradient(60% 100% at 50% 0%, rgba(var(--g-down), .09), transparent 70%) }
```
`.is-down` on `.stage` is set by the demo script — **client component state**.

### 5.10 Parts 5–9
```css
/* 5. The phones: screen light at 3 a.m. (a soft studio light in the light theme) */
.cmp::before {
  content: ""; position: absolute; z-index: -1;
  inset: -12% -6% 0 6%;
  pointer-events: none;
  background: radial-gradient(closest-side, rgba(var(--screen), var(--screen-a)), transparent);
}

/* 6. Channels: a cool glow, and a pulse of light travelling down the dashed line to the channel */
#ch { position: relative }
#ch::before {
  content: ""; position: absolute; z-index: -1; inset: -10% -8% -6%;
  pointer-events: none;
  background:
    radial-gradient(40% 46% at 28% 36%, rgba(var(--au2), var(--fa)), transparent 70%),
    radial-gradient(32% 40% at 82% 78%, rgba(var(--au4), var(--fa)), transparent 70%);
}
.via-pill { z-index: 1 }
.via::after {
  content: ""; position: absolute; z-index: 0;
  left: 50%; top: 0; width: 3px; height: 28px; margin-left: -1.5px;
  border-radius: 2px;
  background: linear-gradient(transparent, rgba(var(--g-up), .95), transparent);
  animation: travel 2.6s cubic-bezier(.45,0,.55,1) infinite;
  pointer-events: none;
}
@keyframes travel {
  0%      { transform: translateY(-28px); opacity: 0 }
  25%,75% { opacity: 1 }
  100%    { transform: translateY(76px);  opacity: 0 }
}

/* 7. Escalation: green while acknowledged, an amber alarm that pulses while it rings */
#sim::before, #sim::after {
  content: ""; position: absolute; z-index: -1; inset: -20% -8%;
  pointer-events: none; opacity: 0;
  transition: opacity .9s var(--ease);
}
#sim::before { background: radial-gradient(50% 50% at 50% 50%, rgba(var(--g-warn), .18), transparent 70%) }
#sim::after  { background: radial-gradient(50% 50% at 50% 50%, rgba(var(--g-up),   .13), transparent 70%) }
#sim:has(.nd.ringing)::before { opacity: 1; animation: alarm 1.4s ease-in-out infinite }
#sim:has(.nd.hit)::after      { opacity: 1 }
@keyframes alarm { 50% { opacity: .4 } }

/* 8. Soft light flares behind the other section headings, and a moonlight beam (sunlight by day) */
.sec { position: relative }
#features::before, #coverage::before, #platform::before, #setup::before, #faq::before {
  content: ""; position: absolute; z-index: -1; top: 0;
  width: min(1100px, 95vw); height: 780px;
  pointer-events: none;
  background: radial-gradient(closest-side, rgba(var(--f), var(--fa)), transparent);
}
#features::before { --f: var(--au1); left:  -24% }
#coverage::before { --f: var(--au2); right: -26% }
#platform::before { --f: var(--au4); left:  -22% }
#setup::before    { --f: var(--au1); right: -24% }
#faq::before      { --f: var(--au2); left:  -26% }
#never::before {
  content: ""; position: absolute; z-index: -1;
  left: -6%; top: 20px; width: 1300px; height: 620px;
  pointer-events: none;
  transform: rotate(14deg); transform-origin: 0 0;
  background: radial-gradient(58% 15% at 44% 50%, rgba(var(--lamp), var(--lamp-a)), transparent 75%);
}

/* 9. Cards catch the light: a highlight along each card's top edge, a lit top in each product well */
.box  { box-shadow: inset 0 1px 0 var(--hl) }
.bc-v { background: radial-gradient(90% 70% at 50% 0%, var(--wl), transparent 70%), var(--well) }
#map .bc-v {
  background:
    radial-gradient(50% 55% at 50% 58%, rgba(var(--g-up), .08), transparent 72%),
    radial-gradient(90% 70% at 50% 0%, var(--wl), transparent 70%),
    var(--well);
}
```
Section IDs referenced (must exist on the `<section class="sec">` elements):
`#features`, `#coverage`, `#platform`, `#setup`, `#faq`, `#never`, `#ch`, `#sim`, `#map`.
`:has()` is used for `#sim` — modern browsers only; no JS fallback is provided. The classes
`.nd.ringing` and `.nd.hit` are set by the escalation simulator script — **client component**.
Note `.box { box-shadow: inset 0 1px 0 var(--hl) }` is a **shorthand** and will wipe any earlier
`box-shadow` on `.box` from sections 1–14. Preserve that.

### 5.11 Part 10 — The skewed glow band and the end card
> Comment: `Skewed gradient band from (14) across the top of the last card.
> Canvas.mesh paints the moving colours; without WebGL the CSS gradient stays.`
```css
.glow { position: absolute; left: 0; right: 0; overflow: hidden; pointer-events: none }
.glow-band {
  position: absolute; inset: 0;
  transform: skewY(-6deg); transform-origin: 0 0;
  background: var(--glow-band);
}
.glow-band canvas {
  position: absolute; inset: 0; width: 100%; height: 100%;
  display: block; opacity: 0; transition: opacity .8s;
}
.glow-band canvas.on { opacity: 1 }

.end {
  overflow: hidden; isolation: isolate;
  padding-bottom: calc(clamp(48px,7vw,96px) + 70px);
  box-shadow: inset 0 1px 0 rgba(var(--rim), .3);
}
html:not([data-theme="light"]) .end {
  background:
    radial-gradient(70% 55% at 50% 112%, rgba(var(--endc), .18), rgba(var(--endc), .04) 55%, transparent 75%),
    var(--card);
}
html[data-theme="light"] .end {
  background: radial-gradient(70% 48% at 50% 0%, rgba(var(--endc), .16), transparent 72%), var(--card);
}
.end-glow { top: 0; height: 44%; z-index: 0 }
.end .hz  { z-index: 0 }
```
- This is the **only real `<canvas>`** in the range: a WebGL mesh gradient appended inside `.glow-band` and
  faded in with `.on` once it renders. **Browser-only — must live in a client component**; the CSS
  `var(--glow-band)` gradient is the no-WebGL fallback and must remain underneath.
- `html:not([data-theme="light"])` is used rather than `html[data-theme="dark"]` — it also matches an
  unset `data-theme`. Preserve the negation; do not "normalise" it to `[data-theme="dark"]`, or the
  pre-hydration default page would lose the end glow.
- `.end-glow` is `.glow` + `.end-glow` on the same element (`.glow` supplies the positioning).
- `.end .hz` and `.end-glow` are raised to `z-index:0` so they sit above the `.end` background but still
  inside its `isolation:isolate` context.

### 5.12 Part 11 — Hero flattening
> Comment: `Hero is not a different surface — same fixed sky as the rest of the page.`
```css
.hero { margin: 0; border: 0; border-radius: 0; overflow: visible; background: transparent !important }
.hero .sky { background: none }
.hbg, .hb-mesh { display: none }
```
`.hbg` and `.hb-mesh` are legacy hero-background elements, still in the markup but switched off. Keep the
rule (or drop both the markup and the rule together — do not drop only one).

### 5.13 Forced colors (line 1034)
```css
@media (forced-colors: active) {
  .atmo, body::before, body::after,
  .stage::before, .stage::after,
  .win::before, .win::after,
  .cmp::before,
  #ch::before,
  #sim::before, #sim::after,
  .sec::before,
  .via::after,
  .glow, .hbg { display: none }
}
```

---

## 6. Browser-only surfaces in this range (must be client components)

| Thing | Why | Where |
|---|---|---|
| `html.js` class | gates `html:not(.js) .hz` fallback; must be set before first paint to avoid a flash | inline bootstrap script |
| `html[data-theme]` | `localStorage` + `matchMedia('(prefers-color-scheme: …)')`; drives §3 entirely, `--grain`, `--grain2`, `--lift`, all part-1 tokens, `.au-stars`, `.end` | inline bootstrap script |
| `.hz` SVG contents + `.hz.on` + `.hz-note` positions | script part 11 writes the dots/labels; needs measured geometry | client effect |
| `.glow-band canvas` + `.on` | WebGL mesh gradient | client effect |
| `.dock.on` | scroll position | client effect (scroll listener) |
| `.atmo.is-lit` / `.atmo.is-idle`, `.au-spot` position | pointer tracking + idle timer | client effect (currently moot: `.atmo` is `display:none`) |
| `.stage.is-down`, `.is-open`, `.nd.ringing`, `.nd.hit` | demo/simulator state machine | client component state |
| `body::after` dawn | pure CSS `animation-timeline: scroll(root block)`, **no JS needed** | SSR-safe |

---

## 7. Gotchas for the Next.js / CSS Modules port

1. **Keyframe names must stay global.** CSS Modules hashes `@keyframes`. `rise`, `turn`, `prog`, `evin`,
   `ring`, `ringw`, `dash`, `blink`, `tick`, `dawn`, `au-a`, `au-b`, `au-c`, `twinkle`, `travel`, `alarm`
   are referenced across files and by the script.
2. **Stylesheet order is load-bearing.** The backdrop block must come after the main block (see §4.9).
3. **The reduced-motion block must stay `!important` and stay global**, or the backdrop animations survive.
4. **Grain data URIs are literal.** Four of them (`--grain` dark/light, `--grain2` dark/light). Do not
   unescape `%23` or `%25`, and do not let a minifier touch them.
5. **`--land` is a 4-component list used as `rgba(var(--land))`.**
6. **`rgba(var(--x), .n)` pattern everywhere** — the colour tokens are bare `r,g,b` triplets, not colours.
7. **`display: contents` on `.duo`** at ≤780px — needed for ordering; keep the element role-neutral.
8. **`.atmo` ships `display:none`.** Do not "fix" it.
9. **CSS counters drive section numbering**; `.first` suppresses the first rule; `data-mark` supplies the
   section name. Two EN SPACE (U+2002) separators in the `content` string.
10. **`:has()` is used for `#sim`.** No fallback is provided in the source.
11. **`main::before` rails only exist ≥1300px** and are offset by exact pixel maths (1238 / −619 / ±617).
12. **`env(safe-area-inset-bottom)` on `.dock`** requires `viewport-fit=cover` on the viewport meta.
13. **Two `forced-colors: active` blocks**; the union of both is what gets hidden.
14. **Light-theme phone rules only apply under `.scene`** — reuse of the phone component elsewhere will
    render the dark treatment.
