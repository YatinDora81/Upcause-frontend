# Home page CSS — Part 2 (sections 8–14)

Source of truth: `/Users/yatindora/Developer/web-projects/up-time/frontend/temp/index.html`, **lines 387–693** (the `<style>` block, sections 8 through 14).
Everything below is transcribed literally from those lines. Formatting is expanded for readability; **no property, value, selector or comment has been added, removed or renamed.**

Scope note: this document covers the *authored desktop/base* rules only. Responsive overrides for these same classes live elsewhere in the stylesheet (see “Out-of-range dependencies” at the end) and are specified in other parts of this design pack.

---

## 0. Conventions used throughout these sections

### Custom properties consumed (all defined OUTSIDE this range, in the `:root` / theme block)

Colour tokens: `--bg`, `--ink` (an **RGB triplet**, always used as `rgba(var(--ink),a)`), `--t1`, `--t2`, `--t3`, `--t4`, `--ol`, `--ol2`, `--s3`, `--s4`, `--tile`, `--tile-sh`, `--float`, `--float-sh`, `--up`, `--upc` (RGB triplet), `--down`, `--downc` (RGB triplet), `--warn`, `--warnc` (RGB triplet).

Shape/typography tokens: `--r2`, `--r3` (radii), `--mono`, `--serif`, `--ios` (font stacks), `--ease` (easing curve).

Locally-set/locally-read custom properties **inside** this range:

| Property | Set by | Read by | Meaning |
| --- | --- | --- | --- |
| `--s` | `.pv-dev { --s:1px }` | nothing in this range | a scale/hairline unit consumed by iOS-device sub-components defined elsewhere |
| `--p` | **JS, inline on `.wire`** | `.wire i { transform:scaleX(var(--p,0)) }` | fraction (0–1) of the escalation wait elapsed. Default `0`. |
| `--h` | **inline per bar** on `.ebars i` | `.ebars i { height:var(--h) }` | bar height for the deploy-correlation chart |

### Keyframes referenced but defined outside this range

`ringw` (used by `.ring`, `.nd.ringing .nd-ic`), `blink` (`.nd.ringing .nd-r::before`), `dash` (`.bl path.wait`), `evin` (`.hrow.done .hdone`, `.posted .sp-live`, `.chat.done .plan-done`, `.faq .a`), `tick` (`.cg i span.tick`).

### Shared/utility classes referenced but defined outside this range

`.ic` (icon sizing base), `.lab`, `.chip`, `.btn`, `.box`, `.mono`, `.lede`, `.join`, `.r2`, `.bc`, `.bc-t`, `.bc-top`, `.bc-v`, `.b5`, `.b7`, `.bento`, `.tk` (base of `.tk3`), `.tline`.

---

## 1. Section 8 — Channels

Source comment (line 387), verbatim:

```
/* ===== 8. Channels: the alert and how it arrives on the left, the nine channels and the timeline on the right ===== */
```

### 8.1 CSS (lines 388–449)

```css
.flowv{padding:32px 24px}
.src{width:min(100%,470px);padding:16px 18px;text-align:left}
.src .ui-top{margin-bottom:8px;font-size:13px}
.src-t{font-size:20px;line-height:1.3;letter-spacing:-.02em;font-weight:500;color:var(--t1)}

.via{position:relative;display:grid;place-items:center;width:100%;height:76px}
.via::before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed var(--ol2)}
.via-pill{position:relative;display:inline-flex;align-items:center;gap:10px;min-height:40px;
  padding:4px 6px 4px 14px;border-radius:999px;background:var(--float);box-shadow:var(--float-sh);
  font-size:14px;font-weight:500;color:var(--t1);white-space:nowrap}

#ch-ico{display:inline-flex}
#ch-ico .ic{width:17px;height:17px}

.pv{display:grid;align-content:start;width:min(100%,470px);min-height:350px;text-align:left}
.pvc{overflow:hidden;font-size:14px;line-height:1.45;color:var(--t2)}
.pv-bar{display:flex;align-items:center;gap:9px;padding:11px 16px;
  border-bottom:1px solid rgba(var(--ink),.09);font-size:13px;color:var(--t1)}
.pv-bar b{font-weight:500}
.pv-bar .lab{margin-left:auto}
.pv-ico{display:inline-flex}
.pv-ico .ic{width:16px;height:16px}
.pv-b{padding:16px}

.thr{display:grid;grid-template-columns:30px minmax(0,1fr);gap:12px}
.thr-h{display:flex;align-items:center;gap:8px;margin-bottom:4px;font-size:14px;color:var(--t1)}
.thr-h b{font-weight:500}
.pv-b>.thr-h{margin-bottom:12px}
.thr-t{color:var(--t1)}

.ava{flex:none;width:30px;height:30px;border-radius:50%;background:var(--bg);
  box-shadow:inset 0 0 0 1px rgba(var(--ink),.14)}
.ava svg{width:100%;height:100%;fill:none;stroke-width:6.5;stroke-linecap:round;stroke-linejoin:round}
.ava .u{stroke:var(--t1)}
.ava .hat{stroke:var(--up)}

.msg-t{font-size:17px;line-height:1.35;font-weight:500;letter-spacing:-.014em;color:var(--t1)}

.rows{margin-top:14px}
.rows>div{display:grid;grid-template-columns:84px minmax(0,1fr);gap:12px;padding:10px 0;
  border-top:1px solid rgba(var(--ink),.09);font-size:14px}
.rows dt{color:var(--t4);font-size:13px;padding-top:1px}
.rows dd{color:var(--t1)}
.pv .rows>div{padding:8px 0;font-size:13.5px}
.thr .rows{margin-top:10px;padding-left:12px;border-left:3px solid var(--down)}
.thr .rows>div:first-child,.bub .rows>div:first-child{border-top:0}

.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.pv pre{font-size:12px}

.bub{padding:11px 14px;border-radius:14px;font-size:13.5px;line-height:1.45}
.bub.me{justify-self:end;max-width:88%;border-bottom-right-radius:4px;background:var(--t1);color:var(--bg)}
.bub.bot{border-bottom-left-radius:4px;background:var(--s3);color:var(--t2)}
.pv .bub{max-width:94%}
.pv .bub .thr-t{font-weight:500}
.bub .rows{margin-top:8px}
.bub time{display:block;margin-top:6px;font-size:11px;color:var(--t4);text-align:right}

/* A slice of a dark phone screen, for the push alert and the phone call */
.pv-dev{--s:1px;display:grid;gap:8px;padding:20px 12px 14px;border-radius:26px;
  background:linear-gradient(180deg,#1b1c20,#08080a);
  box-shadow:0 0 0 1px rgba(0,0,0,.7),inset 0 0 0 1px rgba(255,255,255,.08);
  color:#fff;font-family:var(--ios)}
.pv-dev .lab{color:rgba(255,255,255,.6);text-align:center}
.call{justify-items:center;gap:5px;padding:26px 18px 22px;text-align:center}
.call b{font-size:20px;font-weight:600}
.ring{display:grid;place-items:center;width:58px;height:58px;margin-bottom:8px;border-radius:50%;
  background:rgba(var(--warnc),.16);color:var(--warn);animation:ringw 1.4s ease-out infinite}
.ring .ic{width:24px;height:24px}
.call-t{max-width:32ch;margin:10px 0 12px;font-size:14.5px;line-height:1.45;color:rgba(255,255,255,.92)}
.key{display:grid;place-items:center;width:48px;height:48px;border-radius:50%;
  background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);
  font-size:21px;font-weight:500}

.pv-f{display:grid;justify-items:center;gap:10px;margin-top:22px;text-align:center}
.pv-h{font-size:17px;font-weight:500;letter-spacing:-.015em;color:var(--t1)}
.pts{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}

/* The nine channel buttons */
.chs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;max-width:400px}
.ch-b{display:grid;justify-items:center;gap:10px;padding:18px 6px 14px;border:0;border-radius:var(--r3);
  background:var(--tile);box-shadow:var(--tile-sh);color:var(--t3);font-size:13px;font-weight:500;
  cursor:pointer;transition:box-shadow .2s,color .2s}
.ch-b:hover{color:var(--t1)}
.ch-b[aria-pressed="true"]{color:var(--t1);box-shadow:inset 0 0 0 1.5px var(--t1)}
.ch-i{display:grid;place-items:center;width:44px;height:44px;border-radius:var(--r3);background:var(--s3);
  box-shadow:inset 0 0 0 1px rgba(var(--ink),.07);color:var(--t1)}
.ch-i .ic{width:21px;height:21px}
.ch-i .ic.logo{width:24px;height:24px}
```

