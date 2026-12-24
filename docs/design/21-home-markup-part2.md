# 21 — Home markup, part 2: `#how` (One night, minute by minute) and `#why` (Two phones at 3:01)

Source of truth: `temp/index.html` lines **1757–1956**.
This document is a literal transcription of the DOM, every class, every `id`, every `aria-*`
attribute and every user-visible string. Nothing here is paraphrased.

Related CSS lives elsewhere in the same file (rule line numbers are cited where an element's
visibility depends on an ancestor state class, so the implementer can find the rule). The demo's
driving script lives at roughly `temp/index.html` lines 2572–2700 and is covered by the behaviour
spec; this document only states **which** ids/attributes that script reads and writes and **what
each one is for**.

---

## 0. Quick ID inventory (everything the JS touches in this range)

| id | Element | Written / read by JS | Purpose |
|---|---|---|---|
| `how` | `<section class="sec first" id="how">` | read (anchor / scroll-spy target) | Section anchor. **Note:** the header and footer nav links for "How it works" point at `#demo`, **not** `#how` (see §4.1). |
| `demo` | `<div class="stage is-down paused body" id="demo">` | **written** — state classes added/removed; also the scroll-into-view observer target (`document.getElementById("demo")`, line 3207) | The outer "stage" that holds the window chrome + the demo bar. Carries `is-down` (the red ambient glow behind the window), `paused` (freezes the `.step.now` progress bar animation) and `body`. It is also the element the IntersectionObserver watches to start the one-shot playback. |
| `app` | `<div class="app demo s1 s2 s3 s4" id="app">` | **written** — the whole `s1…s6` / `fixing` / `sent` / `go` class set | The single state machine node. Every panel inside the product window is shown/hidden purely by which of these classes is present on `#app`. See §1.9 for the full matrix. |
| `status` | `<div class="status" id="status">` | **written** — moves the `on` class between its three child `.tag`s | Up / Suspect / Down pill group in the monitor header. Exactly one child carries `on`. |
| `tally` | `<span class="lab bad" id="tally">` | **written** — `textContent` and the `bad` / (presumably `ok`) modifier class | The "N of 3 failing" counter on the right of the "Checked from" row. |
| `log-t` | `<span class="mono" id="log-t">` | **written** — `textContent` | Timestamp of the current log line under the monitor. |
| `log-x` | `<span id="log-x">` | **written** — `textContent` | Message body of the current log line. |
| `fix` | `<button class="btn btn-f btn-s pulse" type="button" id="fix">` | **read** — `click` listener bound at line 2685 | The "Roll back #482" call-to-action. Pressing it advances the demo to the fixing → done states. |
| `toggle` | `<button class="btn btn-t btn-s" type="button" id="toggle">` | **read** — click; **written** — label text | Replay / pause control in the demo bar. Hidden entirely without JS: `html:not(.js) #toggle{display:none}` (CSS line 290). |
| `why` | `<section class="sec" id="why">` | read (anchor only) | Section anchor for the two-phones section. No JS state. |

Also JS-written, by attribute rather than id:

| selector | Purpose |
|---|---|
| `[data-bind="age"]` | Live "open for" duration inside the incident header. Initial text `6 min 12 s`. |
| `[data-bind="cost"]` | Live running cost figure. Initial text `$1,240.00`. |
| `.steps .step` (6 buttons) | Clickable chapter markers; JS moves `past` / `now` and `aria-current="step"` between them. |

---

## 1. Section A — `#how`, "ONE NIGHT, MINUTE BY MINUTE"

### 1.0 Authoring comment (lines 1757–1759, verbatim)

```
================= THE DEMO: ONE NIGHT, MINUTE BY MINUTE =================
One product window: six moments across the top, the monitor on the left, the incident on
the right. It plays once when it scrolls into view, up to the moment you were woken.
```

### 1.1 DOM outline

