# 22 — Home markup, part 3

Source of truth: `temp/index.html`, lines **1957–2300**.
Sections covered, in DOM order:

1. `#channels` — "Alert channels"
2. `#escalation` — "Escalation"
3. `#features` — "Features" (six question cards, incl. vote tile + cost calculator)
4. `#coverage` — "Checks" (check screens + world map + "All 55 features" disclosure)

Everything below is **literal**. Copy is quoted verbatim including curly quotes (`“ ” ’`),
non-breaking-looking spacing, `$` amounts and unit spacing (`231 ms`, `3.2 s`, `62 days left`).
Reproduce exactly — do not "fix" typography.

---

## 0. Conventions used in this file

- **JS-DRIVEN** marks an `id` or attribute the hand-written script reads/writes. Those live in client
  components (`"use client"`). Everything else is static server-renderable markup.
- Every section follows the same shell established in parts 1–2:
  `<section class="sec" id="…" data-mark="…"> › <div class="wrap"> › <div class="head"> › body`.
  `data-mark` is consumed by the scroll-spy / section-marker logic elsewhere in the page
  (UNCLEAR: exact consumer is outside lines 1957–2300 — confirm against the script spec).
- Inline SVG icons are all `<svg class="ic" aria-hidden="true"><use href="#i-NAME"/></svg>`,
  referencing a sprite defined outside this range. Some carry `data-logo="…"` which the CSS uses to
  brand-colour the glyph (`gmail`, `slack`, `discord`, `whatsapp`, `telegram`). One uses
  `class="ic solid"` (the play icon). One has inline `style="width:14px;height:14px"`.
- `<svg>` elements in JSX: `use href` stays `href` (React 19 supports it), `class` → `className`,
  `viewBox` stays `viewBox`, `preserveAspectRatio` stays.
- Custom properties set inline (`--p`, `--h`, `--w`) must be passed through React style objects, e.g.
  `style={{ ['--h' as any]: '64%' }}`.

---

# 1. `#channels` — "One alert. Every place it can reach you."

### Source comment (keep as a developer note, not rendered)

```
================= WHERE THE ALERT LANDS =================
Left: the incident, a dashed line, and the alert the way the chosen channel carries it.
Right: the nine channels as buttons, and the timeline of who was told.
The script redraws the left card from the CH list when a channel is picked.
```

### 1.1 Outline

```
section.sec#channels[data-mark="Alert channels"]
└ div.wrap
  ├ div.head
  │ ├ h2
  │ └ p.lede
  └ div.bento.body#ch                       ← JS-DRIVEN container id
    ├ article.bc.bc-top.b7.r2.box           (preview card, rebuilt by script)
    │ ├ div.bc-v.flowv
    │ │ ├ div.src.tile
    │ │ ├ div.via      → p.via-pill (#ch-ico, #ch-via, #ch-st)
    │ │ ├ div.pv#ch-pv  → div.pvc.tile (entire inner preview is replaced)
    │ │ └ div.pv-f     → p.pv-h#ch-h + ul.pts#ch-pts
    │ └ div.bc-t  (h3 + p)
    ├ article.bc.b5.box                     (nine channel buttons)
    │ ├ div.bc-v › div.chs[role=group][aria-label="Choose a channel"] › 9 × button.ch-b
    │ └ div.bc-t  (h3 + p)
    └ article.bc.b5.box                     (timeline)
      ├ div.bc-v › ol.tline.tile › 3 × li
      └ div.bc-t  (h3 + p incl. anchor)
```

Grid: `.bento` with `.b7` (7 cols) + `.b5` + `.b5` (5 cols each). The first card also carries
`.bc-top` and `.r2` (spans 2 rows). See the CSS spec for `.bento` column maths.

### 1.2 Head

```html
<div class="head">
  <h2>One alert. Every place it can reach you.</h2>
  <p class="lede">Upcause writes it once and sends it to your inbox, Slack, Discord, WhatsApp, your lock screen and your phone number.</p>
</div>
```

### 1.3 Card A — preview (`article.bc.bc-top.b7.r2.box`)

**Incident source tile**

```html
<div class="src tile">
  <p class="ui-top">
    <span class="inc-id">Incident <span class="mono">inc_7</span></span>
    <span class="tag bad"><i></i>Down</span>
  </p>
  <p class="src-t">checkout-api is down</p>
  <p class="ev">
    <span class="chip">3 of 3 regions</span>
    <span class="chip">502s after deploy #482</span>
    <span class="chip">$200 a minute</span>
  </p>
</div>
```

Strings: `Incident`, `inc_7`, `Down`, `checkout-api is down`, `3 of 3 regions`,
`502s after deploy #482`, `$200 a minute`.

**Via pill** — all three spans are rewritten per channel.

```html
<div class="via">
  <p class="via-pill">
    <span id="ch-ico"><svg class="ic" aria-hidden="true" data-logo="gmail"><use href="#i-mail"/></svg></span>
    <span id="ch-via">Send an email</span>
    <span class="tag ok" id="ch-st"><i></i>Delivered 03:01:36</span>
  </p>
</div>
```

| id | JS-DRIVEN | initial content |
|---|---|---|
| `ch-ico` | yes — innerHTML swapped to the channel's icon svg | gmail `#i-mail` |
| `ch-via` | yes — text swapped | `Send an email` |
| `ch-st` | yes — text + tag class swapped | `Delivered 03:01:36` (class `tag ok`, leading `<i></i>`) |

**Preview body** — `div.pv#ch-pv` is **JS-DRIVEN**: its whole subtree is replaced per channel from
the `CH` list in the script. The Email default:

```html
<div class="pv" id="ch-pv">
  <div class="pvc tile">
    <p class="pv-bar">
      <span class="pv-ico"><svg class="ic" aria-hidden="true" data-logo="gmail"><use href="#i-mail"/></svg></span>
      <b>Inbox</b>
      <span class="lab">3:01 AM</span>
    </p>
    <div class="pv-b">
      <p class="thr-h">
        <span class="ava">
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path class="u" d="M15 24v8a9 9 0 0 0 18 0v-8"/>
            <path class="hat" d="M17 14.5 24 8.5l7 6"/>
          </svg>
        </span>
        <b>Upcause</b><span class="lab">to on-call</span>
      </p>
      <p class="msg-t">checkout-api is down: 502s after deploy #482</p>
      <dl class="rows">
        <div><dt>Confirmed</dt><dd>3 of 3 regions</dd></div>
        <div><dt>Why</dt><dd>502s began 3 minutes after deploy #482</dd></div>
        <div><dt>Cost</dt><dd>$97 so far, rising by $200 a minute</dd></div>
      </dl>
      <p class="acts">
        <span class="btn btn-s fake btn-f">Roll back #482</span>
        <span class="btn btn-s fake btn-t">Open the incident</span>
      </p>
    </div>
  </div>
</div>
```

Note the avatar is a bare inline `<svg viewBox="0 0 48 48">` (no `class="ic"`) with two paths
classed `u` and `hat` — the Upcause mark. The two "buttons" are **`<span>` not `<button>`**
(class `fake`), so they are not focusable — keep them as spans.

**Footer**

```html
<div class="pv-f">
  <p class="pv-h" id="ch-h">In the inbox you already check.</p>
  <ul class="pts" id="ch-pts">
    <li class="chip">Gmail, Outlook or any address</li>
    <li class="chip">The whole write-up in one email</li>
    <li class="chip">Roll back straight from the email</li>
  </ul>
</div>
```

`ch-h` (**JS-DRIVEN**, text) and `ch-pts` (**JS-DRIVEN**, list rebuilt — each item `li.chip`).

**Card title block**

```html
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-send"/></svg>Written once, shaped for each channel</h3>
  <p>The cause, the cost and the fix travel together. Each channel gets them in the form it handles best.</p>
</div>
```

### 1.4 Card B — the nine channel buttons

```html
<article class="bc b5 box">
  <div class="bc-v">
    <div class="chs" role="group" aria-label="Choose a channel">
      … 9 buttons …
    </div>
  </div>
  <div class="bc-t">
    <h3><svg class="ic" aria-hidden="true"><use href="#i-bell"/></svg>Nine channels</h3>
    <p>Pick one to see how the same alert arrives there.</p>
  </div>
</article>
```

Every button: `<button class="ch-b" type="button" aria-pressed="…"><span class="ch-i">{icon}</span>{Label}</button>`.
**`aria-pressed` is the selected-state hook (JS-DRIVEN)** — exactly one is `"true"` at a time;
the CSS styles `.ch-b[aria-pressed="true"]`. DOM order and initial state:

| # | Label | icon `use href` | `data-logo` | initial `aria-pressed` |
|---|---|---|---|---|
| 1 | `Email` | `#i-mail` | `gmail` | **`true`** |
| 2 | `Slack` | `#i-hash` | `slack` | `false` |
| 3 | `Discord` | `#i-headset` | `discord` | `false` |
| 4 | `Mobile push` | `#i-bell` | — | `false` |
| 5 | `WhatsApp` | `#i-bubble` | `whatsapp` | `false` |
| 6 | `Telegram` | `#i-send` | `telegram` | `false` |
| 7 | `SMS` | `#i-bubble` | — | `false` |
| 8 | `Phone call` | `#i-phone` | — | `false` |
| 9 | `Webhook` | `#i-hook` | — | `false` |

UNCLEAR: the buttons carry no `data-*` key; the script matches them **by index** against its `CH`
array. Preserve DOM order exactly or the channel mapping breaks.

### 1.5 Card C — timeline

```html
<article class="bc b5 box">
  <div class="bc-v">
    <ol class="tline tile">
      <li>
        <time>03:01:36</time>
        <div>
          <b>On-call engineer</b>
          <p class="nd-ch">
            <span class="chip">{slack #i-hash}Slack</span>
            <span class="chip">{discord #i-headset}Discord</span>
            <span class="chip">{gmail #i-mail}Email</span>
            <span class="chip">{#i-bell}Push</span>
            <span class="chip">{whatsapp #i-bubble}WhatsApp</span>
          </p>
          <span class="lab">Told. No answer.</span>
        </div>
      </li>
      <li class="late">
        <time>03:06:36</time>
        <div>
          <b>Next on call</b>
          <p class="nd-ch">
            <span class="chip">{#i-phone}Phone call</span>
            <span class="chip">{#i-bubble}SMS</span>
          </p>
          <span class="lab">Rang after five quiet minutes.</span>
        </div>
      </li>
      <li>
        <time>03:07:19</time>
        <div><b>Acknowledged</b><span class="lab">Nothing after this is sent.</span></div>
      </li>
    </ol>
  </div>
  <div class="bc-t">
    <h3><svg class="ic" aria-hidden="true"><use href="#i-list"/></svg>Who was told, and when</h3>
    <p>Every send goes on the incident timeline. <a href="#escalation">See the escalation policy</a></p>
  </div>
</article>
```

- `<time>` has **no `datetime` attribute** in the source. Keep as-is (or note the omission).
- The third `<li>` has **no `p.nd-ch`** — its `<div>` holds only `<b>` + `<span class="lab">`.
- `li.late` is the modifier for the escalated step.
- The `bc-t` paragraph ends with an in-page anchor to `#escalation`; the period before it is part of
  the preceding sentence and there is **no trailing period** after the link text.

---

# 2. `#escalation` — "If nobody answers, it gets louder."

### Source comment

```
================= ESCALATION POLICY =================
It opens on what happened in the demo. The script runs it again from 03:01:36.
```

### 2.1 Outline