### 8.2 DOM structure implied

```
.bc.bc-top.b7.r2.box                      (bento cell — see §8.4)
└─ .bc-v.flowv                            (bento visual area, 32px 24px padding)
   ├─ .src.box?                           the source alert card, max 470px wide, left-aligned
   │   ├─ .ui-top                         (flex row, space-between — defined in §10) + .src .ui-top override
   │   └─ .src-t                          the alert headline, 20px/1.3
   ├─ .via                                76px-tall connector lane
   │   ├─ ::before                        vertical dashed hairline down the centre
   │   └─ .via-pill                       floating pill, centred by place-items
   │       ├─ #ch-ico   (id! single instance per page) → contains one .ic (17×17)
   │       └─ label text + (trailing element inside the 6px right padding, e.g. a chip/avatar)
   └─ .pv (preview) — grid, align-content:start, max 470px, min-height 350px
       ├─ .pvc                            clipped preview chrome (overflow:hidden)
       │   ├─ .pv-bar                     app/title bar: .pv-ico (16×16 .ic), <b>, .lab (pushed right)
       │   └─ .pv-b                       16px body
       │       ├─ .thr-h                  (direct child → 12px bottom margin)
       │       ├─ .thr                    30px avatar column + content column
       │       │   ├─ .ava  > svg (.u, .hat paths)
       │       │   └─ content: .thr-h > b, .thr-t, .msg-t,
       │       │               .rows (dl) > div > dt + dd,
       │       │               .acts (button row)
       │       ├─ .bub.me / .bub.bot      chat bubbles, each may contain .thr-t, .rows, <time>
       │       └─ <pre>                   12px code sample (channel = webhook)
       ├─ .pv-dev                         dark phone slice variant of the preview
       │   ├─ .lab                        centred, white 60%
       │   └─ .call  (> .ring > .ic, b, .call-t, .key ×N keypad)
       └─ .pv-f                           footer under the preview
           ├─ .pv-h                       17px heading
           └─ .pts                        wrapped row of chips
   (right column of the same bento cell)
   └─ .chs                                3×3 grid of 9 .ch-b buttons, max-width 400px
       └─ .ch-b[aria-pressed]             > .ch-i > .ic (or .ic.logo) + text label
```

### 8.3 State / ancestor dependencies

* `.ch-b[aria-pressed="true"]` — the nine channel buttons are a **single-select toggle group**; the pressed one gets `inset 0 0 0 1.5px var(--t1)` and `--t1` text. `aria-pressed` must be rendered on every button (`"false"` for the rest).
* `#ch-ico` is an **id selector** — only one such node may exist; JS swaps its inner `<svg class="ic">` when the channel changes. Keep the id when porting (or re-point the selector).
* `.pv .bub`, `.pv .rows>div`, `.pv pre`, `.pv .bub .thr-t` are **descendant overrides**: these elements render differently inside `.pv` than they do elsewhere (e.g. in §12’s `.chat`).
* `.thr .rows` gets the red (`--down`) left rail; `.bub .rows` does not.
* `.ring` animates `ringw` **infinitely** → candidate for `prefers-reduced-motion` handling (handled elsewhere in the sheet).

### 8.4 Bento placement (from markup, line 1968–1969)

`<… class="bc bc-top b7 r2 box"> <… class="bc-v flowv">` — Channels occupies a **`b7`** cell that is also a **`bc-top`** cell, with the `r2` radius utility. `.flowv` is the padding modifier on its `.bc-v`.

---

## 2. Section 9 — Escalation policy

Source comment (lines 451–452), verbatim:

```
/* ===== 9. Escalation policy =====
   A step is one of: done, ringing, hit (acknowledged here), idle or off. --p is how much of a wait has passed. */
```

### 2.1 CSS (lines 453–490)

```css
.sim-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px;
  border-bottom:1px solid var(--ol);font-size:14px;color:var(--t1)}
.flow{display:grid;grid-template-columns:minmax(0,1fr) 72px minmax(0,1fr) 72px minmax(0,1fr);
  padding:clamp(14px,2vw,22px)}

.nd{display:flex;flex-direction:column;padding:18px 18px 0;overflow:hidden;
  transition:opacity .3s,box-shadow .3s}
.nd-top{display:flex;align-items:center;gap:12px}
.nd-ic{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;
  background:var(--s3);color:var(--t2);transition:background-color .3s,color .3s}
.nd-k{display:grid;font-size:12.5px;line-height:1.35;color:var(--t4)}
.nd-k b{font-size:13.5px;font-weight:500;color:var(--t2)}

.vol{display:flex;align-items:flex-end;gap:3px;height:18px;margin-left:auto;color:var(--t2)}
.vol i{width:4px;border-radius:2px;background:var(--ol2)}
.vol i:nth-of-type(1){height:7px}
.vol i:nth-of-type(2){height:12px}
.vol i:nth-of-type(3){height:18px}
.vol[data-v="1"] i:nth-of-type(1),
.vol[data-v="2"] i:nth-of-type(-n+2),
.vol[data-v="3"] i{background:currentColor}

.nd h3{margin-top:14px;font-size:18px}
.nd-ch{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0 16px}
.tline .nd-ch{margin:6px 0 4px}
.nd-r{display:flex;align-items:center;gap:10px;min-height:44px;margin:auto -18px 0;padding:10px 18px;
  border-top:1px solid rgba(var(--ink),.09);font-size:13.5px;color:var(--t3);
  transition:background-color .3s,color .3s}
.nd-r::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:currentColor}

.nd.hit{box-shadow:inset 0 0 0 1.5px var(--up)}
.nd.hit .nd-ic{background:rgba(var(--upc),.15);color:var(--up)}
.nd.hit .nd-r,.nd.hit .vol{color:var(--up)}
.nd.hit .nd-r{background:rgba(var(--upc),.08)}
.nd.ringing{box-shadow:inset 0 0 0 1.5px var(--warn)}
.nd.ringing .nd-ic{background:rgba(var(--warnc),.15);color:var(--warn);animation:ringw 1.4s ease-out infinite}
.nd.ringing .nd-r,.nd.ringing .vol{color:var(--warn)}
.nd.ringing .nd-r{background:rgba(var(--warnc),.07)}
.nd.ringing .nd-r::before{animation:blink 1s ease-in-out infinite}
.nd.idle,.nd.off{opacity:.42}

.wire{position:relative;align-self:center;height:2px;margin:0 8px;border-radius:2px;background:var(--ol2)}
.wire i{position:absolute;inset:0;border-radius:inherit;background:var(--warn);
  transform:scaleX(var(--p,0));transform-origin:0 50%}
.wire span{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);
  font:12px var(--mono);color:var(--t3);white-space:nowrap}

.sim-bar{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;padding:18px 22px;
  border-top:1px solid var(--ol)}
.sim-n{display:grid;gap:2px;min-width:112px}
.sim-n b{font-size:26px;line-height:1.05;letter-spacing:-.03em;font-weight:500;color:var(--t1);
  font-variant-numeric:tabular-nums}
.sim-n b.bad{color:var(--down)}
.sim-v{flex:1 1 280px;font-size:14.5px;line-height:1.5;color:var(--t2);text-wrap:pretty}
.sim-btns{display:flex;gap:8px;margin-left:auto}
.sim-btns [hidden]{display:none}
html:not(.js) .sim-btns{display:none}

.tk3{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 32px;margin-top:28px}
```