```
section.sec.first#how[data-mark="How it works"]
└── div.wrap
    ├── div.head
    │   ├── h2
    │   └── p.lede
    └── div.stage.is-down.paused.body#demo
        ├── div.win.tile
        │   ├── ol.steps[aria-label="How an incident flows"]
        │   │   └── li × 6  →  button.step[type=button]
        │   │                   ├── i.prog
        │   │                   ├── span.sn   (time)
        │   │                   ├── span.stt  (title)
        │   │                   └── span.sd   (description)
        │   └── div.app.demo.s1.s2.s3.s4#app
        │       ├── div.main
        │       │   ├── div.m-head
        │       │   │   ├── div.m-title → strong.m-name + span.chip + span.chip
        │       │   │   └── div.status#status → span.tag.ok.up / span.tag.warn.susp / span.tag.bad.dn.on
        │       │   ├── div            (unclassed wrapper for the chart block)
        │       │   │   ├── div.row-b  → span.lab + span.lab
        │       │   │   ├── div.plot   → svg + span.deploy
        │       │   │   └── div.axis-row[aria-hidden="true"] → span × 3
        │       │   ├── div.regions
        │       │   │   ├── div.row-b → span.lab + span.lab.bad#tally
        │       │   │   └── div.rg[data-r] × 3
        │       │   └── p.logline → span.mono#log-t + span#log-x
        │       └── aside.side[aria-label="Incident"]
        │           ├── div.p-empty
        │           ├── div.p-susp
        │           └── div.p-inc
        │               ├── div.inc-head
        │               └── div.ans × 3
        └── div.demo-bar
            ├── button.btn.btn-t.btn-s#toggle
            └── p.lab
```

### 1.2 Section shell

```html
<section class="sec first" id="how" data-mark="How it works">
  <div class="wrap">
    <div class="head">
      <h2>One night, minute by minute.</h2>
      <p class="lede">The same incident, from the first failed check to the postmortem. It plays up to the moment you were woken, then waits for you.</p>
    </div>
```

- `class="sec first"` — `first` is the modifier for the first content section after the hero.
- `data-mark="How it works"` — the label consumed by the section-marker / scroll rail. Must be
  preserved exactly, including capitalisation.

### 1.3 The stage

```html
<div class="stage is-down paused body" id="demo">
  <div class="win tile">
```

Initial class list on `#demo` is exactly `stage is-down paused body` in that order.
- `.stage.is-down` drives `::before` / `::after` ambient glow (CSS lines 976–977) and
  `.stage.is-down .win::before` / `::after` (CSS lines 981–982).
- `.stage.paused` freezes the active step's progress bar: `.stage.paused .step.now .prog` (CSS line 215).

### 1.4 The six steps (`ol.steps`)

`<ol class="steps" aria-label="How an incident flows">` — six `<li>`, each containing one
`<button class="step" type="button">`. Every button's children are, in DOM order:
`<i class="prog"></i>`, `<span class="sn">`, `<span class="stt">`, `<span class="sd">`.

| # | button classes | aria | `.sn` | `.stt` | `.sd` |
|---|---|---|---|---|---|
| 1 | `step past` | — | `03:01:07` | `Detect` | `A check fails in one region.` |
| 2 | `step past` | — | `03:01:14` | `Confirm` | `Other regions re-check.` |
| 3 | `step past` | — | `03:01:31` | `Diagnose` | `A likely cause is written up.` |
| 4 | `step now` | `aria-current="step"` | `03:01:36` | `Alert` | `Cause, impact, cost so far.` |
| 5 | `step` | — | `03:07:38` | `Fix` | `One click away.` |
| 6 | `step` | — | `03:07:40` | `Learn` | `A postmortem draft is ready.` |

Verbatim markup of step 4 (the only one with an aria attribute):

```html
<li><button class="step now" type="button" aria-current="step"><i class="prog"></i><span class="sn">03:01:36</span><span class="stt">Alert</span><span class="sd">Cause, impact, cost so far.</span></button></li>
```

Ancestor-state CSS that depends on these classes: `.step.past::before` (211),
`.step.past .prog` (212), `.step.now::before` (213), `.step.now .prog` (214),
`.stage.paused .step.now .prog` (215), `.step:hover .stt, .step.now .stt, .step.past .stt` (219),
`.steps li:last-child .step::after, .steps li:last-child .prog` (209, repeated at 725 inside a
media query) — i.e. the connector line is suppressed on the last item.

### 1.5 Monitor header

```html
<div class="m-head">
  <div class="m-title"><strong class="m-name">checkout-api</strong><span class="chip">API check</span><span class="chip">every 30 s</span></div>
  <div class="status" id="status"><span class="tag ok up"><i></i>Up</span><span class="tag warn susp"><i></i>Suspect</span><span class="tag bad dn on"><i></i>Down</span></div>
</div>
```

Copy: `checkout-api`, `API check`, `every 30 s` (note the space before `s`), `Up`, `Suspect`, `Down`.
Each `.tag` begins with an empty `<i></i>` dot. Exactly one tag carries `on`; initial state is the
**Down** tag. `.status .tag` (228) hides/greys and `.status .tag.on` (229) reveals.

### 1.6 Response-time chart