```
section.sec#escalation[data-mark="Escalation"]
└ div.wrap
  ├ div.head (h2 + p.lede)
  ├ div.box.body#sim                        ← JS-DRIVEN root of the simulator
  │ ├ p.sim-top
  │ ├ ol.flow      (li.nd ×3 interleaved with li.wire ×2)
  │ └ div.sim-bar  (#sim-clock, #sim-cost, #sim-v, #sim-run/#sim-run-l, #sim-ack)
  └ ul.ticks.tk3 (3 li)
```

### 2.2 Head

```html
<h2>If nobody answers, it gets louder.</h2>
<p class="lede">An escalation policy decides who is told, how, and how long to wait before trying someone else. It stops the moment a person acknowledges.</p>
```

### 2.3 `#sim` top bar

```html
<p class="sim-top">
  <span>Escalation policy for checkout-api</span>
  <span class="tag ok"><i></i>Active</span>
</p>
```

### 2.4 `ol.flow` — three nodes, two wires

Each node: `<li class="nd tile {state}">` where state ∈ `done` | `hit` | `off`.
**These state classes are JS-DRIVEN** (the replay toggles them). Initial values below are the
"what happened that night" snapshot.

Node template:

```html
<li class="nd tile done">
  <div class="nd-top">
    <span class="nd-ic" aria-hidden="true"><svg class="ic"><use href="#i-user"/></svg></span>
    <p class="nd-k"><b>Step 1</b><span class="mono">03:01:36</span></p>
    <span class="vol" data-v="1" role="img" aria-label="Quiet">
      <svg class="ic" aria-hidden="true"><use href="#i-vol"/></svg><i></i><i></i><i></i>
    </span>
  </div>
  <h3>On-call engineer</h3>
  <p class="nd-ch">…chips…</p>
  <p class="nd-r">Told. No answer.</p>
</li>
```

Note: the `nd-ic` inner `<svg class="ic">` has **no `aria-hidden`** of its own (the wrapper span
carries it). The `vol` meter has exactly **three empty `<i>` elements** after the svg; `data-v`
drives how many light up in CSS.

| Node | classes | `nd-ic` icon | `nd-k` `<b>` | `nd-k` `.mono` | `vol data-v` | `vol aria-label` | `h3` | chips (`p.nd-ch`) | `p.nd-r` |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `nd tile done` | `#i-user` | `Step 1` | `03:01:36` | `1` | `Quiet` | `On-call engineer` | Slack (slack/`#i-hash`), Discord (discord/`#i-headset`), Email (gmail/`#i-mail`), Push (`#i-bell`), WhatsApp (whatsapp/`#i-bubble`) | `Told. No answer.` |
| 2 | `nd tile hit` | `#i-users` | `Step 2` | `03:06:36` | `2` | `Louder` | `Next on call` | Phone call (`#i-phone`), SMS (`#i-bubble`) | `Acknowledged at 03:07:19.` |
| 3 | `nd tile off` | `#i-team` | `Step 3` | `03:11:36` | `3` | `Loudest` | `The whole team` | Phone call (`#i-phone`), Slack (slack/`#i-hash`) | `Never ran.` |

Wires (between node 1→2 and 2→3):

```html
<li class="wire" aria-hidden="true" style="--p:1"><span>5 min</span><i></i></li>
…
<li class="wire" aria-hidden="true" style="--p:.143"><span>5 min</span><i></i></li>
```

- Both labels read `5 min`.
- `--p` is the **fill progress 0→1** and is **JS-DRIVEN** during replay. Initial: wire 1 = `1`
  (fully elapsed), wire 2 = `.143` (≈ 43 s of 5 min — the time to the 03:07:19 acknowledgement).
  In React: `style={{ ['--p' as any]: 1 }}` / `'.143'` (keep the leading-dot form or use `0.143`).
- Wires are `aria-hidden="true"` yet are `<li>` inside the `<ol>` — they still occupy list positions.

### 2.5 `div.sim-bar`

```html
<div class="sim-bar">
  <p class="sim-n"><span class="lab">Clock</span><b id="sim-clock">03:07:19</b></p>
  <p class="sim-n"><span class="lab">Cost so far</span><b class="bad" id="sim-cost">$1,240</b></p>
  <p class="sim-v" id="sim-v">That night: five quiet minutes, so the next person on call was rung. Acknowledged at 03:07:19, rolled back at 03:07:38.</p>
  <p class="sim-btns">
    <button class="btn btn-f btn-s" type="button" id="sim-run">
      <svg class="ic solid" aria-hidden="true"><use href="#i-play"/></svg>
      <span id="sim-run-l">Run it yourself</span>
    </button>
    <button class="btn btn-f btn-s" type="button" id="sim-ack" hidden>
      <svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>Acknowledge
    </button>
  </p>
</div>
```

| id | JS-DRIVEN role | initial |
|---|---|---|
| `sim` | root the script queries from | — |
| `sim-clock` | ticking clock text | `03:07:19` |
| `sim-cost` | accumulating cost text (`<b class="bad">`) | `$1,240` |
| `sim-v` | verdict/narration paragraph, rewritten during replay | see above |
| `sim-run` | start/reset button | label below |
| `sim-run-l` | the **label span only** is retexted (icon stays) | `Run it yourself` |
| `sim-ack` | Acknowledge button, starts with the boolean `hidden` attribute; JS unhides it mid-run | `Acknowledge` |

Browser-only: this is a timer-driven simulation (`setInterval`/`requestAnimationFrame`,
`Date.now`) → **client component**. `hidden` in JSX is `hidden={true}`/`hidden` (boolean), not a class.

### 2.6 Ticks

```html
<ul class="ticks tk3">
  <li>Any number of steps, each with its own people, channels and wait</li>
  <li>On-call schedules decide who “on-call” is this week</li>
  <li>One tap on Acknowledge stops everything after it</li>
</ul>
```

Curly quotes around `“on-call”` are required.

---

# 3. `#features` — six question cards

### Source comment

```
================= SIX QUESTIONS =================
```

### 3.1 Outline

