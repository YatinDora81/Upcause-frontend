# 13 — Home CSS part 4: hero designs (§19) and nav + first screen (§20)

Source of truth: `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index.html`, lines **1036–1216**.
Two `<style>` blocks:

- `<style id="upcause-hero">` — lines 1036–1160 (section 19, "The hero: five designs, one at a time (new in 25)")
- `<style id="upcause-nav">` — lines 1161–1216 (section 20, "The nav and the first screen (new in 26)")

Both blocks are **late in the cascade** and deliberately override earlier blocks (base `.nav` at line 164–165, glass `.nav` at line 937, `.sec.first{--pad:…}` at line 118). Port them in the same order, or fold the final computed value into one module and delete the overridden declaration (see "Cascade notes").

---

## 0. SHIPPED HERO — read this first

```html
<!-- line 26 -->
<html lang="en" data-theme="dark" data-hero="pixel">
```

```js
/* line 45, inside the first bootstrap script in <head> */
root.setAttribute("data-hero", "pixel");   /* this page ships the pixel hero only */
```

So `html[data-hero]` is **always `"pixel"`** on the shipped page. It is set twice (static attribute in the HTML *and* re-asserted by the inline bootstrap script before first paint).

**Consequence for this build:**

| Design | Selector prefix | Status in the shipped build |
| --- | --- | --- |
| dawn | `html[data-hero="dawn"]` | dead code |
| paper | `html[data-hero="paper"]` | dead code |
| **pixel** | `html[data-hero="pixel"]` | **LIVE — the only one that renders** |
| cloud | `html[data-hero="cloud"]` | dead code |
| poster | `html[data-hero="poster"]` | dead code |

The markup for *all five* is present in the DOM (lines 1324–1380-ish): the shared `.hx` layer contains `.hx-fb`, `.hx-sky`, `.hx-land`, `.hx-px`, six `.hx-cl`, two `.hx-fig`, one `.hx-chip`; and four sibling `.hv` blocks (`.hv-paper`, `.hv-pixel`, `.hv-cloud`, `.hv-poster`) follow the copy. Everything is hidden by `.hx>*,.hv{display:none}` and un-hidden only by the matching `html[data-hero="…"]` rule.

### Recommendation: port the PIXEL hero only

Port only `html[data-hero="pixel"]` plus the **shared** rules (§19 preamble, §20 in full). Reasons:

1. In Next.js + CSS Modules these variants cost real bytes and real DOM. Four of the five would ship hidden elements (including two extra `<canvas>` nodes for dawn's sky/land, six `.hx-cl` divs, and the whole paper card stack with its copy) that no user can ever see — and screen readers skip them only because the containers are `aria-hidden="true"`.
2. Each dead variant drags in dependencies: the paper variant mutates **global theme tokens** (`html[data-theme="light"][data-hero="paper"]` re-defines `--bg/--card/--well/--tile/--float/--card-solid/--bgc`), the cloud and dawn variants need extra canvas/DOM, and the hero story script (lines ~1415+) branches on the design.
3. If the variants are kept, they should be a *design-exploration* artifact, not production code. If the product team wants to A/B them later, re-add one variant at a time behind a route/flag.

Everything below still documents all five **literally**, so a later port is possible without re-reading the HTML. Each variant section is tagged DEAD or LIVE.

---

## 1. §19 preamble — shared tokens and shared hero chrome (lines 1037–1066)

### 1.1 Tokens (lines 1037–1038) — ancestor-state dependent

```css
:root{
  --bgc:10,10,10;
  --grain2:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 -.6 0 0 0 .34'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
}
html[data-theme="light"]{
  --bgc:245,245,244;
  --grain2:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='g' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .07 0 0 0 0 .07 0 0 0 0 .06 -.6 0 0 0 .32'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
}
```

- `--bgc` is an **unwrapped RGB triplet** used as `rgba(var(--bgc), α)` — never as a colour on its own. It is consumed by `.hx-chip`, `.hc`, `.nav::before` (§20) and by the paper theme override.
- `--grain2` is a 220×220 fractal-noise SVG data URI; only the **paper** hero uses it (`background:var(--grain2) 0 0/220px 220px`). Light theme swaps white noise (`0 0 0 0 1 …`, alpha `.34`) for near-black noise (`.07 .07 .06`, alpha `.32`).
- Keep the data URIs byte-identical (`%25` for `%`, `%23` for `#`). In a CSS Module they can stay inline; do **not** re-encode.

### 1.2 Stagger (line 1039)

```css
.hero .rise{animation-delay:calc(var(--i, 0) * .08s)}
```

`.rise` entrance animation is defined elsewhere; here only the per-item delay. Each `.rise` element inside `.hero` carries an inline `--i` index; 80 ms apart.

### 1.3 Hero box and the two layers (lines 1054–1059)

```css
.hero{
  position:relative;
  isolation:isolate;
  overflow:visible;
  padding-top:clamp(76px,8.6vw,120px);
  padding-bottom:clamp(48px,7vw,88px);
}
.hero h1 em{font-style:italic}

.hx{position:absolute;inset:0;z-index:-1;pointer-events:none}
.hx>*,.hv{display:none}
.hv{position:relative;z-index:1}
.hx canvas{position:absolute;left:0;top:0;width:100%;height:100%}
```

- `.hx` = everything that sits **behind** the copy (`z-index:-1`, works because `.hero` creates a stacking context via `isolation:isolate`).
- `.hv` = the blocks that sit **under** the copy, in normal flow, `z-index:1`.
- `.hx>*,.hv{display:none}` is the master switch: **direct children of `.hx`** and every `.hv` are hidden until a `html[data-hero="…"]` rule turns them on. Note it is `>` (direct children only).
- `.hx canvas` sizes any canvas to the layer; the hero story script sets the backing-store size. Canvas ⇒ **client component**.
- `.hero`'s `padding-bottom` is overridden by **every** variant (and again by §20 for pixel ≥901px), so the `clamp(48px,7vw,88px)` base value is only a fallback for an unknown `data-hero`.

### 1.4 Small shared parts (lines 1060–1066)

```css
.h-mono{font:500 11.5px/1.3 var(--mono);color:var(--t4)}
.h-dot{flex:none;display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--up)}
.hero.g1 .h-dot.s{background:var(--warn)}
.hero.g2 .h-dot.s{background:var(--down)}
.hero.ok .h-dot.s{background:var(--up)}
.h-big{display:block;font:400 clamp(1.7rem,2.6vw,2.2rem)/1.05 var(--serif);letter-spacing:-.02em;color:var(--t1);font-variant-numeric:tabular-nums}
.h-btn{display:inline-flex;align-items:center;height:30px;padding:0 12px;border-radius:var(--r2);background:var(--bf);color:var(--bf-t);font-size:13px;font-weight:500}
```

**Hero state classes.** The script under the hero puts `g1 g2 g3 g4 g5` and `ok` on `.hero` to drive the incident story. Selectors that depend on them:

| Selector | Effect |
| --- | --- |
| `.hero.g1 .h-dot.s` | status dot → `--warn` |
| `.hero.g2 .h-dot.s` | status dot → `--down` |
| `.hero.ok .h-dot.s` | status dot → `--up` |
| `.hero.g1:not(.ok) .hc .f1 .fine` / `.bad` | cloud card row 1 swap |
| `.hero.g2:not(.ok) .hc .fine` / `.bad` | cloud all-rows swap |
| `.hero.g3 .hq.q3`, `.hero.g4 .hq.q4`, `.hero.g5 .hq.q5` | cloud quote reveal |
| `.hero.g1:not(.ok) .hp-bars i.w` | poster bars → warn |
| `.hero.g2:not(.ok) .hp-bars i.hit` | poster bars → down |
| `.hero.ok .hp-bars i.hit, .hero.ok .hp-bars i.w` | poster bars → down @ .45 |
| `.hero.g2 .hp-note` | poster note opacity 1 |

In React these become a single state value on the hero wrapper, e.g. `className={cx(s.hero, s[phase], ok && s.ok)}`. The timing lives in the hero script (specced separately); **it is `setTimeout`/`Date`-driven ⇒ client component**.

---

## 2. §19a — DAWN (lines 1068–1080) — DEAD in this build

A night sky with drifting clouds over mountains; three green lights are the three regions; one peak turns amber then red; a chip label explains it; dawn breaks on the fix.

```css
html[data-hero="dawn"] .hero{padding-bottom:clamp(170px,19vw,270px)}
html[data-hero="dawn"] .hx{
  top:-61px; bottom:-90px;
  -webkit-mask-image:linear-gradient(#000 calc(100% - 80px),transparent);
          mask-image:linear-gradient(#000 calc(100% - 80px),transparent);
}
html[data-hero="dawn"] .hx-fb,
html[data-hero="dawn"] .hx-sky,
html[data-hero="dawn"] .hx-land{display:block}

.hx-fb{
  position:absolute; inset:0;
  background:
    radial-gradient(60% 34% at 66% 70%,rgba(255,132,76,.34),transparent 70%),
    linear-gradient(#05070b 0%,#0a1626 38%,#0d3033 68%,var(--bg) 84%);
}
html[data-theme="light"] .hx-fb{
  background:
    radial-gradient(60% 34% at 66% 70%,rgba(255,196,150,.5),transparent 70%),
    linear-gradient(var(--bg) 0%,#cfe0f0 40%,#f6efe2 70%,var(--bg) 86%);
}

.hx-sky{opacity:0;transition:opacity 1.2s}
.hx.is-gl .hx-sky{opacity:1}

html[data-hero="dawn"] .hx-chip{display:inline-flex}
.hx-chip{
  position:absolute; left:0; top:0;
  align-items:center; gap:8px;
  height:26px; margin:0; padding:0 11px;
  border-radius:999px;
  background:rgba(var(--bgc),.74);
  -webkit-backdrop-filter:blur(8px); backdrop-filter:blur(8px);
  box-shadow:0 0 0 1px rgba(var(--ink),.16);
  font-size:12.5px; line-height:1; color:var(--t1);
  white-space:nowrap;
  opacity:0; transition:opacity .35s;
}
.hx-chip.on{opacity:1}
.hx-chip[data-s="warn"] .h-dot{background:var(--warn)}
.hx-chip[data-s="down"] .h-dot{background:var(--down)}
```

Sub-elements required: `.hx-fb` (painted sky/fireball backdrop, pure CSS), `canvas.hx-sky` (drawn by the hero script), `canvas.hx-land` (mountains, drawn by the script), `p.hx-chip > i.h-dot + span` (the label; the script writes its text, toggles `.on`, and sets `data-s="warn" | "down"`, and positions it via inline `left`/`top`).

Ancestor/state dependencies: `html[data-hero="dawn"]`, `html[data-theme="light"]` (for `.hx-fb` — note this override is **not** scoped to dawn), `.hx.is-gl` (script-added once the sky canvas is ready), `.hx-chip.on`, `.hx-chip[data-s]`.

Light-theme override: only `.hx-fb`'s background (warm daylight gradient).

Browser-only: two canvases, `is-gl` gating, chip positioning.

---

## 3. §19b — PAPER (lines 1082–1110) — DEAD in this build

Textured paper in a frame, four floating cards (plain alert / why / cost / fix), a barcode strip made of uptime bars, and two oversized words.

### 3.1 Theme hijack (line 1083) — the one global side effect

```css
html[data-theme="light"][data-hero="paper"]{
  --bg:#f1ece1;
  --card:#f8f4ea;
  --well:#ebe5d8;
  --tile:#fffdf8;
  --float:#fffdf8;
  --card-solid:#f8f4ea;
  --bgc:241,236,225;
}
```

> In the light theme the **whole page** turns to warm paper — not just the hero. Porting paper means accepting a second light palette across every section.

### 3.2 Frame and figures

```css
html[data-hero="paper"] .hero{padding-bottom:clamp(8px,2vw,24px)}
html[data-hero="paper"] .hx{background:var(--grain2) 0 0/220px 220px}
html[data-hero="paper"] .hx::before{
  content:""; position:absolute;
  top:14px; bottom:0; left:50%;
  width:min(100% - 24px,1226px);
  transform:translateX(-50%);
  border:1px solid var(--ol2); border-bottom:0;
}
html[data-hero="paper"] .hx-fig{
  display:block; position:absolute; top:28px;
  font:500 11.5px/1 var(--mono); color:var(--t4); white-space:nowrap;
}
.hx-fig.a{left:calc(50% - min(50% - 12px,613px) + 16px)}
.hx-fig.b{right:calc(50% - min(50% - 12px,613px) + 16px)}
```

`.hx::before` is the three-sided frame (no bottom edge). `.hx-fig.a` / `.hx-fig.b` are mono captions pinned 16px inside the frame's left/right edges — the `613px` is half of `1226px`, so the maths must stay paired with the frame width.

Copy (verbatim, markup lines 1335–1336):
- `.hx-fig.a` → `N° 25 · Uptime monitoring`
- `.hx-fig.b` → `sgp · fra · iad`

> These two spans live inside the shared `.hx` and are shown **only** under paper; they are present-but-hidden under pixel.

### 3.3 The card stack

```css
html[data-hero="paper"] .hv-paper{display:block}
.hp-stack{
  display:grid;
  grid-template-columns:repeat(4,minmax(0,1fr));
  max-width:1000px;
  margin:clamp(30px,4.5vw,56px) auto 0;
  padding:0 14px;
}
.hp-c{position:relative;margin:0 -9px;transform:translateY(var(--y)) rotate(var(--r))}
.hp-c>div{
  height:100%; padding:16px 18px;
  border-radius:var(--r4);
  background:var(--tile);
  border:1px solid var(--ol);
  box-shadow:0 22px 40px -24px rgba(var(--ink),.5);
  text-align:left; font-size:13.5px; line-height:1.5; color:var(--t3);
  animation:hp-bob 5s ease-in-out infinite alternate;
  animation-delay:var(--d);
}
.hp-c b{display:block;font-weight:500;color:var(--t1)}
.hp-c .h-btn{margin-bottom:8px}
.hp-tag{display:flex;align-items:center;gap:7px;margin-bottom:10px}
@keyframes hp-bob{to{transform:translateY(-7px)}}
```

Per-card custom properties set inline in the markup: `--y` (vertical offset), `--r` (rotation), `--d` (bob delay). **Gotcha:** `.hp-c` uses `transform` for the layout tilt and `.hp-c>div` animates `transform` for the bob — two different elements, deliberately, so the keyframe can own `transform` outright.

### 3.4 Barcode strip and the two words

```css
.hp-strip{
  position:relative; display:flex; gap:2px;
  height:clamp(30px,3.6vw,46px);
  margin-top:clamp(26px,4vw,44px);
  overflow:hidden;
}
.hp-strip i{flex:none;background:var(--t1)}
.hp-strip::after{
  content:""; position:absolute; top:0; bottom:0; left:0;
  width:2px; background:var(--down);
  animation:hp-scan 9s linear infinite;
}
@keyframes hp-scan{to{left:100%}}

.hp-words{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:clamp(20px,5vw,64px);
  padding-top:clamp(18px,2.6vw,30px);
  text-align:left;
}
.hp-words b{display:block;font:400 clamp(3rem,8.4vw,6.6rem)/.95 var(--serif);letter-spacing:-.035em;color:var(--t1)}
.hp-words span{display:block;margin-top:8px;font-size:15px;color:var(--t3)}
```

`.hp-strip i` bars take their width from inline styles (barcode rhythm). The `::after` scan line animates `left` (layout-animating, not compositor-friendly — keep as-is for fidelity, or convert to `transform` only if the brief allows).

### 3.5 Paper media query

```css
@media (max-width:760px){
  .hp-stack{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:0}
  .hp-c{margin:0;transform:rotate(var(--r))}        /* drops --y */
  .hp-words{grid-template-columns:minmax(0,1fr)}
  html[data-hero="paper"] .hx-fig.b{display:none}   /* right caption hidden */
}
```

---

## 4. §19c — PIXEL (lines 1112–1116) — **LIVE, this is the shipped hero**

Pixel blocks in the brand's greens around the headline. A cluster goes amber, red, then green, and a status line under the form narrates it.

```css
html[data-hero="pixel"] .hero{padding-bottom:clamp(110px,13vw,190px)}
html[data-hero="pixel"] .hx-px{display:block}
html[data-hero="pixel"] .hv-pixel{display:flex;justify-content:center;margin-top:20px}
.hp-tick{
  display:inline-flex; align-items:center; gap:9px;
  min-height:30px; margin:0; padding:4px 13px;
  border-radius:999px;
  background:var(--float);
  box-shadow:var(--float-sh);
  font:500 12px/1.3 var(--mono);
  color:var(--t1);
  text-align:left;
}
```

That is the **entire** pixel ruleset in §19 — everything visual is drawn into `canvas.hx-px` by the hero script (`hx.querySelector(".hx-px").getContext("2d")`, line 1483). The canvas gets its box from the shared `.hx canvas{position:absolute;left:0;top:0;width:100%;height:100%}`.

Required sub-elements (markup lines 1324–1365):

```html
<div class="hx" id="hx" aria-hidden="true">
  …
  <canvas class="hx-px"></canvas>
  …
</div>
…
<div class="wrap hv hv-pixel" aria-hidden="true">
  <p class="hp-tick"><i class="h-dot s"></i><span data-tick>checkout-api · 3 of 3 regions passing</span></p>
</div>
```

Copy, verbatim: **`checkout-api · 3 of 3 regions passing`** (initial text; the hero script rewrites `[data-tick]`'s textContent as the story runs — the later strings belong to the hero-script spec, not this CSS spec).

- `i.h-dot.s` is the status dot driven by `.hero.g1 / .g2 / .ok` (see §1.4). The `.s` suffix is required for the state rules to match.
- The whole `.hv-pixel` block is `aria-hidden="true"` — it is narration for sighted users only. Keep the attribute.
- `.hx` has `id="hx"` and `aria-hidden="true"`; the script looks it up by id.
- Light theme: **no pixel-specific override**. The canvas colours come from the script reading theme tokens; `.hp-tick` follows `--float` / `--float-sh` / `--t1`, which already flip with `html[data-theme="light"]` (tokens at lines 58–86).
- Pixel's `padding-bottom` is replaced on wide screens by §20b, and replaced with a flat `56px` below 901px — see §7.

Browser-only: `<canvas>` 2D drawing, `devicePixelRatio`, resize handling, the timed story. All of the pixel hero's visuals must live in a `"use client"` component.

---

## 5. §19d — CLOUD (lines 1118–1136) — DEAD in this build

A soft sky with clouds, and two glass cards: the three regions and the incident.

```css
html[data-hero="cloud"] .hero{padding-bottom:clamp(56px,7vw,96px)}
html[data-hero="cloud"] .hx{top:-61px;overflow:hidden;background:linear-gradient(#0a1424,#0e1c2e 52%,var(--bg))}
html[data-theme="light"][data-hero="cloud"] .hx{background:linear-gradient(#b9d7f7,#e1eefb 58%,var(--bg))}

html[data-hero="cloud"] .hx-cl{
  display:block; position:absolute;
  border-radius:50%;
  background:radial-gradient(closest-side,rgba(170,200,240,.16),rgba(170,200,240,0));
  animation:hc-drift 24s ease-in-out infinite alternate;
}
html[data-theme="light"][data-hero="cloud"] .hx-cl{
  background:radial-gradient(closest-side,rgba(255,255,255,.96),rgba(255,255,255,0));
}
@keyframes hc-drift{to{transform:translateX(42px)}}

html[data-hero="cloud"] .hv-cloud{
  display:flex; flex-wrap:wrap; justify-content:center;
  gap:18px; margin-top:clamp(26px,3.4vw,40px);
}
.hc{
  width:min(100%,var(--w));
  padding:16px 18px;
  border-radius:18px;
  background:rgba(var(--bgc),.62);
  border:1px solid rgba(var(--ink),.12);
  -webkit-backdrop-filter:blur(12px); backdrop-filter:blur(12px);
  box-shadow:0 26px 50px -30px rgba(10,30,70,.7);
  text-align:left; font-size:13.5px; color:var(--t3);
  transform:rotate(var(--r));
  animation:hp-bob 6s ease-in-out infinite alternate;
  animation-delay:var(--d);
}
html[data-theme="light"] .hc{background:rgba(255,255,255,.66);border-color:#fff}
.hc p{display:flex;align-items:center;gap:9px;min-height:30px;margin:0}
.hc p.h-mono{min-height:0;margin-bottom:6px}
.hc p b{font-weight:500;color:var(--t1)}
.hc p>span:last-child{margin-left:auto;font:500 12.5px var(--mono);font-variant-numeric:tabular-nums}
.hc .bad{display:none;color:var(--down)}
.hero.g1:not(.ok) .hc .f1 .fine,.hero.g2:not(.ok) .hc .fine{display:none}
.hero.g1:not(.ok) .hc .f1 .bad,.hero.g2:not(.ok) .hc .bad{display:inline}
.hq{opacity:.3;transition:opacity .4s}
.hero.g3 .hq.q3,.hero.g4 .hq.q4,.hero.g5 .hq.q5{opacity:1}
```

Sub-elements: six `i.hx-cl` clouds (positions, sizes and per-cloud `animation-duration` are **inline styles** in the markup, lines 1329–1334):

```html
<i class="hx-cl" style="left:-6%;top:6%;width:44%;height:26%"></i>
<i class="hx-cl" style="right:-8%;top:14%;width:46%;height:28%;animation-duration:31s"></i>
<i class="hx-cl" style="left:20%;top:38%;width:38%;height:20%;animation-duration:38s"></i>
<i class="hx-cl" style="right:10%;top:2%;width:28%;height:16%;animation-duration:28s"></i>
<i class="hx-cl" style="left:-6%;top:58%;width:50%;height:30%;animation-duration:42s"></i>
<i class="hx-cl" style="right:-4%;top:64%;width:44%;height:28%;animation-duration:35s"></i>
```

Plus `.hv-cloud > .hc` glass cards, each with inline `--w` (max width), `--r` (rotation), `--d` (bob delay); rows are `<p>` with a leading `<b>` and a trailing `<span>` pushed right by `margin-left:auto`; the first row of card 1 is `.f1`; each row has a `.fine` span and a hidden `.bad` span that swap by hero phase; `.hq.q3/.q4/.q5` are the dimmed quote lines that light up on `g3/g4/g5`.

Light-theme overrides: `.hx` sky gradient (`#b9d7f7 → #e1eefb 58% → var(--bg)`), `.hx-cl` cloud fill (opaque white), `.hc` glass (white @ .66, border `#fff`). Note `html[data-theme="light"] .hc` is **not** scoped to `[data-hero="cloud"]`.

`.hc` shares `@keyframes hp-bob` with paper (defined in §19b) — a cross-variant dependency: if you port cloud without paper you must carry `hp-bob` over.

---

## 6. §19e — POSTER (lines 1138–1156) — DEAD in this build

A very large 99.98% over ninety days of uptime bars, with the one bad night marked.

```css
html[data-hero="poster"] .hero{padding-bottom:clamp(36px,5vw,64px)}
html[data-hero="poster"] .hx{top:-61px;background:radial-gradient(56% 42% at 50% 0,var(--lift),transparent 72%)}
html[data-hero="poster"] .hv-poster{display:block;margin-top:clamp(26px,4vw,52px);text-align:left}

.hp-n{display:flex;align-items:flex-end;justify-content:space-between;gap:16px}
.hp-n b{font:400 clamp(4.4rem,14vw,11.5rem)/.86 var(--serif);letter-spacing:-.045em;color:var(--t1)}
.hp-n span{max-width:22em;padding-bottom:.6em;font-size:15px;line-height:1.5;color:var(--t3);text-align:right}

.hp-bars{display:flex;align-items:flex-end;gap:3px;height:clamp(110px,15vw,200px);margin-top:clamp(34px,4vw,46px)}
.hp-bars i{
  flex:1; height:100%; border-radius:2px;
  background:var(--up); opacity:var(--o);
  transform-origin:50% 100%;
  animation:hp-wave 3.2s ease-in-out infinite alternate;
  animation-delay:var(--d);
}
@keyframes hp-wave{to{transform:scaleY(.72)}}
.hero.g1:not(.ok) .hp-bars i.w{background:var(--warn);opacity:1}
.hero.g2:not(.ok) .hp-bars i.hit{background:var(--down);opacity:1}
.hero.ok .hp-bars i.hit,.hero.ok .hp-bars i.w{background:var(--down);opacity:.45}

.hp-note{position:absolute;left:0;bottom:calc(clamp(110px,15vw,200px) + 10px);margin:0;white-space:nowrap;opacity:0;transition:opacity .4s}
.hero.g2 .hp-note{opacity:1}

@media (max-width:640px){
  .hp-n{flex-direction:column;align-items:flex-start}
  .hp-n span{padding-bottom:0;text-align:left}
}
```

Sub-elements: `.hv-poster > .hp-n` (`<b>` the big number, `<span>` the caption), `.hp-bars > i` ×90 with inline `--o` (resting opacity) and `--d` (wave delay), marker classes `.w` (warn night) and `.hit` (the bad night), and `.hp-note` absolutely positioned above the bar row.

**Gotcha:** `.hp-note`'s `bottom` repeats the bar height `clamp(110px,15vw,200px)` literally; if the bar height changes, change both. Prefer hoisting it to a local custom property on port.

Light theme: the `.hx` wash uses `var(--lift)` which already flips (`rgba(255,255,255,.055)` dark @ line 856 → `rgba(255,255,255,.85)` light @ line 861). No poster-specific light rule.

---

## 7. §19 tail — global guards (lines 1158–1159)

```css
@media (prefers-reduced-motion:reduce){.hx-sky{transition:none}}
@media print,(forced-colors:active){.hx{display:none}}
```

- Reduced motion only kills the dawn sky **fade** here. The per-variant infinite animations (`hp-bob`, `hp-scan`, `hc-drift`, `hp-wave`) are **not** disabled by this block — **UNCLEAR: whether a global `prefers-reduced-motion` reset exists in an earlier style block; if not, this is an accessibility gap worth fixing on port (confirm against the earlier CSS sections before deciding).**
- The whole `.hx` backdrop disappears in print and in forced-colors (high-contrast) mode.

---

## 8. §20 — The nav and the first screen (lines 1161–1216), in full

Design intent, quoted from the source comment (lines 1162–1169):

> Nothing here says "scroll". The page shows it instead.
> Nav: no bar. Over the hero it is only the logo, the links and the buttons, on the page itself.
> Once the page moves, glass fades in behind it and fades out downward, so there is no edge.
> The link of the section on screen turns bright; that is the only marker.
> First screen: the hero is compact, and four gaps share `--room` so that the top of the demo window
> (its dots and times) rises above the bottom of the screen and is cut off by it.
> `--room` is estimated from the screen height here and set exactly by `#upcause-nav-js`.

### 8.1 The fitting variables (lines 1170–1171)

```css
:root{
  --room:clamp(-28px,100vh - 875px,200px);
  --h1:min(5.2vw,7.8vh);
}
@supports (height:100svh){
  :root{
    --room:clamp(-28px,100svh - 875px,200px);
    --h1:min(5.2vw,7.8svh);
  }
}
```

- `--room` = leftover vertical space after an 875px "content budget", clamped to **[-28px, 200px]**. Negative means "squeeze"; positive means "add air".
- `--h1` = headline size candidate, the smaller of 5.2vw and 7.8vh (7.8svh where supported).
- The `@supports (height:100svh)` duplicate upgrades `vh → svh` so mobile browser chrome does not break the fit. Keep **both** rules; the `@supports` block must come after.
- `100vh - 875px` inside `clamp()` is valid math only because `clamp` arguments are calc-contexts. Do not "simplify" it to `calc()`-less forms, and do not drop the spaces around `-`.

### 8.2 JS that refines `--room` (cross-reference, not in this range)

`#upcause-nav-js` (around lines 3195–3225) re-measures and writes an inline `--room` on `<html>`:

```js
if (!stage || !wide.matches || y > 4 || root.getAttribute("data-hero") !== "pixel") return;
root.style.setProperty("--room", "0px");
…
root.style.setProperty("--room", Math.max(-28, Math.min(200, need < 0 ? need / 0.86 : need)).toFixed(1) + "px");
```

Key facts for the port:
- It runs **only** when the page is at the top (`y > 4` aborts), **only** on wide screens (a `matchMedia` query), and **only** when `data-hero === "pixel"` — more confirmation that pixel is the shipped hero.
- It zeroes `--room` first, measures the demo stage, then clamps to the same **[-28, 200]** range, dividing a negative need by `0.86` (because the coefficients below sum to ~0.86 — see 8.5).
- `matchMedia` + layout measurement + inline style on `document.documentElement` ⇒ **client component / `useLayoutEffect`**. Full behaviour belongs to the nav-script spec; reproduce the constants exactly (`875`, `-28`, `200`, `0.86`, `y > 4`, `toFixed(1)`).

### 8.3 The bar-less nav (lines 1174–1186)

```css
.nav{border:0;background:none;-webkit-backdrop-filter:none;backdrop-filter:none}
.nav::before{
  content:""; position:absolute; z-index:-1;
  left:0; right:0; top:0;
  height:calc(100% + 28px);
  background:linear-gradient(rgba(var(--bgc),.86) 55%,rgba(var(--bgc),0));
  -webkit-backdrop-filter:saturate(1.4) blur(16px);
          backdrop-filter:saturate(1.4) blur(16px);
  -webkit-mask-image:linear-gradient(#000 65%,transparent);
          mask-image:linear-gradient(#000 65%,transparent);
  opacity:0; transition:opacity .35s;
  pointer-events:none;
}
.nav.is-scrolled::before{opacity:1}

.nav-in{display:grid;grid-template-columns:1fr auto 1fr;gap:16px;height:64px}
.nav .brand{grid-column:1;justify-self:start}
.nav-links{grid-column:2;gap:4px}
.nav-links a{padding:8px 12px;white-space:nowrap}
.nav-links a[aria-current]{color:var(--t1)}
.nav-end{grid-column:3;justify-self:end;gap:4px}

.nav .theme{width:36px;height:36px;border-radius:var(--r3);box-shadow:none;color:var(--t2);transition:background-color .2s,color .2s}
.nav-login{display:inline-flex;align-items:center;height:36px;padding:0 12px;border-radius:var(--r3);color:var(--t2);font-size:14px;text-decoration:none;white-space:nowrap;transition:background-color .2s,color .2s}
.nav .theme:hover,.nav-login:hover{background:rgba(var(--ink),.08);color:var(--t1)}
.nav .nav-cta{height:36px;margin-left:8px;padding:0 14px;border-radius:var(--r3);font-size:14px}
```

What this overrides (must be reconciled on port):

| Earlier rule | This block |
| --- | --- |
| line 164 `.nav{position:sticky;top:0;z-index:50;background:var(--bg);border-bottom:1px solid var(--ol)}` | removes the border and the background (keeps sticky/z-index/top) |
| line 937 `.nav{background:rgba(var(--bgc),.7);backdrop-filter:saturate(1.6) blur(16px)}` | removes the always-on glass; moves it to `::before`, gated on `.is-scrolled` with `saturate(1.4) blur(16px)` |
| line 165 `.nav-in{display:flex;align-items:center;gap:28px;width:min(100% - 40px,1160px);height:60px;margin-inline:auto}` | switches to **grid** `1fr auto 1fr`, gap 16px, height **64px**; keeps the inherited width/margin |
| line 173 `.nav-links{display:flex;gap:2px}` | gap 4px, placed in column 2 |
| line 174 `.nav-links a{padding:6px 10px;…}` | padding 8px 12px + `white-space:nowrap` |
| line 176 `.nav-end{display:flex;align-items:center;gap:8px;margin-left:auto}` | gap 4px, column 3, `justify-self:end` (the inherited `margin-left:auto` is now redundant) |

Notes:
- `.nav::before` relies on `.nav-in{position:relative}` → **no**: it positions against `.nav` itself, which must be a containing block. `.nav` is `position:sticky` (line 164) so it qualifies. Do not drop `position:sticky`.
- `z-index:-1` on `::before` requires `.nav`'s own stacking context (`z-index:50`) so the glass paints behind the links but above the page.
- `height:calc(100% + 28px)` + the mask make the glass fade out 28px **below** the nav — this is the "no edge" effect. Both `-webkit-mask-image` and `mask-image` are present; keep both.
- **`.is-scrolled` is JS state** (scroll listener) ⇒ client component.
- **`a[aria-current]`** is the only active-section marker — attribute presence, any value. The scroll-spy that sets it is browser-only (likely `IntersectionObserver`); the rule must match on presence, not on `aria-current="page"`.
- `--bgc` here is the §19 token, so the nav glass follows the theme (and would follow the paper hero's palette, if paper shipped).

### 8.4 Small-screen menu (lines 1188–1204)

Source comment: `The menu on small screens: a two-line icon, and Log in and Start monitoring at the foot of the panel`

```css
.menu{margin-left:6px}
.menu-btn{position:relative;display:block;width:40px;height:40px;border-radius:var(--r3);color:var(--t1);transition:background-color .2s}
.menu-btn:hover,.menu[open] .menu-btn{background:rgba(var(--ink),.08)}
.menu-btn::before,.menu-btn::after{
  content:""; position:absolute; left:12px; top:19px;
  width:16px; height:1.5px; border-radius:2px;
  background:currentColor;
  transition:transform .3s var(--ease);
}
.menu-btn::before{transform:translateY(-3px)}
.menu-btn::after{transform:translateY(3px)}
.menu[open] .menu-btn::before{transform:rotate(45deg)}
.menu[open] .menu-btn::after{transform:rotate(-45deg)}

.menu-panel{gap:2px}
.menu[open] .menu-panel{animation:evin .3s var(--ease) backwards}
.menu-foot{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px;padding-top:10px;border-top:1px solid rgba(var(--ink),.09)}
.menu-panel .menu-foot .btn{height:44px;padding:0 12px;border-radius:var(--r3);font-size:15px}
.menu-panel .menu-foot .btn-f{display:inline-flex;color:var(--bf-t)}
.menu-panel .menu-foot .btn-f:hover{background:var(--bf-h)}

@media (max-width:960px){
  .nav-links{display:none}
  .menu{display:block}
  .nav .theme{width:40px;height:40px}
}
@media (max-width:560px){
  .nav-login{display:none}
}
```

- The menu is a native `<details class="menu">` + `<summary>` (base rules at lines 182–189: `.menu{display:none}`, `summary{list-style:none;cursor:pointer}`, `::-webkit-details-marker{display:none}`, `.menu-panel{position:absolute;left:0;right:0;top:calc(100% + 8px);display:grid;padding:8px;border-radius:var(--r4);background:var(--float);box-shadow:var(--float-sh)}`). `[open]` is the **native** state — no JS needed for open/close. In React, keep `<details>`; do not reimplement with `useState` unless a required behaviour (outside-click close, route-change close) demands it.
- The icon: two 16×1.5px bars at `top:19px`, offset ±3px; on `[open]` they rotate ±45° into an X. Because the open state replaces `translateY` with `rotate`, both bars land on the same centre line — the X is formed without extra translation.
- `@keyframes evin` (line 699, elsewhere): `from{opacity:0;transform:translateY(6px)}`. `backwards` fill so the panel starts hidden.
- Breakpoints: **960px** hides the desktop links and shows the burger (and grows the theme button to 40px, matching the burger); **560px** hides the `Log in` text link (it still exists in `.menu-foot`).

### 8.5 §20b — fitting the first screen (lines 1206–1215)

Source comment:

> The first screen. On wide screens the gap above the headline, under the status line, above the demo heading and above the demo window all follow `--room`: more room, more air; less room, tighter. The headline also follows the screen height, so short laptop screens get a slightly smaller one.

```css
@media (min-width:901px){
  html[data-hero="pixel"] .hero{
    padding-top:calc(48px + var(--room) * .4);
    padding-bottom:max(0px,var(--room) * .14);
  }
  html[data-hero="pixel"] .hero h1{font-size:clamp(2.5rem,var(--h1),4.4rem)}
  html[data-hero="pixel"] .sec.first{--pad:calc(44px + var(--room) * .28)}
  html[data-hero="pixel"] .sec.first .body{margin-top:calc(30px + var(--room) * .18)}
}
@media (max-width:900px){
  html[data-hero="pixel"] .hero{padding-bottom:56px}
}
```

The four `--room` consumers (the "four gaps"), with their coefficients:

| Gap | Rule | Base | × `--room` |
| --- | --- | --- | --- |
| above the headline | `.hero` padding-top | 48px | 0.40 |
| under the status line | `.hero` padding-bottom | 0px floor via `max(0px, …)` | 0.14 |
| above the demo heading | `.sec.first --pad` | 44px | 0.28 |
| above the demo window | `.sec.first .body` margin-top | 30px | 0.18 |

Coefficients sum to **0.40 + 0.14 + 0.28 + 0.18 = 1.00**; the JS divides a *negative* need by **0.86**, i.e. by the sum excluding the clamped-at-zero `padding-bottom` term (1.00 − 0.14 = 0.86) — because when `--room` is negative, `max(0px, var(--room)*.14)` contributes nothing. Preserve all five numbers together; changing one without the others breaks the fit.

Other facts:
- `@media (min-width:901px)` overrides `html[data-hero="pixel"] .hero{padding-bottom:clamp(110px,13vw,190px)}` from §19c **and** the base `.hero` paddings from §19 preamble. `@media (max-width:900px)` replaces it with a flat `56px`.
- `.sec.first{--pad:clamp(48px,6vw,80px)}` at line 118 ("tight handoff from hero — no decorative gap") is the fallback that this block overrides on wide screens.
- `.sec.first` also escapes the section ornaments: `.sec:not(.first)::before` / `::after` (lines 873–874) mean the first section has **no** number/marker rule above it.
- **Breakpoint gap:** `min-width:901px` / `max-width:900px` leave fractional viewport widths in (900, 901) matching neither. At those widths the hero falls back to `clamp(110px,13vw,190px)`. Replicate literally (it is harmless), or close the gap with `max-width:900.98px` only if the team agrees to deviate.
- Everything in §20b is scoped to `html[data-hero="pixel"]` — if only the pixel hero is ported, the attribute can be dropped from the selectors, **but** the JS still reads `root.getAttribute("data-hero") !== "pixel"`, so keep `data-hero="pixel"` on `<html>` (or update the script in lockstep).

---

## 9. Cascade notes and port checklist

1. **Order matters.** `#upcause-hero` then `#upcause-nav`, and both after the base/theme/section CSS. In CSS Modules, either import in that order from one place or bake the final values in and delete the overridden declarations (recorded in the table in 8.3).
2. **Specificity of the master switch.** `.hx>*,.hv{display:none}` (0,1,1 / 0,1,0) is beaten by `html[data-hero="x"] .y` (0,2,1). If you refactor the variant selectors to plain classes, re-check that the reveal still wins.
3. `.hv{display:none}` and `.hv{position:relative;z-index:1}` are two rules on the same line; the second does not restore display.
4. **Ancestor-state selectors used in this range:** `html[data-theme="light"]`, `html[data-hero="dawn"|"paper"|"pixel"|"cloud"|"poster"]`, the combined `html[data-theme="light"][data-hero="paper"|"cloud"]`, `.hero.g1 … .g5`, `.hero.ok`, `.hero.gN:not(.ok)`, `.hx.is-gl`, `.hx-chip.on`, `.hx-chip[data-s="warn"|"down"]`, `.nav.is-scrolled`, `.nav-links a[aria-current]`, `.menu[open]`.
5. **Inline custom properties the markup must supply:** `--i` (`.rise`), `--y`/`--r`/`--d` (`.hp-c`), `--w`/`--r`/`--d` (`.hc`), `--o`/`--d` (`.hp-bars i`), per-cloud `left/right/top/width/height/animation-duration` (`.hx-cl`), bar widths on `.hp-strip i`. These are data, not styling — pass them as `style={{ '--d': … }}` from an array in the component.
6. **Tokens consumed but defined elsewhere:** `--mono`, `--serif`, `--ease`, `--t1`–`--t4`, `--up`, `--warn`, `--down`, `--bg`, `--ink`, `--ol`, `--ol2`, `--lift`, `--tile`, `--float`, `--float-sh`, `--card`, `--card-solid`, `--well`, `--bf`, `--bf-h`, `--bf-t`, `--s3`, `--r2`, `--r3`, `--r4`, `--pad`, `--edge`.
7. **Client-only surfaces in this range:** the three `<canvas>` layers (`.hx-sky`, `.hx-land`, `.hx-px`); the hero story timers that toggle `g1…g5`/`ok` and rewrite `[data-tick]`; `.is-gl`; `.is-scrolled` scroll listener; `aria-current` scroll-spy; `matchMedia` + measurement that writes inline `--room`. Everything else is static CSS and can render on the server.
8. **Do not lose `aria-hidden="true"`** on `#hx`, `.hv-pixel` (and the other `.hv` blocks if ported) — the decorative narration must stay out of the accessibility tree.
9. All five hero markup blocks carry class `wrap` alongside `hv hv-*`; `wrap` is the shared max-width container from an earlier section.