```html
<div>
  <div class="row-b"><span class="lab">Response time</span><span class="lab">last 40 minutes</span></div>
  <div class="plot">
    <svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
      <path class="gl" d="M0 37.5H600M0 75H600M0 112.5H600"/>
      <path class="ar" d="M0 98L20 94L40 99L60 95L80 91L100 96L120 100L140 94L160 96L180 98L200 92L220 95L240 99L260 96L280 93L300 97L320 94L340 98L360 93L380 96L400 97L420 92L440 95L460 99L480 94L500 96L520 92L540 97L560 93V150H0Z"/>
      <path class="ln" d="M0 98L20 94L40 99L60 95L80 91L100 96L120 100L140 94L160 96L180 98L200 92L220 95L240 99L260 96L280 93L300 97L320 94L340 98L360 93L380 96L400 97L420 92L440 95L460 99L480 94L500 96L520 92L540 97L560 93"/>
      <g class="tail-ok"><path class="ar" d="M560 93L580 96L600 94V150H560Z"/><path class="ln" d="M560 93L580 96L600 94"/></g>
      <g class="tail-bad"><path class="ar" d="M560 93L580 96L586 95V150H560Z"/><path class="ln" d="M560 93L580 96L586 95"/><path class="arb" d="M586 95L590 22H600V150H586Z"/><path class="lnb" d="M586 95L590 22H600"/></g>
      <g class="tail-fix"><path class="arb" d="M560 93L564 22H588V150H560Z"/><path class="lnb" d="M560 93L564 22H588"/><path class="ar" d="M588 22L592 95L600 93V150H588Z"/><path class="ln" d="M588 22L592 95L600 93"/></g>
    </svg>
    <span class="deploy" aria-hidden="true"><b>deploy #482</b></span>
  </div>
  <div class="axis-row" aria-hidden="true"><span>40 min ago</span><span>20 min ago</span><span>now</span></div>
</div>
```

- The `<div>` wrapping the chart block has **no class** — keep it, it is a flex/grid child.
- The whole `<svg>` is `aria-hidden="true"`; so is `.deploy` and `.axis-row`.
- Path classes: `gl` = gridlines, `ar` = area fill (healthy), `ln` = line (healthy),
  `arb` / `lnb` = the "bad" (spiked) area and line.
- The three `<g>` tails are mutually exclusive and selected by `#app` state:
  `.demo.s1 .tail-ok` (284), `.demo.s1:not(.s5) .tail-bad` (285), `.demo.s5 .tail-fix` (286).
  `.tail-bad` and `.tail-fix` are in the default-hidden group (CSS line 269).
- `.deploy` marker is revealed by `.demo.s3 .deploy` (287).
- Copy: `Response time`, `last 40 minutes`, `deploy #482`, `40 min ago`, `20 min ago`, `now`.

### 1.7 Regions block

```html
<div class="regions">
  <div class="row-b"><span class="lab">Checked from</span><span class="lab bad" id="tally">3 of 3 failing</span></div>
  <div class="rg" data-r="sgp"><span class="rc">sgp</span><span>Singapore</span><span class="rv"><span class="v ok">200<i>184 ms</i></span><span class="v bad on">502<i>2,310 ms</i></span></span></div>
  <div class="rg" data-r="fra"><span class="rc">fra</span><span>Frankfurt</span><span class="rv"><span class="v ok">200<i>171 ms</i></span><span class="v wait warn">re-checking</span><span class="v bad on">502<i>1,940 ms</i></span></span></div>
  <div class="rg" data-r="iad"><span class="rc">iad</span><span>Virginia</span><span class="rv"><span class="v ok">200<i>203 ms</i></span><span class="v wait warn">re-checking</span><span class="v bad on">502<i>2,105 ms</i></span></span></div>
</div>
```

| `data-r` | code (`.rc`) | name | `.v.ok` | `.v.wait.warn` | `.v.bad` |
|---|---|---|---|---|---|
| `sgp` | `sgp` | `Singapore` | `200` + `<i>184 ms</i>` | *(none — sgp has no re-checking state)* | `502` + `<i>2,310 ms</i>` |
| `fra` | `fra` | `Frankfurt` | `200` + `<i>171 ms</i>` | `re-checking` | `502` + `<i>1,940 ms</i>` |
| `iad` | `iad` | `Virginia` | `200` + `<i>203 ms</i>` | `re-checking` | `502` + `<i>2,105 ms</i>` |

- The region **name** span is unclassed. The value stack wrapper is `.rv`; each value is `.v`.
- Exactly one `.v` per region carries `on` at a time (`.v.on`, CSS line 245). Initially the `bad`
  one does in all three rows. JS swaps `on` to animate detect → confirm → fix.
- `#tally` initial text `3 of 3 failing`, initial modifier `bad`.
- Comma thousands separators in `2,310 ms`, `1,940 ms`, `2,105 ms` are literal.