```
section.sec#features[data-mark="Features"]
└ div.wrap
  ├ div.head › h2
  └ div.cards.body
    ├ article.fc.box.c7   (vote tile, #vote)        — JS-DRIVEN
    ├ article.fc.box.c5   (AI root cause)           — static
    ├ article.fc.box.c5   (deploy correlation)      — static
    ├ article.fc.box.c7   (calculator, #calc)       — JS-DRIVEN
    ├ article.fc.box.c7   (self-healing)            — CSS-only interaction? see note
    └ article.fc.box.c5   (postmortem)              — static
```

Card shape is uniform: `article.fc.box.cN` containing `div.ui.tile` (the "screen") then
`div.fc-b` (`span.lab` kicker + `h3` + `p`). `c7`/`c5` are the column spans.

### 3.2 Head

```html
<div class="head"><h2>The questions a “DOWN” alert leaves you with. Answered inside ours.</h2></div>
```

`“DOWN”` uses curly quotes.

### 3.3 Card 1 — vote tile (`#vote`, c7) — JS-DRIVEN

```html
<article class="fc box c7">
  <div class="ui tile" id="vote">
    <div class="seg" role="group" aria-label="Choose a case">
      <button type="button" aria-pressed="false">Healthy</button><button type="button" aria-pressed="false">Site goes down</button><button type="button" aria-pressed="true">A probe loses its network</button>
    </div>
    <div class="beams">
      <div class="bn"><b>sgp</b><span class="res bad">timeout</span></div>
      <div class="bn"><b>fra</b><span class="res ok">200, 171 ms</span></div>
      <div class="bn"><b>iad</b><span class="res ok">200, 203 ms</span></div>
      <svg class="bl" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path class="bad" d="M0 14.4C50 14.4 50 50 100 50"/>
        <path class="ok"  d="M0 50H100"/>
        <path class="ok"  d="M0 85.6C50 85.6 50 50 100 50"/>
      </svg>
      <div class="bt"><span class="lab">Target</span><b>shop.example.com</b></div>
    </div>
    <p class="verdict" aria-live="polite">1 of 3 failed, so nobody is paged. Singapore sits out until its own test checks pass.</p>
  </div>
  <div class="fc-b">
    <span class="lab">Low-noise alerts</span>
    <h3>Is it really down?</h3>
    <p>An alert fires only when multiple regions agree. Try the three cases.</p>
  </div>
</article>
```

JS-DRIVEN details:
- `#vote` is the root the script queries.
- The three `.seg > button` elements are **adjacent with no whitespace between them** in the source
  (`</button><button`) — the CSS segmented control depends on there being no text nodes between
  them. Preserve that in JSX (JSX strips the newline anyway, but do not insert `{' '}`).
- Selected state is `aria-pressed`; initial selection is the **third** button,
  `A probe loses its network` (`aria-pressed="true"`); the other two are `"false"`.
- Per case the script rewrites: each `.bn` result span's **text** and its class (`res ok` /
  `res bad`), each beam `<path>`'s class (`ok`/`bad`), and the `.verdict` text.
  UNCLEAR: the exact copy for the `Healthy` and `Site goes down` cases is in the script
  (outside lines 1957–2300) — pull it from the script spec.
- `p.verdict` has `aria-live="polite"` so the verdict change is announced.
- Region short names are lowercase: `sgp`, `fra`, `iad`.

Beam geometry (keep exact): the SVG is a 100×100 viewBox with `preserveAspectRatio="none"`, so it
stretches. Path 1 enters at y=14.4, path 2 is the straight `M0 50H100`, path 3 enters at y=85.6; all
converge at (100, 50).

### 3.4 Card 2 — AI root cause (c5, static)

```html
<article class="fc box c5">
  <div class="ui tile">
    <div class="ui-top"><span class="tag warn"><i></i>Likely cause</span><span class="mono">inc_7</span></div>
    <p class="say">502 errors began 3 minutes after deploy <span class="mono">#482</span> went live.</p>
    <div class="facts">
      <div><span class="lab">Failure type</span><span>HTTP 502</span></div>
      <div><span class="lab">Seen from</span><span>sgp, fra, iad</span></div>
      <div><span class="lab">Evidence</span><span>Body, headers, 3 traceroutes</span></div>
    </div>
  </div>
  <div class="fc-b">
    <span class="lab">AI root cause analysis</span>
    <h3>Why?</h3>
    <p>Every failure comes with a plain-language diagnosis and the evidence behind it.</p>
  </div>
</article>
```

Note: here `.ui-top` is a `<div>`; elsewhere (`#channels` src tile, `#coverage` panes) it is a `<p>`.
Keep both as written.

### 3.5 Card 3 — deploy correlation (c5, static)

```html
<article class="fc box c5">
  <div class="ui tile">
    <div class="ui-top"><span class="lab">Error rate, per minute</span><span class="mono">02:52 to 03:03</span></div>
    <div class="dc-plot" aria-hidden="true">
      <div class="ebars">
        <i style="--h:6%"></i><i style="--h:5%"></i><i style="--h:7%"></i><i style="--h:5%"></i>
        <i style="--h:6%"></i><i style="--h:5%"></i><i style="--h:6%"></i><i style="--h:7%"></i>
        <i style="--h:9%"></i>
        <i class="hot" style="--h:64%"></i><i class="hot" style="--h:90%"></i><i class="hot" style="--h:96%"></i>
      </div>
      <span class="dmark"><b>deploy #482</b></span><span class="dgap"><b>3 min later</b></span>
    </div>
  </div>
  <div class="fc-b">
    <span class="lab">Deploy correlation</span>
    <h3>What changed?</h3>
    <p>Incidents are linked to the commit or release that most likely caused them.</p>
  </div>
</article>
```

**12 bars in exact order:** `6% 5% 7% 5% 6% 5% 6% 7% 9% 64% 90% 96%` — the last three carry
`class="hot"`. `--h` values include the `%` unit. `.dc-plot` is `aria-hidden="true"` in whole.
`.dmark` / `.dgap` are absolutely positioned overlays (positions come from CSS, not inline).