### 2.2 DOM structure implied

```
.box (card)
├─ .sim-top          header strip: left label … right label (space-between), 1px --ol bottom rule
├─ .flow             5-column grid: node | 72px wire | node | 72px wire | node
│   ├─ .nd[.hit|.ringing|.idle|.off]      step 1
│   │   ├─ .nd-top
│   │   │   ├─ .nd-ic          42px round icon
│   │   │   ├─ .nd-k           > b (name) + text (role/handle)
│   │   │   └─ .vol[data-v="0|1|2|3"] > i × 3    (margin-left:auto pushes it right)
│   │   ├─ h3                  step title, 18px
│   │   ├─ .nd-ch              wrapped channel chips
│   │   └─ .nd-r               full-bleed status row pinned to the bottom (margin:auto -18px 0)
│   │                          ::before renders the status dot in currentColor
│   ├─ .wire  (style="--p:…")  > i (fill) + span (caption, e.g. the wait label)
│   ├─ .nd … step 2
│   ├─ .wire …
│   └─ .nd … step 3
└─ .sim-bar          footer: .sim-n (> b[.bad] + caption) … .sim-v (prose) … .sim-btns (right)
```

`.tk3` is a **modifier on an existing `.tk` list/grid** (base defined outside this range) used for a three-column takeaway list below the card.

### 2.3 State / ancestor dependencies — IMPORTANT

| Selector | Owner | Effect |
| --- | --- | --- |
| `.nd.hit` | JS | green (`--up`) ring, tinted icon, tinted status row |
| `.nd.ringing` | JS | amber (`--warn`) ring, pulsing icon (`ringw`), blinking dot (`blink`) |
| `.nd.idle`, `.nd.off` | JS | `opacity:.42` (identical styling; semantics differ) |
| *(no class)* | — | the “done” state listed in the comment has **no CSS rule of its own** in this range. UNCLEAR: a `.nd.done` rule may exist elsewhere, or “done” is rendered as the default/unstyled state. |
| `.vol[data-v="1\|2\|3"]` | JS/SSR | lights 1, 2 or 3 bars via `currentColor` (so it inherits `.nd.hit`/`.nd.ringing` colour) |
| `.wire { --p }` | **JS inline style** | drives `scaleX` of the fill; defaults to `0` |
| `.sim-btns [hidden]` | JS | explicit `display:none` for `[hidden]` descendants (needed because the parent is `display:flex`) |
| `html:not(.js) .sim-btns` | **no-JS fallback** | the simulate/replay controls are hidden until the `js` class lands on `<html>` |
| `.tline .nd-ch` | ancestor `.tline` | tightens chip-row margins when the node appears inside a timeline (`.tline` defined elsewhere) |

**Browser-only:** the whole escalation simulation (class churn on `.nd`, `--p` on `.wire`, `.sim-n b.bad`, `[hidden]` toggling on `.sim-btns`) is driven by timers in a client component. `html.js` is set by an inline script.

---

## 3. Section 10 — Six question cards

Source comment (line 492), verbatim:

```
/* ===== 10. Six question cards ===== */
```

### 3.1 CSS (lines 493–541)

```css
.cards{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:16px}
.fc{grid-column:span 6;display:flex;flex-direction:column;gap:24px;padding:clamp(20px,2.6vw,28px)}
.c7{grid-column:span 7}
.c5{grid-column:span 5}
.fc-b{margin-top:auto}
.fc-b h3{font-family:var(--serif);font-size:clamp(1.6rem,2.4vw,2rem);font-weight:400;
  line-height:1.12;letter-spacing:-.02em}
.fc-b p{margin-top:8px;font-size:15px;line-height:1.55;color:var(--t3)}
.fc-b .lab{display:block;margin-bottom:8px}

.ui{padding:16px;font-size:13px;line-height:1.5;color:var(--t3)}
.ui-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.say{font-size:18px;line-height:1.35;letter-spacing:-.015em;color:var(--t1)}
.facts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:16px;
  padding-top:14px;border-top:1px solid rgba(var(--ink),.09)}
.facts div{display:grid;gap:3px}
.facts span+span{color:var(--t2)}

.dc-plot{position:relative;height:120px;margin-top:10px}
.ebars{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:6px;align-items:end;height:100%}
.ebars i{height:var(--h);border-radius:2px 2px 0 0;background:var(--ol2)}
.ebars i.hot{background:var(--down)}
.dmark{position:absolute;left:50%;top:0;bottom:0;border-left:1px dashed var(--t3)}
.dmark b{position:absolute;right:8px;top:0;font:500 11px var(--mono);color:var(--t1);white-space:nowrap}
.dgap{position:absolute;left:50%;top:30px;width:25%;height:8px;border:1px solid var(--t4);
  border-bottom:0;border-radius:3px 3px 0 0}
.dgap b{position:absolute;left:50%;top:-20px;transform:translateX(-50%);font:11px var(--mono);
  color:var(--t3);white-space:nowrap}

.seg{display:flex;flex-wrap:wrap;gap:6px}
.seg button{height:30px;padding:0 12px;border:0;border-radius:var(--r2);background:var(--s3);
  color:var(--t3);font-size:12.5px;cursor:pointer;transition:background-color .2s,color .2s}
.seg button:hover{color:var(--t1)}
.seg button[aria-pressed="true"]{background:var(--t1);color:var(--bg)}

.beams{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(40px,.8fr) minmax(0,1fr);
  grid-template-rows:repeat(3,42px);row-gap:10px;margin-top:16px}
.bn{grid-column:1;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 12px;
  border-radius:var(--r2);background:var(--s3)}
.bn b{font:500 12px var(--mono);color:var(--t1)}
.res{font:11.5px var(--mono)}
.res.idle{color:var(--t4)}
.res.wait{color:var(--warn)}
.bl{grid-column:2;grid-row:1/4;width:100%;height:100%;overflow:visible}
.bl path{fill:none;stroke:var(--t4);stroke-width:1.5;opacity:.45;vector-effect:non-scaling-stroke}
.bl path.ok{stroke:var(--up);opacity:1}
.bl path.bad{stroke:var(--down);opacity:1}
.bl path.wait{stroke:var(--warn);opacity:1;stroke-dasharray:4 5;animation:dash .6s linear infinite}
.bt{grid-column:3;grid-row:1/4;align-self:center;display:grid;gap:2px;padding:10px 12px;
  border-radius:var(--r2);background:var(--s3)}
.bt b{font-size:12.5px;font-weight:500;color:var(--t1);overflow-wrap:anywhere}
.verdict{min-height:3.2em;margin-top:14px;padding-top:12px;border-top:1px solid rgba(var(--ink),.09);
  font-size:14px;color:var(--t1)}

.calc{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:22px;align-items:center}
.calc label{display:block}
.calc output{font-weight:500;color:var(--t1);font-variant-numeric:tabular-nums}
.calc input{display:block;width:100%;height:24px;margin:8px 0 16px;accent-color:var(--t1);cursor:pointer}
.calc-out{display:grid;gap:4px;padding:16px;border-radius:var(--r2);background:rgba(var(--downc),.08);
  box-shadow:inset 0 0 0 1px rgba(var(--downc),.22)}
.calc-n{font-size:clamp(28px,3.4vw,40px);line-height:1.05;letter-spacing:-.04em;font-weight:500;
  color:var(--down);font-variant-numeric:tabular-nums}

.hrow{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;
  border-top:1px solid rgba(var(--ink),.09);color:var(--t2)}
.hrow .hdone{display:none}
.hrow.done .btn{display:none}
.hrow.done .hdone{display:inline-flex;align-items:center;gap:6px;color:var(--up);
  animation:evin .4s var(--ease) backwards}
.pm-title{font-size:15px;font-weight:500;line-height:1.35;color:var(--t1)}
.pm-meta{display:flex;align-items:center;gap:8px;margin:8px 0 4px}
```