### 1.8 Log line

```html
<p class="logline"><span class="mono" id="log-t">03:06:36</span><span id="log-x">No answer for 5 minutes. Escalated to you.</span></p>
```

Initial values: `03:06:36` / `No answer for 5 minutes. Escalated to you.` Both are replaced by JS
as the demo advances.

### 1.9 Incident side panel (`aside.side`)

```html
<aside class="side" aria-label="Incident">
  <div class="p-empty"><strong>No open incidents</strong><span>The last one was 12 days ago.</span></div>
  <div class="p-susp"><i class="spin"></i><strong>One failed check</strong><span>Singapore got a 502. Asking Frankfurt and Virginia before anyone is woken.</span></div>
  <div class="p-inc">
    <div class="inc-head">
      <span class="inc-id">Incident <span class="mono">inc_7</span></span>
      <span class="lab"><span class="open-only">open for <span data-bind="age">6 min 12 s</span></span><span class="done-only">resolved in 6 min 31 s</span></span>
    </div>
    <div class="ans">
      <p class="ans-l">Why it broke</p>
      <p class="ans-w why-wait"><i class="spin"></i>Collecting evidence from three regions…</p>
      <div class="why-done">
        <p class="ans-big">502 errors began 3 minutes after deploy <span class="mono">#482</span> went live.</p>
        <p class="ev"><span class="chip">response body</span><span class="chip">headers</span><span class="chip">3 traceroutes</span></p>
      </div>
    </div>
    <div class="ans">
      <p class="ans-l"><span class="open-only">What it has cost so far</span><span class="done-only">What it cost</span></p>
      <p class="cost-n" data-bind="cost">$1,240.00</p>
      <p class="ans-s"><span class="open-only">Rising by $200 a minute. Checkout and orders are affected.</span><span class="done-only">It stopped the moment the rollback went through.</span></p>
    </div>
    <div class="ans">
      <p class="ans-l">How to fix it</p>
      <p class="ans-w fix-wait">The suggested fix arrives with the alert.</p>
      <p class="ans-w fix-sent">Sent with the alert: roll back #482. Waiting for on-call.</p>
      <div class="fix-go">
        <button class="btn btn-f btn-s pulse" type="button" id="fix">Roll back #482</button>
        <span class="ans-s">Suggested fix. Nothing runs until you press it.</span>
      </div>
      <p class="ans-w fix-run"><i class="spin"></i>Rolling back to #481…</p>
      <div class="fix-done">
        <p class="ans-big"><span class="ok">Rolled back</span> to <span class="mono">#481</span>. All 3 regions pass.</p>
        <p class="pm-row"><span class="chip">Draft</span>The postmortem is written and ready to edit.</p>
      </div>
    </div>
  </div>
</aside>
```

Notes:
- `…` in `Collecting evidence from three regions…` and `Rolling back to #481…` is a real **U+2026
  horizontal ellipsis**, not three dots.
- `<i class="spin"></i>` is an empty decorative spinner element; it appears in `.p-susp`,
  `.why-wait` and `.fix-run`. It has **no** `aria-hidden` here (UNCLEAR: whether that is
  intentional; `.spin` is CSS line 141 and renders a rotating ring).
- `.ans-big` in `.fix-done` has an inline `<span class="ok">Rolled back</span>` — `ok` is reused
  here as a text-colour utility, not a status tag.
- `data-bind="age"` and `data-bind="cost"` are the only two live-updating text nodes.

### 1.10 State matrix — which classes on `#app` reveal which panels

Default-hidden set (CSS line 269):
`.p-susp, .p-inc, .why-done, .fix-sent, .fix-go, .fix-run, .fix-done, .pm-row, .done-only, .tail-bad, .tail-fix`

Reveal rules (all are **ancestor-state** selectors keyed on `#app`'s class list; `.demo` is on
`#app` itself, so these are `self + descendant` selectors, not true ancestors in the DOM-tree
sense, but functionally identical — every one of them breaks if the state class is moved):