### 3.6 Card 4 — downtime cost calculator (`#calc`, c7) — JS-DRIVEN

```html
<article class="fc box c7">
  <div class="ui tile calc" id="calc">
    <div>
      <label for="c-val">One hour of this service is worth <output id="o-val" for="c-val">$12,000</output></label>
      <input type="range" id="c-val" min="1000" max="100000" step="1000" value="12000">
      <label for="c-min">It has been down for <output id="o-min" for="c-min">7 minutes</output></label>
      <input type="range" id="c-min" min="1" max="120" step="1" value="7">
    </div>
    <div class="calc-out">
      <span class="lab">This incident has cost</span>
      <span class="calc-n" id="o-cost">$1,400</span>
      <span class="lab" id="o-rate">$200 a minute</span>
    </div>
  </div>
  <div class="fc-b">
    <span class="lab">Downtime cost</span>
    <h3>How bad?</h3>
    <p>Each incident shows the revenue lost while it lasted, from an hourly value you set per service. Drag the sliders.</p>
  </div>
</article>
```

**Inputs — exact attributes (do not change):**

| id | type | min | max | step | value (initial) |
|---|---|---|---|---|---|
| `c-val` | `range` | `1000` | `100000` | `1000` | `12000` |
| `c-min` | `range` | `1` | `120` | `1` | `7` |

**Outputs (all JS-DRIVEN text nodes):**

| id | element | `for` | initial text |
|---|---|---|---|
| `o-val` | `<output>` inside `<label for="c-val">` | `c-val` | `$12,000` |
| `o-min` | `<output>` inside `<label for="c-min">` | `c-min` | `7 minutes` |
| `o-cost` | `<span class="calc-n">` | — | `$1,400` |
| `o-rate` | `<span class="lab">` | — | `$200 a minute` |

Label copy verbatim: `One hour of this service is worth ` + output, and
`It has been down for ` + output. The `<output>` sits **inside** the `<label>`, after a trailing
space in the label text — preserve that space.

Maths implied by the defaults (confirm against the script spec; UNCLEAR whether rounding is
`Math.round` or floor):
- rate per minute = hourlyValue / 60 → `12000 / 60 = 200` → rendered `$200 a minute`
- cost = rate × minutes → `200 × 7 = 1400` → rendered `$1,400`
- `o-min` pluralisation: `7 minutes`. UNCLEAR: whether the script emits `1 minute` (singular) at
  `min=1` — check the script.
- All currency values use thousands separators (`$12,000`, `$1,400`) → `toLocaleString('en-US')`
  or equivalent. Must render identically on server and client; because the initial markup is static
  and JS only runs on interaction, the SSR'd defaults above are safe.

React 19 notes: `<output htmlFor="c-val">` (JSX uses `htmlFor` on `<output>` and `<label>`).
Range inputs need `defaultValue` (uncontrolled) or controlled state + `onChange`/`onInput`.
UNCLEAR: source listens on `input` vs `change` — prefer `onChange` (React maps it to `input`).

### 3.7 Card 5 — self-healing (c7)

```html
<article class="fc box c7">
  <div class="ui tile">
    <div class="ui-top"><span class="lab">Suggested fix for inc_7</span><span class="mono">waits for approval</span></div>
    <div class="hrow" data-heal>
      <span>Roll back to <span class="mono">#481</span></span>
      <button class="btn btn-f btn-s" type="button">Approve</button>
      <span class="hdone"><svg class="ic" style="width:14px;height:14px" aria-hidden="true"><use href="#i-check"/></svg>Approved by you</span>
    </div>
    <div class="hrow"><span>Restart checkout-api</span><span class="lab">ready</span></div>
    <div class="hrow"><span>Scale up</span><span class="lab">ready</span></div>
  </div>
  <div class="fc-b">
    <span class="lab">Self-healing</span>
    <h3>What now?</h3>
    <p>Restart, roll back or scale up from a single approve button in Slack.</p>
  </div>
</article>
```

- `data-heal` is a **valueless boolean attribute** on the first `.hrow`. It is the hook the script
  uses (JS-DRIVEN): clicking the Approve button flips the row (presumably setting something like
  `data-heal="done"` / adding a class) so `.hdone` becomes visible and the button hides.
  UNCLEAR: the exact attribute value the script writes — confirm in the script spec. In JSX write
  `data-heal=""`.
- `.hdone` is present in the DOM from the start and hidden by CSS until the approved state.
- The check icon carries an **inline** `style="width:14px;height:14px"` → `style={{width:14,height:14}}`.
- Only the first row has a real `<button>`; rows 2 and 3 end in `<span class="lab">ready</span>`.

### 3.8 Card 6 — postmortem (c5, static)

```html
<article class="fc box c5">
  <div class="ui tile">
    <p class="pm-title">Postmortem: checkout-api returned 502s after deploy #482</p>
    <p class="pm-meta"><span class="chip">Draft</span><span class="lab">written when the incident closed</span></p>
    <dl class="rows" style="margin-top:8px">
      <div style="grid-template-columns:72px minmax(0,1fr);font-size:13px"><dt>Cause</dt><dd>Deploy #482, live at 02:58.</dd></div>
      <div style="grid-template-columns:72px minmax(0,1fr);font-size:13px"><dt>Impact</dt><dd>6 min 31 s, $1,303 in lost revenue.</dd></div>
    </dl>
  </div>
  <div class="fc-b">
    <span class="lab">Auto-drafted postmortems</span>
    <h3>And tomorrow morning?</h3>
    <p>Timeline, cause, impact and action items are ready when an incident closes.</p>
  </div>
</article>
```

Three inline styles here must be carried over (they override the shared `.rows` grid):
`marginTop: 8` on the `<dl>`, and on each row `gridTemplateColumns: '72px minmax(0,1fr)', fontSize: 13`.
Better: lift into the CSS Module as a local modifier, but the computed result must match exactly.