### 3.2 Grid maths — the six cards

`.cards` is a **12-column** grid, `gap:16px`.

* `.fc` (every card): `grid-column: span 6` → two cards per row by default.
* `.c7` / `.c5`: override to `span 7` / `span 5` for the asymmetric rows (a `c7` + `c5` pair sums to 12).
* Each `.fc` is a column flexbox with `gap:24px`; `.fc-b` (the text block) uses `margin-top:auto` so copy is pinned to the **bottom** of the card and the demo/UI sits above it.

### 3.3 DOM structure implied (per card)

```
.cards
└─ .fc[.c7|.c5].box
   ├─ (demo)      one of the six demo widgets below
   └─ .fc-b
       ├─ .lab        small eyebrow (display:block, 8px below)
       ├─ h3          serif, clamp(1.6rem,2.4vw,2rem), weight 400
       └─ p           15px/1.55, --t3
```

Demo widgets, one per card:

1. **`.ui`** generic mini-UI: `.ui-top` (title … right-hand meta) + `.say` (18px quote) + `.facts` (3-col `div`s, each `span + span`, the second span in `--t2`).
2. **`.dc-plot`** deploy-correlation chart (120px tall, positioned): `.ebars` (12 columns, `i` bars with inline `--h`, `.hot` ones in `--down`) + `.dmark` (dashed vertical at 50%, label `b` to its left) + `.dgap` (bracket at `top:30px`, 25% wide, label `b` above it).
3. **`.seg`** segmented toggle: wrapped `button[aria-pressed]` row.
4. **`.beams`** three-row diagram: left column `.bn` ×3 (`b` mono name + `.res` status), middle `.bl` SVG spanning rows 1–4 with `path` (`.ok` / `.bad` / `.wait`), right `.bt` card spanning rows 1–4, vertically centred; `.verdict` text block beneath (reserves `3.2em` so it does not jump).
5. **`.calc`** slider calculator: left column `label` + `output` + `input[type=range]`; right column `.calc-out` with `.calc-n` big red number.
6. **`.hrow`** handover/checklist rows: content … `.btn` (hidden once done) and `.hdone` (shown once done). `.pm-title` / `.pm-meta` belong to the post-mortem card.

### 3.4 State / ancestor dependencies

* `.seg button[aria-pressed="true"]` → inverted chip (`--t1` background, `--bg` text). Every button needs an explicit `aria-pressed`.
* `.ebars i.hot`, `.res.idle`, `.res.wait`, `.bl path.ok|.bad|.wait` — all toggled by the demo scripts.
* `.bl path.wait` animates `dash` infinitely.
* `.hrow .hdone` is hidden by default; **`.hrow.done`** swaps `.btn` out for `.hdone` and plays `evin .4s var(--ease) backwards`. The `.done` class is on the row itself (self-state, not an ancestor).
* `.ebars i { height:var(--h) }` requires an **inline `--h` per bar** (12 bars). Safe for SSR — values are static markup, not JS.
* `.calc input` uses `accent-color` → native range styling; the slider + `output` require a client component.

---

## 4. Section 11 — Checks: world map + small check screens

Source comment (line 543), verbatim:

```
/* ===== 11. Checks: the world map and the small check screens ===== */
```

### 4.1 CSS (lines 544–587)