| CSS line | Selector | Effect |
|---|---|---|
| 270 | `.demo.s1 .p-empty` | show the "No open incidents" card |
| 271 | `.demo.s1:not(.s2) .p-susp` | show the "One failed check" card only before s2 |
| 272 | `.demo.s2 .p-inc` | show the incident panel |
| 273 | `.demo.s3 .why-wait` | "Collecting evidence…" |
| 274 | `.demo.s3 .why-done` | the resolved cause block |
| 275 | `.demo.s4 .fix-wait` | "The suggested fix arrives with the alert." |
| 276 | `.demo.sent .fix-sent` | "Sent with the alert: roll back #482…" |
| 277 | `.demo.s4:not(.s5):not(.fixing):not(.sent) .fix-go` | the Roll back button + caption |
| 278 | `.demo.fixing .fix-run` | "Rolling back to #481…" |
| 279 | `.demo.s5 .fix-done` | the rolled-back summary |
| 280 | `.demo.s6 .pm-row` | the postmortem Draft row |
| 281 | `.demo.s5 .done-only` | past-tense copy |
| 282 | `.demo.s5 .open-only` | present-tense copy (hidden at s5) |
| 283 | `.demo.s5 .cost-n` | cost figure restyle once resolved |
| 284 | `.demo.s1 .tail-ok` | healthy chart tail |
| 285 | `.demo.s1:not(.s5) .tail-bad` | spiked chart tail |
| 286 | `.demo.s5 .tail-fix` | recovered chart tail |
| 287 | `.demo.s3 .deploy` | deploy #482 marker on the chart |
| 288 | `.demo.go .why-done, .demo.go .fix-sent, .demo.go .fix-go, .demo.go .fix-done, .demo.go .p-susp, .demo.go .p-inc` | `go` enables the transition/animation on those panels (so the initial no-JS paint is not animated) |

Initial markup state is `s1 s2 s3 s4` (step 4, "Alert", with the Roll back button live and the
`now` step on Alert). State vocabulary the implementer must support: `s1 s2 s3 s4 s5 s6`,
`fixing`, `sent`, `go`. **These are additive, not exclusive** — `s4` implies `s1 s2 s3` are also
present.

### 1.11 Demo bar

```html
<div class="demo-bar">
  <button class="btn btn-t btn-s" type="button" id="toggle">Replay from 03:01</button>
  <p class="lab">Demo with sample data. Press Roll back and watch it close.</p>
</div>
```

- `#toggle` initial label: `Replay from 03:01`. JS rewrites this label (e.g. to a pause/play
  variant) — the exact alternate strings are set in the script, not in the markup.
- Progressive enhancement: `html:not(.js) #toggle{display:none}` (CSS line 290). In React this
  means the button must not be rendered (or must be hidden) until the client component mounts.

### 1.12 Trust slot comment (line 1855, verbatim, must be carried over)

```
TRUST SLOT. Put one real customer quote or real logos here when you have them. Do not invent them.
```

It sits **between** `</section>` of `#how` and the next comment block. It is an empty slot — no
markup.

---

## 2. Section B — `#why`, "TWO PHONES AT 3:01"

### 2.0 Authoring comment (lines 1857–1862, verbatim — it documents real constraints)

```
================= TWO PHONES AT 3:01 =================
The same outage on two lock screens. The back phone is what most monitors send. The front
phone is the Upcause alert, with four thin lines from its rows out to the four questions
it answers. .scene draws nothing: it only scopes the light theme's rules (section 17),
which show the phones as whole black-titanium handsets. The side buttons (.hw), the
lock-screen controls (.lk-foot) and the home bar (.home) are only drawn in the light theme.
```

**Load-bearing:** `.scene` is a styling scope only. `.hw`, `.lk-foot` and `.home` are
`display:none` by default (CSS line 340: `.hw,.lk-foot,.home{…}`) and are only painted under
`html[data-theme="light"] .scene …` (CSS lines 797–803, 818–821). Do **not** delete those
elements from the dark-theme render — they must exist in the DOM for the light theme to work.

### 2.1 DOM outline

```
section.sec#why[data-mark="The 3 a.m. alert"]
└── div.wrap
    ├── div.head → h2 + p.lede
    └── div.scene
        └── div.cmp
            ├── div.duo
            │   ├── p.tagl.tl-back  → b + span
            │   ├── figure.pp.pp-back[aria-label]
            │   │   └── div.phone
            │   │       ├── i.hw.hw-l.hw-1 / .hw-2 / .hw-3 , i.hw.hw-r.hw-4   (all aria-hidden)
            │   │       └── div.bezel > div.screen
            │   │           ├── div.island[aria-hidden]
            │   │           ├── div.sb[aria-hidden] → svg × 2
            │   │           ├── div.lk → p.lk-date + p.lk-time
            │   │           ├── div.nts → div.nt → span.nt-ic[aria-hidden] + div(unclassed)
            │   │           ├── div.lk-foot[aria-hidden] → span.lk-btn × 2
            │   │           └── i.home[aria-hidden]
            │   ├── p.tagl.tl-front → b[translate="no"] + span
            │   └── figure.pp.pp-front[aria-label]
            │       └── div.phone (same hw set)
            │           └── div.bezel > div.screen.is-open
            │               ├── div.island[aria-hidden]
            │               ├── div.sb[aria-hidden] → svg × 2
            │               ├── div.lk[aria-hidden]  ← note: aria-hidden ONLY on the front phone
            │               ├── div.nts → div.nt (+ nt-ic.us) and div.pacts
            │               └── i.home[aria-hidden]
            │                   (front phone has NO .lk-foot)
            ├── svg.wires[aria-hidden]
            └── ul.calls[aria-label="What the Upcause alert answers"]
                └── li × 4 → b + span
```