---

# 4. `#coverage` — "One place for everything that can go down."

### Source comment

```
================= CHECKS =================
The sample monitors, drawn as small screens. The world map shows the three probe regions
with the response times from the demo.
```

### 4.1 Outline

```
section.sec#coverage[data-mark="Checks"]
└ div.wrap
  ├ div.head (h2 + p.lede)
  ├ div.bento.body
  │ ├ article.bc.b5.box            API checks        (bc-v aria-hidden)
  │ ├ article.bc.b7.box#map        World map         (bc-v NOT aria-hidden)
  │ ├ article.bc.box               Certs + domains   (bc-v aria-hidden)
  │ ├ article.bc.box               Heartbeats        (bc-v aria-hidden)
  │ ├ article.bc.box               Browser flows     (bc-v aria-hidden)
  │ └ div.bc.b12.box.strip         4 inline cells    (a DIV, not an article)
  └ details.all-d.box
    ├ summary.all-t
    └ div.all › 7 × div.all-g (h3 + ul)
```

Column spans: `b5`, `b7`, then three cards with **no span class** (default width), then `b12`
full-width strip. Only the strip is a `<div>`; the other five are `<article>`.

### 4.2 Head

```html
<h2>One place for everything that can go down.</h2>
<p class="lede">Websites, APIs, certificates, domains, DNS, ports, cron jobs and whole login flows. Every failure is confirmed from two or more regions before anyone is told.</p>
```

### 4.3 Check screen pattern

Every check card (except the map and the strip) uses:

```html
<article class="bc [span] box">
  <div class="bc-v" aria-hidden="true">
    <div class="pan tile"> …the fake screen… </div>
  </div>
  <div class="bc-t"><h3>{icon}{Title}</h3><p>{Body}</p></div>
</article>
```

`div.bc-v[aria-hidden="true"]` — the decorative screens are hidden from AT; **the `#map` card's
`bc-v` is NOT aria-hidden** (only the inner `div.map` is).

**(a) API checks — `bc b5 box`**

```html
<div class="pan tile">
  <p class="req"><span class="verb">POST</span><span class="mono">/v1/checkout</span><span class="lab">231 ms</span></p>
  <ul class="ticks asserts">
    <li>Status is <code>200</code></li>
    <li><code>$.status</code> equals <code>"ok"</code></li>
    <li><code>$.total</code> is greater than <code>0</code></li>
    <li>Responds in under 800 ms</li>
  </ul>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-code"/></svg>API checks</h3>
  <p>Choose the method, headers and body, then assert on the status code or on any field in the response.</p>
</div>
```

Note `<code>"ok"</code>` uses **straight** double quotes (it is JSON), unlike the prose elsewhere.

**(c) Certificates and domains — `bc box`**

```html
<div class="pan tile">
  <div class="ex"><div><b>shop.example.com</b><span class="lab">Certificate, chain and hostname valid</span></div><span class="tag ok"><i></i>62 days left</span></div>
  <div class="bar"><i style="--w:31%"></i></div>
  <div class="ex"><div><b>example.com</b><span class="lab">Domain registration</span></div><span class="tag ok"><i></i>211 days left</span></div>
  <div class="bar"><i style="--w:42%"></i></div>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-lock"/></svg>Certificates and domains</h3>
  <p>The certificate chain, hostname and expiry are checked for you. Domain registrations are watched the same way.</p>
</div>
```

Bar fills: `--w:31%` then `--w:42%`.

**(d) Heartbeats — `bc box`**

```html
<div class="pan tile">
  <p class="ui-top"><b class="pan-h">Nightly backup</b><span class="lab">expected every 24 hours</span></p>
  <ol class="beats"><li>Sat</li><li>Sun</li><li>Mon</li><li>Tue</li><li>Wed</li><li class="due">Thu</li></ol>
  <p class="note">Last check-in at 02:00. If Thursday’s is missed, on-call is told.</p>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-clock"/></svg>Heartbeats for cron jobs</h3>
  <p>Your job checks in when it runs. If it goes quiet, Upcause notices the silence and tells you.</p>
</div>
```

Day order `Sat Sun Mon Tue Wed Thu`; only `Thu` has `class="due"`. `Thursday’s` uses a curly
apostrophe.

**(e) Whole login flows — `bc box`**

```html
<div class="pan tile">
  <p class="ui-top"><b class="pan-h">Login to checkout</b><span class="tag ok"><i></i>Passed in 3.2 s</span></p>
  <ol class="fsteps">
    <li><span>Open the shop</span><span class="mono">0.6 s</span></li>
    <li><span>Log in</span><span class="mono">0.9 s</span></li>
    <li><span>Add to cart</span><span class="mono">0.7 s</span></li>
    <li><span>Reach checkout</span><span class="mono">1.0 s</span></li>
  </ol>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-window"/></svg>Whole login flows</h3>
  <p>A browser check clicks through a flow step by step, the way a customer would.</p>
</div>
```

### 4.4 `#map` — the world map card (`article.bc.b7.box#map`)

```html
<article class="bc b7 box" id="map">
  <div class="bc-v">
    <p class="map-top">
      <span class="tag ok"><i></i>3 of 3 regions passing</span>
      <span class="lab">shop.example.com, checked every 60 s</span>
    </p>
    <div class="map" aria-hidden="true">
      <svg viewBox="0 0 720 330"> … </svg>
      <span class="mk-l lf" style="left:78.9%;top:57.3%">Singapore<b>184 ms</b></span>
      <span class="mk-l"    style="left:52.4%;top:21.8%">Frankfurt<b>171 ms</b></span>
      <span class="mk-l lf" style="left:28.5%;top:29.7%">Virginia<b>203 ms</b></span>
    </div>
    <ul class="map-legend">
      <li class="chip">Singapore <b class="mono ok">184 ms</b></li><li class="chip">Frankfurt <b class="mono ok">171 ms</b></li><li class="chip">Virginia <b class="mono ok">203 ms</b></li>
    </ul>
  </div>
  <div class="bc-t">
    <h3><svg class="ic" aria-hidden="true"><use href="#i-globe"/></svg>Three regions, one verdict</h3>
    <p>Each check goes out from Singapore, Frankfurt or Virginia. The moment one fails, the other two test the same target, and the live map shows what each region sees.</p>
  </div>
</article>
```