```css
.map{position:relative;width:100%;max-width:660px}
.map svg{width:100%;height:auto;overflow:visible}
.land{fill:none;stroke:var(--ol2);stroke-width:4.6;stroke-linecap:round;stroke-dasharray:0 10}
.mk-d{fill:var(--up)}
.mk-h{fill:var(--up);opacity:.2}
.mk-l{position:absolute;display:inline-flex;align-items:center;gap:7px;padding:3px 10px;border-radius:999px;
  background:var(--float);box-shadow:var(--float-sh);font-size:12px;color:var(--t2);white-space:nowrap;
  transform:translate(13px,-50%)}
.mk-l b{font:500 12px var(--mono);color:var(--up)}
.mk-l.lf{transform:translate(calc(-100% - 13px),-50%)}
.map-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;margin-bottom:16px}
.map-legend{display:none}

.req{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:var(--r2);
  background:var(--s3);color:var(--t1)}
.req .lab{margin-left:auto;color:var(--t3)}
.verb{padding:3px 6px;border-radius:4px;background:var(--t1);font:500 11px var(--mono);color:var(--bg)}
.asserts{gap:9px;margin-top:14px}
.asserts li{font-size:13px}
.ex{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px}
.ex b{display:block;font-weight:500;color:var(--t1)}

.beats{position:relative;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));margin:18px 0 4px}
.beats::before{content:"";position:absolute;left:8%;right:8%;top:9px;border-top:1px dashed var(--ol2)}
.beats li{position:relative;display:grid;justify-items:center;gap:6px;font-size:11.5px;color:var(--t4)}
.beats li::before{content:"";position:relative;width:19px;height:19px;border-radius:50%;
  background:var(--up);box-shadow:0 0 0 4px var(--tile)}
.beats li::after{content:"";position:absolute;left:50%;top:6px;width:9px;height:5px;margin-left:-4.5px;
  border:solid var(--tile);border-width:0 0 2px 2px;transform:rotate(-45deg)}
.beats .due::before{background:var(--tile);box-shadow:inset 0 0 0 2px var(--ol2),0 0 0 4px var(--tile)}
.beats .due::after{display:none}

.fsteps{counter-reset:s}
.fsteps li{counter-increment:s;display:flex;align-items:center;gap:10px;min-height:34px;
  border-top:1px solid rgba(var(--ink),.09)}
.fsteps li::before{content:counter(s);display:grid;place-items:center;flex:none;width:18px;height:18px;
  border-radius:50%;background:rgba(var(--upc),.14);font:500 10.5px var(--mono);color:var(--up)}
.fsteps .mono{margin-left:auto;color:var(--t4)}

.strip{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.strip>div{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:24px}
.strip>div+div{border-left:1px solid var(--ol)}
.strip h3{font-size:1.02rem}
.strip p{font-size:14px;line-height:1.5;color:var(--t3)}
.read{display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:8px;font:12.5px var(--mono);color:var(--t2)}
.read::before{content:"";flex:none;width:7px;height:7px;border-radius:50%;background:var(--up)}

.all-d{margin-top:16px}
.all-t{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;font-size:16px;
  font-weight:500;color:var(--t1);cursor:pointer;list-style:none}
.all-t::-webkit-details-marker{display:none}
.all-t::after{content:"Show";font-size:14px;font-weight:400;color:var(--t3)}
.all-d[open] .all-t::after{content:"Hide"}
.all{columns:4 200px;column-gap:32px;padding:4px 24px 0}
.all-g{break-inside:avoid;margin-bottom:26px}
.all-g h3{margin-bottom:6px;font-size:14px}
.all-g li{font-size:14px;line-height:1.9;color:var(--t3)}
```

### 4.2 Verbatim generated copy (pseudo-element `content`)

These two strings are **user-visible text produced by CSS** and must be reproduced exactly:

* `.all-t::after { content:"Show" }`
* `.all-d[open] .all-t::after { content:"Hide" }`

`.fsteps li::before { content: counter(s) }` renders the 1-based step number.

### 4.3 DOM structure implied

```
.map-top                      centred wrapped row of controls/labels above the map
  └─ .map-legend              present in the DOM but display:none at this width (see note)
.map                          position:relative, max-width 660px
  ├─ svg                      > path.land (dotted coastlines: stroke-dasharray 0 10 + round caps
  │                             renders as a dotted line of 4.6px dots), circle.mk-h (halo),
  │                             circle.mk-d (dot)
  └─ .mk-l[.lf] × N           absolutely positioned HTML labels, inline style supplies left/top;
                              default sits 13px to the RIGHT of its point, `.lf` flips it to the LEFT
                              (translate(calc(-100% - 13px),-50%))

small check screens (inside bento cells):
  .req      > .verb ("GET" etc.) + URL + .lab (pushed right)
  ul.asserts> li × N          (9px gap — note .asserts has no display declared here, so the gap
                               only applies if a base class/element style makes it a grid/flex.
                               UNCLEAR: base `ul` styling lives outside this range.)
  .ex       > b + value, wrapped, space-between
  ol/ul.beats > li × 6        dashed rail behind, each li = check-mark disc + caption;
                               li.due = hollow disc, no tick
  ol.fsteps > li × N          numbered counter discs + label + .mono (right-aligned)
  .strip    > div × 4         4 equal columns divided by 1px --ol rules; each div ends with .read
  details.all-d > summary.all-t + .all
                               .all = 4-up CSS multi-column list (`columns:4 200px`),
                               each .all-g = h3 + ul > li, kept whole with break-inside:avoid
```

### 4.4 State / ancestor dependencies

* `.all-d[open] .all-t::after` — the disclosure label flips `Show` → `Hide` purely in CSS (native `<details>`; **no JS needed**). `list-style:none` + `::-webkit-details-marker{display:none}` remove both marker renderings.
* `.beats .due` — class on the list item for the “next, not yet run” beat.
* `.map-legend{display:none}` at base width — UNCLEAR: it is presumably revealed in a media query outside this range (mobile legend). Keep the node in the DOM.
* `.mk-l` positions come from **inline `left`/`top` percentages** on each label; `.lf` is an authored (static) flip, not JS state.
* `.strip>div+div` border means the dividers are **adjacent-sibling** driven — do not hard-code a border on every cell.

---

## 5. Section 12 — Platform bento

Source comment (line 589), verbatim:

```
/* ===== 12. Platform: status page, API, reports, commands, integrations, team ===== */
```

### 5.1 CSS (lines 590–637)

```css
.sp{width:min(100%,480px);padding:20px;text-align:left}
.sp-top{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:15px;
  font-weight:500;color:var(--t1)}
.sp-ban{display:flex;align-items:center;gap:10px;margin-top:16px;padding:12px 16px;border-radius:var(--r2);
  background:rgba(var(--upc),.1);box-shadow:inset 0 0 0 1px rgba(var(--upc),.24);
  font-size:14px;font-weight:500;color:var(--up)}
.sp-ban i{width:8px;height:8px;border-radius:50%;background:currentColor}
.sp-row{margin-top:16px}
.sp-l{display:flex;justify-content:space-between;margin-bottom:6px;font-size:13px;color:var(--t2)}
.ubars{display:grid;grid-template-columns:repeat(90,minmax(0,1fr));gap:2px;height:26px}
.ubars i{border-radius:1px;background:var(--up);opacity:.85}
.ubars i.part{background:var(--warn);opacity:1}
.sp-note{min-height:4.6em;margin-top:18px;padding-top:16px;border-top:1px solid rgba(var(--ink),.09);
  font-size:13.5px;color:var(--t2)}
.sp-wait{color:var(--t4)}
.sp-live{display:none}
.posted .sp-wait{display:none}
.posted .sp-live{display:block;animation:evin .4s var(--ease) backwards}

/* The drafted update, lying over the corner of the status page */
.draft{justify-self:end;width:min(100%,330px);margin-top:-26px;padding:14px 16px;border-radius:var(--r3);
  background:var(--float);box-shadow:var(--float-sh);font-size:13.5px;line-height:1.5;color:var(--t2);
  text-align:left}
.draft .ui-top{margin-bottom:8px}
.draft .lab,.mailc .lab{color:var(--t3)}
.draft .draft-done{display:none;align-items:center;gap:6px}
.draft.done .draft-go,.draft.done .draft-w{display:none}
.draft.done .draft-done{display:flex}
html:not(.js) .draft,html:not(.js) .sp-wait{display:none}
html:not(.js) .sp-live{display:block}

.codet{width:100%;max-width:440px;overflow:hidden;text-align:left}
.code-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;
  border-bottom:1px solid rgba(var(--ink),.09);font-size:12.5px;color:var(--t2)}
pre{padding:16px;overflow-x:auto;font:12.5px/1.75 var(--mono);color:var(--t2);tab-size:2}
pre .c{color:var(--t4)}
pre .s{color:var(--t1)}
.mailc{justify-self:end;display:grid;gap:2px;width:min(92%,280px);margin-top:-14px;padding:12px 14px;
  border-radius:var(--r3);background:var(--float);box-shadow:var(--float-sh);font-size:13px;
  line-height:1.45;color:var(--t1);text-align:left}

.chat{display:grid;gap:10px;width:100%;max-width:400px;text-align:left}
.chat .bub.bot{margin-right:20px;background:var(--float);box-shadow:var(--float-sh)}
.plan{display:grid;gap:6px;margin:10px 0 2px}
.plan li{display:flex;gap:8px}
.plan li::before{content:"+";font:500 12px/1.65 var(--mono);color:var(--up)}
.plan-done{display:none;margin-top:12px}
.chat.done .plan-go{display:none}
.chat.done .plan-done{display:block;animation:evin .4s var(--ease) backwards}

/* Three rows of chips that run off both edges of the card */
.cloudv{padding-inline:0}
.cloud{display:grid;gap:10px;width:100%;padding:12px 0;overflow:hidden;
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent);
  mask-image:linear-gradient(90deg,transparent,#000 14%,#000 86%,transparent)}
.cloud p{display:flex;gap:10px;width:max-content;margin-left:50%;transform:translateX(-50%)}
.cloud p:nth-child(2){transform:translateX(calc(-50% - 34px))}
.cloud .chip{height:36px;padding:0 14px;border-radius:var(--r2);background:var(--tile);
  box-shadow:var(--tile-sh);font-size:13px;color:var(--t1)}
.cloud .chip .ic{width:15px;height:15px}

.team li{display:flex;align-items:center;gap:10px;min-height:42px}
.team li+li{border-top:1px solid rgba(var(--ink),.09)}
.team b{font-weight:500;color:var(--t1)}
.team .chip{margin-left:auto}
.who{display:grid;place-items:center;flex:none;width:26px;height:26px;border-radius:50%;
  background:var(--s4);font:500 10px var(--mono);color:var(--t1)}
```