### 2.2 Section shell

```html
<section class="sec" id="why" data-mark="The 3 a.m. alert">
  <div class="wrap">
    <div class="head">
      <h2>Same outage. Two very different alerts at 3 a.m.</h2>
      <p class="lede">One tells you something broke. The other tells you what to do about it.</p>
    </div>
```

`data-mark="The 3 a.m. alert"` — exact string, lowercase `a.m.` with periods.

### 2.3 Back phone — "Most monitors"

Tagline:

```html
<p class="tagl tl-back"><b>Most monitors</b><span>It’s down. Nothing else.</span></p>
```

`It’s` uses **U+2019 right single quotation mark**, not an ASCII apostrophe.

Figure (full `aria-label` is a long descriptive string and must be copied exactly):

```html
<figure class="pp pp-back" aria-label="A lock screen at 3:01 a.m. with a plain alert: checkout-api is down, HTTP 502">
  <div class="phone">
    <i class="hw hw-l hw-1" aria-hidden="true"></i><i class="hw hw-l hw-2" aria-hidden="true"></i><i class="hw hw-l hw-3" aria-hidden="true"></i><i class="hw hw-r hw-4" aria-hidden="true"></i>
    <div class="bezel"><div class="screen">
```

Status bar (identical on both phones, `aria-hidden="true"` on the wrapper):

```html
<div class="island" aria-hidden="true"></div>
<div class="sb" aria-hidden="true">
  <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
  <svg viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.2" fill="none" stroke="#fff" stroke-opacity=".45"/><rect x="2" y="2" width="15" height="8" rx="1.8"/><rect x="24" y="4" width="1.8" height="4" rx=".9" fill-opacity=".45"/></svg>
</div>
```

The first svg is the signal-bars glyph (4 rects); the second is the battery (outline rect with
`stroke="#fff" stroke-opacity=".45"`, fill rect, and a nub rect with `fill-opacity=".45"`). The
hard-coded `#fff` is deliberate — the phone screen is always dark, even in the light theme.

Lock screen clock (**not** `aria-hidden` on the back phone):

```html
<div class="lk">
  <p class="lk-date">Wednesday, 2 December</p>
  <p class="lk-time">3:01</p>
</div>
```

Notification:

```html
<div class="nts">
  <div class="nt">
    <span class="nt-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M9 25h7l4-9 6 17 4-8h9"/></svg></span>
    <div>
      <p class="nt-h">checkout-api is DOWN<span>now</span></p>
      <p class="nt-b"><span>HTTP 502</span></p>
    </div>
  </div>
</div>
```

Verbatim lock-screen copy on the back phone: `checkout-api is DOWN` (DOWN in caps), `now`,
`HTTP 502`. The `<div>` wrapping the two `<p>`s is **unclassed**.

Lock-screen controls and home bar (light theme only, but always in the DOM):

```html
<div class="lk-foot" aria-hidden="true">
  <span class="lk-btn"><svg viewBox="0 0 24 24"><path d="M8.5 3.5h7v3l-2 3.2v9.8a1.5 1.5 0 0 1-3 0V9.7l-2-3.2z"/><path d="M12 12.5v2"/></svg></span>
  <span class="lk-btn"><svg viewBox="0 0 24 24"><path d="M4.5 8.5h3l1.5-2h6l1.5 2h3v10h-15z"/><circle cx="12" cy="13.2" r="3.2"/></svg></span>
</div>
<i class="home" aria-hidden="true"></i>
```

(torch glyph, then camera glyph). Closing tags are written on one line: `</div></div></div>`
closing `.screen`, `.bezel`, `.phone`, then `</figure>`.

### 2.4 Front phone — Upcause

Tagline:

```html
<p class="tagl tl-front"><b translate="no">Upcause</b><span>Same minute, with the answers.</span></p>
```

`translate="no"` on the brand name is required — keep it.

Figure:

```html
<figure class="pp pp-front" aria-label="The same lock screen with the Upcause alert opened: confirmed by 3 of 3 regions, the likely cause, the impact, the cost, and buttons to roll back or acknowledge">
  <div class="phone">
    <i class="hw hw-l hw-1" aria-hidden="true"></i><i class="hw hw-l hw-2" aria-hidden="true"></i><i class="hw hw-l hw-3" aria-hidden="true"></i><i class="hw hw-r hw-4" aria-hidden="true"></i>
    <div class="bezel"><div class="screen is-open">
```