**How the map is built**

- `div.map[aria-hidden="true"]` is a **positioning context**. Inside it: one `<svg>` (the dotted
  landmass + three markers) and three absolutely-positioned HTML `<span class="mk-l">` labels
  placed in **percentages of the `.map` box**, not SVG coordinates. The SVG must therefore keep its
  intrinsic aspect ratio (720 × 330, default `preserveAspectRatio`) or the labels will drift.
- The `<svg>` has **no `class`, no `aria-hidden`** of its own (the parent div hides it).
- The landmass is **one single `<path class="land">`** whose `d` is a long list of short horizontal
  segments on a 10px grid — it renders as a dot/dash world map via a dashed/round-capped stroke in
  CSS. Copy the `d` string **character for character**, including newlines and indentation (SVG path
  data tolerates whitespace, but do not retype it by hand — copy/paste from the source,
  `temp/index.html` lines 2191–2224).
  Shape of the data, for sanity-checking a paste: it starts
  `M165 5H315.1M395 5H405.1M565 5h.1` and ends `M215 315h.1\nM225 325h.1`.
  Rows run `y = 5, 15, 25, … 325` (34 rows, 10px apart). Both uppercase `H` (absolute horizontal)
  and lowercase `h.1` (a 0.1-unit nub → a single dot) are used.
- Three region markers, each a **pair of circles** — a soft halo `circle.mk-h r="11"` then a solid
  dot `circle.mk-d r="4.5"` at the same centre. DOM order: Singapore, Frankfurt, Virginia.

| Region | `cx` | `cy` | halo | dot | HTML label `left` / `top` | label classes | label text | `<b>` |
|---|---|---|---|---|---|---|---|---|
| Singapore | `568` | `189` | `mk-h r=11` | `mk-d r=4.5` | `78.9%` / `57.3%` | `mk-l lf` | `Singapore` | `184 ms` |
| Frankfurt | `377` | `72`  | `mk-h r=11` | `mk-d r=4.5` | `52.4%` / `21.8%` | `mk-l` | `Frankfurt` | `171 ms` |
| Virginia  | `205` | `98`  | `mk-h r=11` | `mk-d r=4.5` | `28.5%` / `29.7%` | `mk-l lf` | `Virginia` | `203 ms` |

  `.lf` is a left/flip modifier on two of the three labels (Singapore, Virginia) — it changes which
  side of the dot the label sits on. Frankfurt has no modifier.
  Label markup is text node + `<b>`: `Singapore<b>184 ms</b>` — **no separator element**.

- `ul.map-legend` repeats the three regions as chips, in the same order, with
  `<b class="mono ok">`. The three `<li>` are written with **no whitespace between them** in the
  source. Legend text has a literal space before the `<b>`: `Singapore <b…>184 ms</b>`.
- The comment calls it "the live map", and the `bc-t` copy says "the live map shows what each region
  sees", but **nothing in this range gives the map an interactive hook** — there are no ids inside
  `#map`. UNCLEAR: whether the script animates `#map` (e.g. pulsing markers) is not determinable
  from lines 1957–2300; `#map` itself is an addressable id, so treat it as **possibly JS-DRIVEN**
  and confirm against the script spec. Marker pulsing could equally be pure CSS animation.

### 4.5 The strip — `div.bc.b12.box.strip`

Four sibling `<div>`s, no classes on the cells themselves:

```html
<div class="bc b12 box strip">
  <div><span class="chip">Keyword</span><h3>Text that has to be there</h3><p>A phrase that must appear on the page, checked on every run.</p><span class="read">“Add to cart” found</span></div>
  <div><span class="chip">Ping, TCP, DNS</span><h3>Servers, ports and records</h3><p>ICMP ping, open ports, and DNS records that have to stay the same.</p><span class="read">31 ms, records unchanged</span></div>
  <div><span class="chip">Private agent</span><h3>Behind the firewall</h3><p>A lightweight agent runs inside your network and reports back out.</p><span class="read">db.internal:5432 open</span></div>
  <div><span class="chip">Third-party</span><h3>Services you depend on</h3><p>Your providers’ status sits in the same list as your own checks.</p><span class="read">payments provider operational</span></div>
</div>
```

| chip | h3 | p | `span.read` |
|---|---|---|---|
| `Keyword` | `Text that has to be there` | `A phrase that must appear on the page, checked on every run.` | `“Add to cart” found` |
| `Ping, TCP, DNS` | `Servers, ports and records` | `ICMP ping, open ports, and DNS records that have to stay the same.` | `31 ms, records unchanged` |
| `Private agent` | `Behind the firewall` | `A lightweight agent runs inside your network and reports back out.` | `db.internal:5432 open` |
| `Third-party` | `Services you depend on` | `Your providers’ status sits in the same list as your own checks.` | `payments provider operational` |

Curly quotes in `“Add to cart” found`; curly apostrophe in `providers’`.

### 4.6 `details.all-d.box` — "All 55 features"

```html
<details class="all-d box">
  <summary class="all-t">All 55 features</summary>
  <div class="all">
    <div class="all-g"><h3>…</h3><ul><li>…</li>…</ul></div>  × 7
  </div>
</details>
```

Native `<details>`/`<summary>` — **closed by default** (no `open` attribute). No JS. In React,
`<details>` works as-is; do not replace with a custom accordion (it must work without JS).

The groups, in DOM order, with every item verbatim:

**1. `Monitoring`** (15 items)
`HTTP and HTTPS checks`, `Keyword checks`, `API checks`, `Response time tracking`,
`Multi-region checks`, `SSL certificate monitoring`, `Domain expiry monitoring`,
`Ping, TCP and DNS checks`, `Heartbeat monitoring`, `Browser checks`, `Private agent`,
`Auto-discovery`, `Page change detection`, `Performance audits`, `Third-party monitoring`

**2. `Failure evidence`** (3)
`Failure snapshots`, `Region breakdown`, `Failure classification`

**3. `Alerting`** (9)
`Nine alert channels`, `Retry before alert`, `Recovery notifications`, `Maintenance windows`,
`Escalation policies`, `On-call schedules`, `One-tap acknowledge`, `Alert grouping`, `Early warning`

**4. `Incident intelligence`** (7)
`Incident timeline`, `AI root cause analysis`, `Deploy correlation`, `Dependency map`,
`Self-healing actions`, `Auto-fix webhooks`, `Auto-drafted postmortems`

**5. `Status pages`** (6)
`Public status page`, `Uptime history`, `Incident updates`, `AI-drafted updates`, `Uptime badge`,
`Private pages`

**6. `Reports and business view`** (7)
`Uptime and latency charts`, `SLA and error budgets`, `Downtime cost`, `Executive dashboard`,
`Detection and recovery trends`, `Scheduled reports`, `Live world map`

**7. `Team and platform`** (8)
`Teams and roles`, `Groups and tags`, `Public API`, `Monitors as code`, `Plain-English commands`,
`Integrations`, `SSO and audit log`, `Self-monitoring`

Total = 15+3+9+7+6+7+8 = **55**, matching the summary text. If an item is added or removed, the
summary copy `All 55 features` must change with it.

---

# 5. Master list of ids in this range

| id | section | JS-DRIVEN | what it is |
|---|---|---|---|
| `channels` | — | no | section anchor + nav target |
| `ch` | channels | **yes** | `.bento.body` root the channel script queries |
| `ch-ico` | channels | **yes** | icon slot in the via pill (innerHTML) |
| `ch-via` | channels | **yes** | via label text |
| `ch-st` | channels | **yes** | delivery tag (text + `tag ok/warn/bad` class) |
| `ch-pv` | channels | **yes** | whole preview subtree replaced per channel |
| `ch-h` | channels | **yes** | preview footer headline text |
| `ch-pts` | channels | **yes** | `ul.pts` rebuilt (`li.chip` each) |
| `escalation` | — | no | section anchor; linked from the channels timeline card |
| `sim` | escalation | **yes** | simulator root |
| `sim-clock` | escalation | **yes** | clock readout |
| `sim-cost` | escalation | **yes** | cost readout |
| `sim-v` | escalation | **yes** | narration paragraph |
| `sim-run` | escalation | **yes** | run / reset button |
| `sim-run-l` | escalation | **yes** | run button's label span |
| `sim-ack` | escalation | **yes** | acknowledge button (starts `hidden`) |
| `features` | — | no | section anchor |
| `vote` | features | **yes** | 3-case vote tile root |
| `calc` | features | **yes** | calculator root |
| `c-val` | features | **yes** | range input, hourly value |
| `c-min` | features | **yes** | range input, minutes down |
| `o-val` | features | **yes** | `<output>` hourly value |
| `o-min` | features | **yes** | `<output>` minutes |
| `o-cost` | features | **yes** | computed cost |
| `o-rate` | features | **yes** | computed per-minute rate |
| `coverage` | — | no | section anchor |
| `map` | coverage | **maybe** (see 4.4) | world-map card |

Non-id JS hooks in this range: `aria-pressed` on `.ch-b` and `.seg > button`;
`li.nd` state classes `done`/`hit`/`off`; the `--p` custom property on `li.wire`; the valueless
`data-heal` attribute on the first `.hrow`.

---

# 6. Client/server split and browser-only notes

Everything in these four sections is static HTML except five interactive islands. Suggested split
for Next.js 16 App Router (all four sections can be **server components** that render client
islands):

| Island | Scope | Why client |
|---|---|---|
| `ChannelPicker` | the whole `#ch` bento (cards A + B must share state) | click handlers, DOM text swaps, `aria-pressed` |
| `EscalationSim` | the whole `#sim` box | timers (`setInterval` / `requestAnimationFrame`), `Date.now`, mutating `--p`, toggling `hidden` |
| `VoteTile` | `#vote` | click handlers, `aria-live` updates |
| `CostCalculator` | `#calc` | range inputs + derived text |
| `HealApprove` | the first `.hrow[data-heal]` (or the whole self-healing tile) | click handler flipping to the approved state |

Browser-only APIs actually implied by this range: timers and `Date`-based clock arithmetic in
`#sim`; `Number.toLocaleString` formatting in `#calc`. **No** `localStorage`, `matchMedia`,
`IntersectionObserver` or `canvas` is referenced inside lines 1957–2300. The sections do rely on
page-level ancestor state defined elsewhere:

- `html[data-theme]` — all colour tokens (`.tag.ok`, `.tag.bad`, `.tag.warn`, `.land`, `.mk-d`,
  `.mk-h`, `.res.ok/.bad`, `path.ok/.bad`, `i.hot`) resolve through theme variables.
- `.js` on `<html>`/`<body>` (set by the inline bootstrap script) — likely gates the enhanced/
  interactive styling. UNCLEAR: whether any selector in this range is `.js`-scoped; the markup
  itself carries no `.js` class. Verify against the CSS specs (`13-home-css-part4.md` and friends).
- `data-mark` on each `<section>` is read by the section-marker/scroll-spy logic.
- `#escalation` and `#map`/`#coverage` are in-page anchor targets, so they must keep these exact ids
  for the header nav and the `See the escalation policy` link.

Prefers-reduced-motion: the wire fill, the ebars and the marker halos are all animated in CSS;
the reduced-motion handling lives in the CSS spec, not here.