### 5.2 Generated copy

* `.plan li::before { content:"+" }` — a literal plus sign as the bullet for every plan line.

### 5.3 DOM structure implied

```
bento cell 1 — status page (.bc bc-top b7 box / .bc-v)
  ├─ .sp.box                       480px max, left-aligned
  │   ├─ .sp-top                   page title … right-hand meta
  │   ├─ .sp-ban                   > i (dot) + "all systems…" text, green tint
  │   ├─ .sp-row × N
  │   │   ├─ .sp-l                 service name … uptime %
  │   │   └─ .ubars                EXACTLY 90 <i> bars (90-day strip), .part = amber
  │   └─ .sp-note                  reserved 4.6em
  │       ├─ .sp-wait              placeholder copy (grey) — hidden once .posted
  │       └─ .sp-live              the posted update — shown once .posted
  └─ .draft                        floats over the bottom-right corner of .sp
      (justify-self:end + margin-top:-26px pulls it up over the card)
      ├─ .ui-top  > .lab
      ├─ .draft-w                  the draft body / textarea preview
      ├─ .draft-go                 the "post" button
      └─ .draft-done               confirmation row (display:none → flex when .draft.done)

bento cell 2 — API
  ├─ .codet.box                    440px max, clipped
  │   ├─ .code-top                 filename/endpoint … language or copy control
  │   └─ pre                       mono 12.5/1.75, spans: .c = comment (--t4), .s = string (--t1)
  └─ .mailc                        floating 280px email/report card, pulled up 14px, right-aligned

bento cell 3 — commands / assistant
  └─ .chat                         400px max, 10px gap
      ├─ .bub.me                   user message (base in §8)
      ├─ .bub.bot                  assistant message — inside .chat it becomes a FLOAT card
      │   ├─ .plan > li × N        each line prefixed with "+"
      │   ├─ .plan-go              the confirm button (hidden when .chat.done)
      │   └─ .plan-done            the result block (shown when .chat.done)

bento cell 4 — integrations (.bc-v.cloudv → padding-inline:0)
  └─ .cloud
      ├─ p (row 1)                 flex row of .chip, width:max-content, centred by margin-left:50% + translateX(-50%)
      ├─ p (row 2)                 same, offset LEFT by an extra 34px  (:nth-child(2))
      └─ p (row 3)                 same as row 1
      edges faded by a horizontal mask (transparent → #000 14% → #000 86% → transparent)

bento cell 5 — team
  └─ ul.team > li × N              > .who (26px mono initials) + b (name) + role + .chip (right)
```

### 5.4 State / ancestor dependencies — IMPORTANT

| Selector | Trigger | Effect |
| --- | --- | --- |
| `.posted .sp-wait` / `.posted .sp-live` | `.posted` on an **ancestor** (the status-page card/section) | swaps placeholder for the live update, animating in with `evin .4s var(--ease) backwards` |
| `.draft.done .draft-go`, `.draft.done .draft-w` | `.done` on `.draft` itself | hidden |
| `.draft.done .draft-done` | same | `display:flex` |
| `.chat.done .plan-go` / `.chat.done .plan-done` | `.done` on `.chat` | swap, with `evin` on the result |
| `html:not(.js) .draft`, `html:not(.js) .sp-wait` | **no-JS** | both hidden |
| `html:not(.js) .sp-live` | **no-JS** | forced `display:block` so the static page still shows the posted state |

**No-JS contract:** without `html.js` the status-page demo renders in its *final* state (live update visible, draft card gone). With JS it starts in the waiting state and the script adds `.posted` / `.done`. Replicate this exactly — the `html:not(.js)` rules are the SSR/first-paint appearance.

**Note on `pre`:** this is a **bare element selector** with global reach (`pre{padding:16px;…}`). It also governs `.pv pre` in §8 (which only overrides `font-size:12px`). In CSS Modules this must be hoisted to a global stylesheet or wrapped in `:global(pre)`.

### 5.5 Bento placement (from markup)

Platform cells use `bc bc-top b7 box` (line 2309), `bc b5 box` (lines 2328, 2392), `bc b7 box` (line 2404), each wrapping a `.bc-v` (one of which is `.bc-v cloudv`, line 2382).

---

## 6. Section 13 — Rules, setup, questions

Source comments (lines 639–640, 645), verbatim:

```
/* ===== 13. Rules, setup, questions ===== */
/* Six rules in one box, divided by hairlines. Each ends with what you get instead. */
/* Each rule starts with a small struck-through circle: the thing it never does */
```

### 6.1 CSS (lines 641–666)