**`.screen.is-open`** is the key difference. It drives `.is-open .lk, .is-open .sb` (CSS 336) and
`.is-open .nt, .is-open .pacts` (337) — the "notification expanded, clock dimmed" presentation —
plus `html[data-theme="light"] .scene .is-open::before` (823), `… .is-open .sb` (825),
`… .is-open .pacts` (827).

Status bar: byte-identical to the back phone (§2.3), same two svgs.

Clock — **this one carries `aria-hidden="true"`** (the back phone's does not):

```html
<div class="lk" aria-hidden="true">
  <p class="lk-date">Wednesday, 2 December</p>
  <p class="lk-time">3:01</p>
</div>
```

Notification + actions:

```html
<div class="nts">
  <div class="nt">
    <span class="nt-ic us" aria-hidden="true"><svg viewBox="0 0 48 48"><path class="u" d="M15 24v8a9 9 0 0 0 18 0v-8"/><path class="hat" d="M17 14.5 24 8.5l7 6"/></svg></span>
    <div>
      <p class="nt-h">checkout-api is down<span>now</span></p>
      <p class="nt-b">
        <span>Confirmed by 3 of 3 regions</span>
        <span>Why: 502s began after deploy #482</span>
        <span>Impact: checkout and orders</span>
        <span>Cost: $97 so far, $200 a minute</span>
      </p>
    </div>
  </div>
  <div class="pacts">
    <span>Roll back #482<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M6.5 4.5 3 8l3.5 3.5"/><path d="M3 8h8a3.5 3.5 0 0 1 0 7H8.5"/></svg></span>
    <span>Acknowledge<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 9.5 7.5 13 14 5.5"/></svg></span>
  </div>
</div>
<i class="home" aria-hidden="true"></i>
```

Front-phone lock-screen copy, verbatim and in order:
1. `checkout-api is down` (lowercase "down" — contrast with the back phone's `DOWN`)
2. `now`
3. `Confirmed by 3 of 3 regions`
4. `Why: 502s began after deploy #482`
5. `Impact: checkout and orders`
6. `Cost: $97 so far, $200 a minute`
7. `Roll back #482`
8. `Acknowledge`

The app icon is `.nt-ic.us` (the Upcause mark: `path.u` = the U bowl, `path.hat` = the chevron
above it). `.nt-ic.us` / `.nt-ic.us svg` / `.nt-ic .u` / `.nt-ic .hat` are CSS lines 323–326.

The front phone has **no `.lk-foot`** — only the back phone shows the torch/camera buttons.
The SVGs inside `.pacts span` each carry `aria-hidden="true"` individually (the `.pacts` wrapper
does not).

**Inconsistency worth noting:** the two `.pacts` labels are plain `<span>`s, not buttons. They are
decorative mockup text, not interactive. Do not turn them into `<button>`s.

### 2.5 Wires and callouts

```html
<!-- Four thin lines from rows of the alert out to the four questions. Only shown on wide screens. -->
<svg class="wires" viewBox="0 0 110 480" aria-hidden="true">
  <path d="M0 276H30L70 236H110M0 295H110M0 308V340M0 324H30L54 348H110M0 386H30L48 404H110"/>
  <circle cx="0" cy="276" r="2.5"/><circle cx="0" cy="295" r="2.5"/><circle cx="0" cy="386" r="2.5"/>
</svg>
<ul class="calls" aria-label="What the Upcause alert answers">
  <li><b>Is it really down?</b><span>Three regions agree.</span></li>
  <li><b>Why?</b><span>The deploy that set it off.</span></li>
  <li><b>How bad?</b><span>What it hits and what it costs.</span></li>
  <li><b>What now?</b><span>The fix, one tap away.</span></li>
</ul>
```

- Single `<path>` with **five** subpaths, then **three** `<circle>`s (only three of the five
  anchors get a dot). Every number is literal; the viewBox is `0 0 110 480` and
  `preserveAspectRatio` is **not** set.
- `.calls li:nth-child(1..4)` are individually positioned (CSS lines 348–351) so the four `<li>`s
  line up with the wire endpoints. **DOM order is load-bearing.**
- `.wires` and `.calls` are repositioned/hidden at breakpoints: CSS lines 714–716 and 751.

---

## 3. Responsive / theme / state dependencies to carry over

Breakpoint-scoped overrides touching these two sections (rule line numbers only — get the bodies
from the CSS spec):

| CSS line | Selectors |
|---|---|
| 713–716 | `.cmp`, `.wires`, `.calls`, `.calls li` |
| 723–725 | `.steps`, `.step::after, .prog`, `.steps li:last-child .step::after, .steps li:last-child .prog` |
| 743–745 | `.cmp`, `.duo`, `.tagl` |
| 748–753 | `.pp-back`, `.pp-front`, `.calls`, `.pp-back .phone`, `.pp-front .phone` |
| 832–833 | `html[data-theme="light"] .scene .pp`, `… .pp-front .phone::before` (inside a media query) |

Ancestor/root-state selectors:

- `html:not(.js) #toggle { display: none }` — the `js` class on `<html>`.
- `html[data-theme="light"] .scene …` — ~30 rules (CSS 789–833). The entire "black titanium
  handset" treatment, the side buttons, the lock-screen footer and the home bar exist **only**
  in the light theme.
- `.stage.is-down`, `.stage.paused` on `#demo`.
- `.demo.s1…s6 / .fixing / .sent / .go` on `#app` (full table in §1.10).
- `.status .tag.on`, `.v.on` — single-winner `on` class within a group.
- `.step.past` / `.step.now` + `aria-current="step"`.
- `.screen.is-open` on the front phone only.

---

## 4. Implementation gotchas

### 4.1 Anchor mismatch
The section is `id="how"` but every nav link labelled "How it works" (header line 1303, mobile
menu line 1312, footer line 2516) points to `href="#demo"` — i.e. to the inner `.stage` div, not
the section. Preserve both ids exactly; do not "fix" the nav to point at `#how` unless the scroll
offset is retested.

### 4.2 Browser-only / client-component boundary
Everything in `#how` that moves is browser-only and must live in a `"use client"` component:
- **IntersectionObserver** on `#demo` (line 3207) — the one-shot "plays once when it scrolls into
  view" behaviour.
- **Timers** driving `#log-t`, `#log-x`, `#tally`, `[data-bind="age"]`, `[data-bind="cost"]`, the
  `.step` progression and the `s1…s6` class ladder.
- **Click handlers** on `#fix` (line 2685) and `#toggle`.
- `html.js` gating of `#toggle` — the server render must match the no-JS state, so `#app` must be
  server-rendered with exactly `s1 s2 s3 s4` and `#demo` with `is-down paused body`, then the
  client takes over. Rendering a different initial state will cause a hydration mismatch.
- `#why` is **entirely static** — no JS, no client component needed. Only the CSS theme variable
  `html[data-theme="light"]` affects it, and that is set by the theme script in `<head>`.

### 4.3 Typography that must survive copy/paste
- `It’s down. Nothing else.` — U+2019.
- `Collecting evidence from three regions…` and `Rolling back to #481…` — U+2026.
- `every 30 s` — space before the unit.
- `2,310 ms`, `1,940 ms`, `2,105 ms`, `$1,240.00` — comma separators and two decimal places.
- `3 a.m.` in both the `data-mark` and the `<h2>`.
- `DOWN` (caps) on the back phone vs `down` (lowercase) on the front phone — the contrast is the
  point of the section.

### 4.4 Empty elements that must not be dropped by JSX formatters
`<i class="prog"></i>`, `<i></i>` inside each `.tag`, `<i class="spin"></i>`, `<i class="home">`,
the four `<i class="hw …">`, and `<div class="island">`. All are CSS-drawn; removing any of them
silently breaks the visual.

### 4.5 Unclassed wrappers
Three wrappers carry no class but are structurally required:
1. The `<div>` around the chart block in `.main` (line 1783).
2. The `<div>` around `.nt-h` + `.nt-b` in each notification (lines 1890, 1921).
Keep them; sibling/flex rules depend on the depth.

### 4.6 UNCLEAR
- **UNCLEAR:** `#tally`'s "healthy" class name. Markup only ever shows `lab bad`; the JS presumably
  swaps `bad` for an `ok`-style modifier. Confirm against the script before writing the component.
- **UNCLEAR:** the alternate label(s) JS writes into `#toggle` (markup only gives
  `Replay from 03:01`).
- **UNCLEAR:** `<i class="spin">` inside `.p-susp`, `.why-wait` and `.fix-run` has no
  `aria-hidden="true"`, unlike every other decorative glyph in these two sections. Likely an
  oversight; adding `aria-hidden` is safe but is a deviation from the source.
- **UNCLEAR:** `.rg[data-r]` — the `data-r` values (`sgp`, `fra`, `iad`) duplicate the visible
  `.rc` text. Whether JS keys off `data-r` or off DOM order is not visible from the markup.