```css
.rules{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));overflow:hidden}
.rule{display:flex;flex-direction:column;margin:-1px 0 0 -1px;padding:clamp(22px,2.8vw,32px);
  border:solid var(--ol);border-width:1px 0 0 1px}
.rule p{margin-top:8px;font-size:15px;line-height:1.55;color:var(--t3)}
.rule .then{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:auto;padding-top:20px;
  font-size:13px;color:var(--t4)}

.no{position:relative;width:32px;height:32px;margin-bottom:18px;border-radius:50%;
  box-shadow:inset 0 0 0 1.5px var(--t3)}
.no::before{content:"";position:absolute;left:5px;right:5px;top:15px;height:1.5px;background:var(--t3);
  transform:rotate(-45deg)}
.num{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%;
  background:var(--t1);font-size:13.5px;font-weight:600;letter-spacing:0;color:var(--bg)}

.setup .bc-v{min-height:190px}
.mini-ui{display:grid;gap:8px;width:100%;max-width:340px;padding:14px;font-size:13px;color:var(--t2);
  text-align:left}
.mu-in{padding:8px 12px;border-radius:var(--r2);background:var(--s3);color:var(--t1);
  white-space:nowrap;overflow:hidden}
.mu-chips{display:flex;flex-wrap:wrap;gap:6px}
.mu-chips .on{background:var(--t1);color:var(--bg)}
.mu-row{display:grid;grid-template-columns:52px minmax(0,1fr);gap:10px}

.split{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:32px clamp(32px,6vw,80px);
  align-items:start}
.split-h{position:sticky;top:96px}
.split-h .lede{margin-top:16px}

.faq{padding:8px}
.faq details{border-radius:var(--r3);transition:background-color .25s}
.faq details[open]{background:rgba(var(--ink),.04)}
.faq summary{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 18px;
  font-size:17px;font-weight:500;color:var(--t1);cursor:pointer;list-style:none}
.faq summary::-webkit-details-marker{display:none}
.faq summary::after{content:"";flex:none;width:9px;height:9px;margin-right:4px;border:solid var(--t3);
  border-width:0 1.5px 1.5px 0;transform:rotate(45deg);transition:transform .3s var(--ease)}
.faq details[open] summary::after{transform:rotate(225deg)}
.faq .a{padding:0 18px 22px;max-width:62ch;color:var(--t3);animation:evin .4s var(--ease) backwards}
.faq .a b{display:block;margin-bottom:6px;font-weight:500;color:var(--t1)}
```

### 6.2 The hairline-grid trick (do not “clean this up”)

`.rules` is a 3-column grid with `overflow:hidden`. Each `.rule` draws **only** a top and left border (`border-width:1px 0 0 1px`) and is pulled back by `margin:-1px 0 0 -1px`, so adjacent borders collapse into single hairlines and the outermost top/left hairlines are clipped by the parent’s `overflow:hidden`. Six rules → 3 columns × 2 rows. Changing the margins or the border-width breaks the grid.

### 6.3 DOM structure implied

```
.rules.box
└─ .rule × 6                      column flex
   ├─ .no                         32px struck-through circle (ring via inset box-shadow,
   │                              slash via ::before rotated -45deg)
   ├─ h3                          the rule
   ├─ p                           explanation
   └─ .then                       "instead you get …" row, pinned to the bottom (margin-top:auto),
                                  13px --t4, may contain chips/.num

.setup                            section wrapper; forces every descendant .bc-v to min-height:190px
└─ (bento cells) > .bc-v > .mini-ui
   ├─ .mu-in                      single-line faux input (nowrap + overflow hidden)
   ├─ .mu-chips  > .chip, one of which has .on (inverted)
   └─ .mu-row                     52px label column + content column

.split                            4fr / 7fr two-column layout (32px row gap, clamp(32px,6vw,80px) column gap)
├─ .split-h                       LEFT: sticky heading block (top:96px) > h2 + .lede
└─ .faq                           RIGHT: 8px padded container
   └─ details[open?]              rounded, tinted when open
      ├─ summary                  question text … chevron (::after)
      └─ .a                       answer; > b (lead-in, block) + prose, max 62ch
```

### 6.4 State / ancestor dependencies

* `.faq details[open]` → `background: rgba(var(--ink),.04)`; `.faq details[open] summary::after` rotates the chevron `45deg → 225deg` over `.3s var(--ease)`. **Native `<details>`; no JS.**
* `.faq .a` plays `evin .4s var(--ease) backwards` every time it is revealed.
* `.setup .bc-v` is an **ancestor-scoped override** of the shared bento visual area — only inside `.setup`.
* `.mu-chips .on` — the selected chip in the mini setup UI (static in markup unless the setup demo animates it; UNCLEAR which).
* `.split-h { position:sticky; top:96px }` — the 96px must stay in sync with the sticky header height defined elsewhere.

---

## 7. Section 14 — Final block + footer

Source comment (line 668), verbatim:

```
/* ===== 14. Final block: a clock counting down to the visitor's next 3:01 a.m., then the footer ===== */
```

### 7.1 CSS (lines 669–692)

```css
.end{margin-top:clamp(96px,12vw,160px);padding:clamp(48px,7vw,96px) clamp(20px,4vw,56px);text-align:center}
.end-in{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center}
.end-now{color:var(--t3)}
.end-now b{font-weight:500;color:var(--t1);font-variant-numeric:tabular-nums}

.clock{display:flex;align-items:flex-start;justify-content:center;gap:clamp(4px,1vw,12px);margin-top:22px;
  font-variant-numeric:tabular-nums}
.cg{display:inline-grid;grid-template-columns:auto auto;gap:10px clamp(4px,.8vw,8px)}
.cg i{position:relative;display:grid;place-items:center;width:clamp(42px,7.6vw,92px);
  height:clamp(58px,10.4vw,124px);border-radius:clamp(8px,1.2vw,14px);background:var(--tile);
  box-shadow:var(--tile-sh);overflow:hidden;font-style:normal;font-size:clamp(32px,6vw,74px);
  font-weight:500;line-height:1;color:var(--t1)}
.cg i::after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:rgba(var(--ink),.14)}
.cg i span{display:block}
.cg i span.tick{animation:tick .3s var(--ease)}
.cg small{grid-column:1/-1;font-size:13px;color:var(--t4)}
.clock>b{display:grid;place-items:center;height:clamp(58px,10.4vw,124px);font-size:clamp(24px,4vw,52px);
  font-weight:400;color:var(--t4)}

.end h2{margin-top:clamp(32px,4.5vw,52px)}
.end .lede{max-width:520px;margin-top:14px}
.end .join{margin-top:28px;text-align:left}
html:not(.js) .end-now,html:not(.js) .clock{display:none}

.foot{padding:clamp(48px,7vw,88px) 0 40px}
.foot-grid{display:grid;grid-template-columns:minmax(0,1.7fr) repeat(3,minmax(0,1fr));gap:32px}
.foot-brand p{max-width:26em;margin-top:14px;font-size:14.5px;color:var(--t3)}
.foot-h{margin-bottom:8px;font-size:14px;font-weight:500;color:var(--t1)}
.foot-col a{display:block;width:fit-content;padding:4px 0;font-size:14.5px;color:var(--t3);
  text-decoration:none;transition:color .2s}
.foot-col a:hover{color:var(--t1)}
.foot-base{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;margin-top:40px;
  padding-top:20px;border-top:1px solid var(--ol);font-size:13px;color:var(--t4)}
.dock{display:none}
```

### 7.2 DOM structure implied

```
section.end
└─ .end-in                        (z-index:1 above whatever decorative layer the .end box paints)
   ├─ .end-now                    "it is <b>HH:MM</b> where you are" style line — b is tabular-nums
   ├─ .clock                      flex row, items aligned to the TOP
   │   ├─ .cg                     one group per unit (hours / minutes / seconds)
   │   │   ├─ i > span            tens digit   (i is a flip-card tile; span.tick animates the change)
   │   │   ├─ i > span            units digit
   │   │   └─ small               unit caption, spans both columns (grid-column:1/-1)
   │   ├─ b                       the ":" separator, 124px-tall centred, --t4
   │   ├─ .cg                     …
   │   ├─ b                       ":"
   │   └─ .cg                     …
   ├─ h2                          closing headline
   ├─ .lede                       max 520px
   └─ .join                       sign-up form/CTA, LEFT-aligned inside the centred block

footer.foot
├─ .foot-grid                     1.7fr + 3 equal columns, 32px gap
│   ├─ .foot-brand                > logo + p (max 26em)
│   └─ .foot-col × 3              > .foot-h + a × N (each a is display:block, width:fit-content)
└─ .foot-base                     wrapped space-between legal row, 1px --ol top rule

.dock                             display:none at this width (mobile dock, revealed elsewhere)
```

### 7.3 Browser-only behaviour — MUST be a client component

* The clock counts down to **the visitor’s next 3:01 a.m. in their own timezone** (per the section comment). That requires `new Date()` / `Date.now()` and the local timezone → **cannot be server-rendered**; it must hydrate client-side or it will mismatch.
* `.cg i span.tick` — JS adds `tick` to the digit `<span>` on each change and must remove it so the `tick .3s var(--ease)` animation can replay.
* `html:not(.js) .end-now, html:not(.js) .clock { display:none }` — **the live-time line and the whole clock are hidden entirely without JS.** Render them hidden on the server (or behind the same `js` gate) so there is no flash of a wrong time.
* `.dock{display:none}` — the mobile dock exists in the DOM but is hidden at the base width. UNCLEAR: its visible state is defined in a media query outside this range.

---

## 8. Grid areas / bento spans — summary

**None of the bento primitives are defined in lines 387–693.** They live at **lines 354–367** of the same `<style>` block (part 1 of this CSS spec) with responsive overrides at lines **730**, **767–769**, **894–898** and **1014–1015**.

Primitives and where they are used by sections 8–14 (classes observed in the markup):

| Class | Role | Defined at | Used by |
| --- | --- | --- | --- |
| `.bento` | the bento grid container | 356 | sections 8 and 12 |
| `.bc` | a bento cell | 354 (with `.bc-t`, `.bc-v`) | all bento cells |
| `.bc-t` | the text half of a cell | 354, 355, 361–367, 768 | all bento cells |
| `.bc-top` | cell whose visual sits **above** its text | 355, 367 | lines 1968 (Channels), 2309 (Platform) |
| `.bc-v` | the visual half of a cell | 354, 359, 360, 649, 767, 894–898, 1014–1015 | every cell |
| `.b5` | 5-unit column span | 358, 730 | lines 1999, 2016, 2171, 2328, 2392 |
| `.b7` | 7-unit column span | 358, 730 | lines 1968, 2186, 2309, 2404 |

Modifiers **defined inside this range** that attach to `.bc-v`:

| Modifier | Rule (line) | Where used |
| --- | --- | --- |
| `.flowv` | `padding:32px 24px` (388) | `class="bc-v flowv"` — Channels, line 1969 |
| `.cloudv` | `padding-inline:0` (627) | `class="bc-v cloudv"` — Integrations, line 2382; also overridden at line 769 |
| `.setup .bc-v` | `min-height:190px` (649) | every `.bc-v` inside the Setup section |

Other grid systems defined in this range (these are **not** bento):

| Container | Columns | Section |
| --- | --- | --- |
| `.flow` | `minmax(0,1fr) 72px minmax(0,1fr) 72px minmax(0,1fr)` | 9 |
| `.cards` | `repeat(12,minmax(0,1fr))`, items span 6 / 7 (`.c7`) / 5 (`.c5`) | 10 |
| `.tk3` | `repeat(3,minmax(0,1fr))` | 9 |
| `.ebars` | `repeat(12,minmax(0,1fr))` | 10 |
| `.beams` | `minmax(0,1.15fr) minmax(40px,.8fr) minmax(0,1fr)` × `repeat(3,42px)` | 10 |
| `.calc` | `minmax(0,1.2fr) minmax(0,1fr)` | 10 |
| `.beats` | `repeat(6,minmax(0,1fr))` | 11 |
| `.strip` | `repeat(4,minmax(0,1fr))` | 11 |
| `.all` | **multi-column**, `columns:4 200px` | 11 |
| `.ubars` | `repeat(90,minmax(0,1fr))` | 12 |
| `.rules` | `repeat(3,minmax(0,1fr))` | 13 |
| `.mu-row` | `52px minmax(0,1fr)` | 13 |
| `.split` | `minmax(0,4fr) minmax(0,7fr)` | 13 |
| `.cg` | `auto auto` | 14 |
| `.foot-grid` | `minmax(0,1.7fr) repeat(3,minmax(0,1fr))` | 14 |
| `.thr` | `30px minmax(0,1fr)` | 8 |
| `.rows>div` | `84px minmax(0,1fr)` | 8 |
| `.chs` | `repeat(3,minmax(0,1fr))` | 8 |
| `.facts` | `repeat(3,minmax(0,1fr))` | 10 |

No named `grid-template-areas` are used anywhere in lines 387–693.

---

## 9. Port checklist (CSS Modules / React 19)

1. **Global, non-modular selectors in this range:** `pre`, `pre .c`, `pre .s`, `#ch-ico`, `#ch-ico .ic`, `html:not(.js) …` (×4 rule sets), `::-webkit-details-marker`. These must go in a global stylesheet or be wrapped in `:global(...)`, and `#ch-ico` should become a ref/`:global(#ch-ico)` rather than a hashed class.
2. **`html.js` gate**: four no-JS rule sets depend on `html:not(.js)` — `.sim-btns`, `.draft`/`.sp-wait`/`.sp-live`, `.end-now`/`.clock`. Keep the inline `<script>` that adds `js` to `<html>` before first paint, or the demos render in the wrong initial state.
3. **Ancestor state classes** to thread through props: `.posted` (status page), `.done` (on `.draft`, `.chat`, `.hrow`), `.hit`/`.ringing`/`.idle`/`.off` (on `.nd`), `.tline`, `.setup`.
4. **Attribute state**: `aria-pressed` on `.ch-b` and `.seg button`; `data-v="1|2|3"` on `.vol`; `[open]` on `details` (`.all-d`, `.faq details`); `[hidden]` inside `.sim-btns`.
5. **Inline custom properties** that CSS reads: `--p` on `.wire`, `--h` on each `.ebars i`. Pass via `style={{ ['--p']: … }}`.
6. **Client-only**: the §14 clock (local time / next 3:01 a.m.), the §9 escalation simulation, the §8 channel switcher (swapping `#ch-ico` and the `.pv` preview), the §10 `.calc` range input and `.seg`/`.beams` demos, the §12 draft/post and chat sequences.
7. **Infinite animations** present: `ringw` (`.ring`, `.nd.ringing .nd-ic`), `blink` (`.nd.ringing .nd-r::before`), `dash` (`.bl path.wait`). Respect the global `prefers-reduced-motion` block (defined outside this range).
8. **Exact counts to preserve**: 9 `.ch-b` buttons, 3 `.vol i`, 12 `.ebars i`, 6 `.beats li`, 90 `.ubars i`, 3 `.cloud p` rows, 6 `.rule`s, 4 `.strip` cells, 3 footer `.foot-col`s.
