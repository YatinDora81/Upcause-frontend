# 23 — Home markup, part 4: `#platform`, `#never`, `#setup`, `#faq`, `#tonight`, `footer.foot`, `.dock`

Source of truth: `temp/index.html` lines **2301–2540**.
This document is a literal transcription of the DOM in that range: every class, every `id`,
every `aria-*`/`data-*`/`role` attribute, every inline `style`, and every user-visible string
quoted verbatim (including curly quotes `“ ” ’`, non-breaking-looking spacing such as
`6 min 31 s`, and `$` figures). Nothing here is paraphrased or shortened.

The whole range sits inside `<main>`; `</main>` closes at line **2507**, immediately after the
`#tonight` block. `footer.foot` (2509–2526) and `.dock` (2528) are **siblings of `<main>`**, not
children of it.

Source indentation note: every top-level element in this range is authored at a 6-space base
indent. That matters in exactly one place — the `<pre>` in `#api` (§1.2.2) — because `<pre>`
preserves whitespace literally.

---

## 0. ID / hook inventory for this range

| id or attribute | Element | JS? | Purpose |
|---|---|---|---|
| `platform` | `section.sec#platform[data-mark="Platform"]` | anchor + scroll-spy | Footer link "Reports and teams" targets it. |
| `status-pages` | `article.bc.bc-top.b7.box#status-pages` | anchor target (footer "Status pages") | Bento card. |
| `sp` | `div.sp.tile#sp` | **JS-driven (state)** | Status-page mock. Its state class (set when `#sp-post` is pressed) switches `.sp-wait` → `.sp-live` inside `.sp-note`. UNCLEAR: exact class name is set by the script outside this range; CSS for `.sp-wait`/`.sp-live` lives in the CSS part docs. |
| `sp-draft` | `div.draft#sp-draft` | **JS-driven (state)** | Holds `.draft-w` / `.draft-go` / `.draft-done`; the "posted" state hides the first two and reveals `.draft-done`. |
| `sp-post` | `button.btn.btn-f.btn-s#sp-post` | **JS-driven (click)** | "Approve and post". Drives both `#sp` and `#sp-draft` into their posted state. |
| `api` | `article.bc.b5.box#api` | anchor target (footer "API") | Bento card with the curl sample. |
| `plan` | `div.chat#plan` | **JS-driven (state)** | Plain-English-command chat mock; its state class hides `.plan-go` and reveals `.plan-done`. |
| `plan-ok` | `button.btn.btn-f.btn-s#plan-ok` | **JS-driven (click)** | "Confirm". |
| `never` | `section.sec#never[data-mark="Ground rules"]` | anchor + scroll-spy | — |
| `setup` | `section.sec#setup[data-mark="Setup"]` | anchor target (footer "Setup in three steps") | — |
| `faq` | `section.sec#faq[data-mark="Questions"]` | anchor target (footer "Questions") | — |
| `tonight` | `section.end.box#tonight` | anchor | Final countdown block. |
| `now-time` | `b#now-time` (initial text `late`) | **JS-driven (textContent)** | Replaced with the visitor's local time-of-day word. **Browser-only** (`new Date()` / locale). |
| `clock-sr` | `p.sr#clock-sr` (empty in HTML) | **JS-driven (textContent)** | The accessible text form of the countdown. **No `aria-live` / `role` attribute is present in the markup** — transcribe as-is; see §5.4. |
| `clock` | `div.clock#clock[aria-hidden="true"]` | **JS-driven** | Six digit cells; JS writes the digits. **Browser-only** (`Date`, `setInterval`). |
| `url-end` | `input#url-end` | **JS-driven (read)** | Second of the two sign-up inputs on the page (the hero has the first). IDs must stay unique. |
| `msg-end` | `p.join-msg#msg-end[role="status"]` | **JS-driven (textContent)** | Validation / success message for the form above it. |
| `dock` | `div.dock#dock` | **JS-driven (visibility class)** | Sticky bottom CTA; shown/hidden on scroll. UNCLEAR: toggle class name is in the script outside this range. |
| `[data-mark]` on `section` | `#platform`, `#never`, `#setup`, `#faq` | read by scroll-spy / side rail | Label string for the section marker. `#tonight` has **no** `data-mark`. |
| `.hz[data-mark=".78"]` | `div.hz` in `#tonight` | **JS-driven (canvas/SVG draw)** | Different meaning: a **position fraction** (0.78) along the halftone line where the "next 03:01" mark is drawn. Authoring comment calls it "script part 11". |
| `canvas.mesh` | inside `.glow.end-glow .glow-band` | **JS-driven, browser-only** | Animated mesh. Must live in a client component. |
| `form.join[data-start]` | the `#tonight` form | **JS-driven (submit)** | `data-start` is the hook that both sign-up forms share. |
| `a[data-go]` | footer "Start monitoring", dock "Start monitoring" | **JS-driven (click)** | Intercepted to send focus to the hero URL field (both also have `href="#top"` as the no-JS fallback). |
| `.ubars` (`div[role="img"]`) | two of them in `#sp` | **JS-driven (children generated)** | Empty in the HTML; the script fills them with 90 uptime bars. `data-part="77,89"` on the second marks which bars are partial. |
| `svg.ic[data-logo="…"]` | `slack`, `discord`, `telegram`, `whatsapp` in the integrations cloud | **JS-driven, browser-only** | Script (lines 2537–2540 comment) swaps in a real brand logo loaded from a public icon service; a failed load leaves the plain sprite glyph. |

Script constant visible at the tail of this range (line 2535):

```js
const SIGNUP_URL = "";
```

with the comment: `/* Your sign-up page. Both URL forms go there and add the address typed as ?url=... */`

---

## 1. `#platform` — "For everyone the outage touches"

Authoring comment (line 2301, verbatim):

```
================= PLATFORM: status page, API, reports, commands, integrations, team =================
```

### 1.0 DOM outline

```
section.sec#platform[data-mark="Platform"]
└── div.wrap
    ├── div.head
    │   ├── h2
    │   └── p.lede
    └── div.bento.body
        ├── article.bc.bc-top.b7.box#status-pages      (1 — status page)
        ├── article.bc.b5.box#api                       (2 — API)
        ├── article.bc.box                              (3 — SLA / error budgets)
        ├── article.bc.box                              (4 — plain-English commands)
        ├── article.bc.box                              (5 — integrations)
        ├── article.bc.b5.box                           (6 — teams and roles)
        └── article.bc.b7.box                           (7 — SSO and audit log)
```

Every card follows the same two-child shape: `div.bc-v` (the visual) then `div.bc-t` (the text,
always `h3` with a leading `svg.ic` sprite icon, then `p`). DOM order is visual-first,
text-second. Cards 3, 5, 6, 7 mark their `.bc-v` `aria-hidden="true"`; cards 1, 2, 4 do **not**
(they contain real interactive content or a focusable region).

### 1.1 Section head

```html
<div class="head">
  <h2>For everyone the outage touches. Not only whoever is on call.</h2>
  <p class="lede">Customers get a status page, developers get an API, and the people who answer for the numbers get a report.</p>
</div>
```

### 1.2 Card 1 — `article.bc.bc-top.b7.box#status-pages`

#### 1.2.1 `div.bc-v` → `div.sp.tile#sp`

```
div.bc-v
├── div.sp.tile#sp
│   ├── p.sp-top       → span + span.chip[aria-hidden="true"]
│   ├── p.sp-ban       → <i></i> + text
│   ├── div.sp-row     → div.sp-l (span + span.mono) + div.ubars[role=img][aria-label]
│   ├── div.sp-row     → div.sp-l (span + span.mono) + div.ubars[data-part="77,89"][role=img][aria-label]
│   └── p.sp-note      → span.sp-wait + span.sp-live
└── div.draft#sp-draft
```

Verbatim copy:

- `p.sp-top`: `<span>Example Shop status</span>` then `<span class="chip" aria-hidden="true">Subscribe</span>`
- `p.sp-ban`: `<i></i>` (empty, decorative dot) then text `All systems operational`
- Row 1: `<span>Website</span>` / `<span class="mono">100%</span>`; bars `<div class="ubars" role="img" aria-label="Website uptime, last 90 days"></div>`
- Row 2: `<span>Checkout API</span>` / `<span class="mono">99.98%</span>`; bars `<div class="ubars" data-part="77,89" role="img" aria-label="Checkout API uptime, last 90 days"></div>`
- `p.sp-note` contains **both states, always in the DOM**, CSS picks one:
  - `<span class="sp-wait">No update posted yet. The draft is waiting for a person.</span>`
  - `<span class="sp-live"><span class="tag ok" style="margin-right:8px"><i></i>Resolved</span>Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.</span>`
    - note the inline `style="margin-right:8px"` on the `.tag.ok`, and the empty `<i></i>` dot inside it, and that the word `Resolved` is immediately followed by the sentence with **no space** between the `</span>` and `Checkout`.

#### `div.draft#sp-draft` (sibling of `#sp`, still inside `.bc-v`)

```html
<div class="draft" id="sp-draft">
  <p class="ui-top">
    <span class="chip"><svg class="ic" aria-hidden="true"><use href="#i-spark"/></svg>Drafted by AI</span>
    <span class="lab draft-w">not posted yet</span>
  </p>
  <p>“Checkout is working again. A change we shipped at 02:58 caused errors for 6 min 31 s. We have rolled it back.”</p>
  <p class="acts draft-go">
    <button class="btn btn-f btn-s" type="button" id="sp-post">Approve and post</button>
    <span class="btn btn-t btn-s fake" aria-hidden="true">Edit</span>
  </p>
  <p class="acts draft-done ok">
    <svg class="ic" style="width:14px;height:14px" aria-hidden="true"><use href="#i-check"/></svg>Posted by you. It is live on the page.
  </p>
</div>
```

State dependency: `.draft-w`, `.draft-go` and `.draft-done` are all present in the HTML; only
the first two are visible initially and `.draft-done` after the post. The `Edit` control is a
**fake** `<span>` styled as a button (`.btn.btn-t.btn-s.fake`), `aria-hidden="true"`, **not
focusable** — do not turn it into a `<button>`.

The quoted draft paragraph uses curly quotes `“…”`. Reproduce exactly.

#### 1.2.2 `div.bc-t` of card 1

```html
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-page"/></svg>A status page that keeps itself up to date</h3>
  <p>Incidents open and close on the page by themselves, on your own domain, above 90 days of uptime bars. The update is drafted by AI and posted after a person approves.</p>
</div>
```

### 1.2 Card 2 — `article.bc.b5.box#api`

```html
<div class="bc-v">
  <div class="tile codet" role="region" aria-label="Example API request" tabindex="0">
    <p class="code-top">
      <span class="mono">POST /v1/monitors</span>
      <span class="tag ok"><i></i>201 Created</span>
    </p>
    <pre><code>…</code></pre>
  </div>
</div>
```

`role="region"` + `aria-label="Example API request"` + `tabindex="0"` — the code tile is a
scrollable focusable region. Keep all three.

#### 1.2.2 The `<pre><code>` sample — literal source bytes

This is what is in the file, whitespace included (the file's 6-space base indent is part of the
preserved text on every line after the first):

```
curl https://api.example.net/v1/monitors \
        -H "Authorization: Bearer $API_TOKEN" \
        -d '{ "url": "https://shop.example.com",
              "interval_s": 60,
              "regions": ["sgp", "fra", "iad"] }'

      # tested from Singapore before it was saved
      # 200 in 184 ms: dns 12 + tcp 31 + tls 48 + ttfb 93

      { "id": "m_42", "status": "up" }
```

(The two apparently blank lines each contain 6 literal spaces.)

Markup with the syntax spans (what must be rebuilt):

```html
<pre><code>curl https://api.example.net/v1/monitors \
  -H <span class="s">"Authorization: Bearer $API_TOKEN"</span> \
  -d <span class="s">'{ "url": "https://shop.example.com",
        "interval_s": 60,
        "regions": ["sgp", "fra", "iad"] }'</span>

<span class="c"># tested from Singapore before it was saved
# 200 in 184 ms: dns 12 + tcp 31 + tls 48 + ttfb 93</span>

{ "id": "m_42", "status": "up" }</code></pre>
```

- `span.s` = string highlight (two of them: the Authorization header, and the whole `-d` payload
  spanning three lines).
- `span.c` = comment highlight (one span covering both `#` lines).
- `$API_TOKEN` is literal text — in JSX it must be escaped out of template-literal interpolation.
- **UNCLEAR / judgement call:** the extra 6-space base indent on lines 2+ is almost certainly an
  artefact of the file's indentation rather than intended design. The de-indented form above
  (2-space continuation for `-H`/`-d`, 8 for the JSON keys) is what the design reads as. Pick the
  de-indented version unless a pixel-diff against the original says otherwise, and note the
  deviation.

#### `div.bc-t` of card 2

```html
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-code"/></svg>Or skip the dashboard and script it</h3>
  <p>Everything in the dashboard is in the API. Define monitors in a config file or in Terraform.</p>
  <ul class="ticks">
    <li>A new monitor is tested from a real probe before it is saved</li>
    <li>Bulk URL import</li>
  </ul>
</div>
```

Note: the `<ul class="ticks">` is **inside** `.bc-t`, after the `<p>`.

### 1.3 Card 3 — SLA and error budgets (`article.bc.box`, no id)

```html
<div class="bc-v" aria-hidden="true">
  <div class="pan tile">
    <p class="ui-top"><b class="pan-h">checkout-api</b><span class="chip">December</span></p>
    <dl class="kv">
      <div><dt>SLA target</dt><dd>99.95%</dd></div>
      <div><dt>Budget this month</dt><dd>22 min 19 s</dd></div>
      <div><dt>Used by inc_7</dt><dd>6 min 31 s</dd></div>
      <div><dt>Downtime cost</dt><dd class="bad">$1,303</dd></div>
    </dl>
    <p class="row-b" style="margin-top:12px"><span class="lab">Error budget left</span><span class="lab">15 min 48 s</span></p>
    <div class="bar"><i style="--w:71%"></i></div>
  </div>
  <p class="mailc">
    <span class="lab">Scheduled report, Monday 09:00</span>
    <span>This week: 1 incident, 6 min 31 s down, $1,303 lost.</span>
  </p>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-chart"/></svg>SLA and error budgets</h3>
  <p>Each service gets a target, a budget and a running cost. A summary reaches your inbox every week or month.</p>
</div>
```

Gotchas: `<dl>` wraps each pair in a plain `<div>` (valid HTML, keep it — CSS grids on it).
`style="--w:71%"` is a **CSS custom property** → in React: `style={{ ['--w' as any]: '71%' }}`.
`style="margin-top:12px"` → `style={{ marginTop: 12 }}`.

### 1.4 Card 4 — Plain-English commands (`article.bc.box`, no id)

```html
<div class="bc-v">
  <div class="chat" id="plan">
    <p class="bub me">Watch the checkout API every 30 seconds and call me if it fails two rounds in a row.</p>
    <div class="bub bot">
      <p>Here is the plan. Nothing changes until you confirm.</p>
      <ul class="plan">
        <li>API check on /v1/checkout, every 30 s</li>
        <li>Alert after 2 failing rounds</li>
        <li>Escalation: push first, then a phone call</li>
      </ul>
      <p class="acts plan-go">
        <button class="btn btn-f btn-s" type="button" id="plan-ok">Confirm</button>
        <span class="btn btn-t btn-s fake" aria-hidden="true">Edit plan</span>
      </p>
      <p class="plan-done ok">Created. Tested from Singapore first: 200 in 184 ms.</p>
    </div>
  </div>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-bubble"/></svg>Plain-English commands</h3>
  <p>Say what you want. Upcause drafts the plan and waits for you to confirm before anything changes.</p>
</div>
```

`.bc-v` here is **not** `aria-hidden`. `.plan-done` has no `.acts` class (unlike `.draft-done`).

### 1.5 Card 5 — Integrations (`article.bc.box`, no id)

`div.bc-v.cloudv[aria-hidden="true"]` → `div.cloud` → three `<p>` rows of `.chip`s, each chip
containing an `svg.ic` (sprite `<use>`) then its label. **None of these inner `svg.ic` elements
carry `aria-hidden`** (the whole subtree is already hidden) — transcribe as written.

Row 1:
| chip label | sprite | data-logo |
|---|---|---|
| `GitHub` | `#i-branch` | — |
| `CI pipelines` | `#i-play` | — |
| `Terraform` | `#i-code` | — |
| `Incident tools` | `#i-bell` | — |

Row 2:
| chip label | sprite | data-logo |
|---|---|---|
| `Slack` | `#i-hash` | `slack` |
| `Discord` | `#i-headset` | `discord` |
| `Webhooks` | `#i-hook` | — |
| `Telegram` | `#i-send` | `telegram` |
| `WhatsApp` | `#i-bubble` | `whatsapp` |

Row 3:
| chip label | sprite | data-logo |
|---|---|---|
| `Public API` | `#i-code` | — |
| `Config file` | `#i-page` | — |
| `Bulk URL import` | `#i-list` | — |
| `Auto-fix webhooks` | `#i-hook` | — |

```html
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-plug"/></svg>Integrations</h3>
  <p>GitHub, CI pipelines, incident tools and generic webhooks, next to the nine alert channels.</p>
</div>
```

### 1.6 Card 6 — Teams and roles (`article.bc.b5.box`)

```html
<div class="bc-v" aria-hidden="true">
  <ul class="pan tile team">
    <li><span class="who">PN</span><b>Priya</b><span class="chip">Owner</span></li>
    <li><span class="who">LB</span><b>Leon</b><span class="chip">Admin</span></li>
    <li><span class="who">AO</span><b>Amara</b><span class="chip">Member</span></li>
    <li><span class="who">FN</span><b>Finance</b><span class="chip">Viewer</span></li>
  </ul>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-users"/></svg>Teams and roles</h3>
  <p>Owner, admin, member and viewer permissions, with groups and tags to keep services in order.</p>
</div>
```

### 1.7 Card 7 — SSO and audit log (`article.bc.b7.box`)

```html
<div class="bc-v" aria-hidden="true">
  <ol class="tline tile" style="max-width:520px">
    <li class="quiet"><time>03:07:38</time><div><b>You approved Roll back #482</b><span class="lab">A self-healing action on inc_7</span></div></li>
    <li class="quiet"><time>03:07:19</time><div><b>You acknowledged inc_7</b><span class="lab">The escalation stopped at step 2</span></div></li>
    <li class="quiet"><time>Tue 16:12</time><div><b>Priya edited the escalation policy</b><span class="lab">Wait before step 2 set to 5 minutes</span></div></li>
  </ol>
</div>
<div class="bc-t">
  <h3><svg class="ic" aria-hidden="true"><use href="#i-key"/></svg>SSO and audit log</h3>
  <p>Sign in with SSO. Every change and every approval is logged with who did it and when.</p>
</div>
```

`<time>` elements carry **no `datetime` attribute** here. All three `<li>` carry `quiet`.
`style="max-width:520px"` on the `<ol>`.

---

## 2. `#never` — Six things it never does

Authoring comment (2418): `================= SIX THINGS IT NEVER DOES =================`

```
section.sec#never[data-mark="Ground rules"]
└── div.wrap
    ├── div.head → h2 + p.lede
    └── ul.rules.box.body
        └── li.rule × 6
            ├── span.no[aria-hidden="true"]   (empty — the crossed-out glyph, drawn in CSS)
            ├── h3
            ├── p
            └── p.then  → text + span.tag + (text)
```

Head:

```html
<h2>Six things it never does. So you can believe it at 3 a.m.</h2>
<p class="lede">A monitor is only useful if you trust it. These rules are part of how checks are scheduled, judged and sent.</p>
```

All six, verbatim and in DOM order:

**1.**
- `h3`: `Show you a stale green`
- `p`: `If results stop arriving for three check intervals, the status changes to “No data.” An old green never stays on the screen.` (curly quotes around `No data.`, full stop **inside** the quotes)
- `p.then`: `You see ` + `<span class="tag">No data</span>`

**2.**
- `h3`: `Page you about something that is over`
- `p`: `Each notification re-reads the incident just before it is sent and skips itself if it has resolved.`
- `p.then`: `The page is ` + `<span class="tag">Skipped, already resolved</span>`

**3.**
- `h3`: `Raise an alarm for a monitor that never worked`
- `p`: `A new address is tested before it is saved. Nobody is paged for a monitor that has never been up.`
- `p.then`: `Every monitor is ` + `<span class="tag">Tested before it is saved</span>`

**4.**
- `h3`: `Count our gaps as your downtime`
- `p`: `If we miss a check, your chart shows a gap, not an outage. Your uptime number counts only what was measured.`
- `p.then`: `Your chart shows ` + `<span class="tag">A gap, not an outage</span>`

**5.**
- `h3`: `Flood your servers with catch-up checks`
- `p`: `After any interruption on our side, checking resumes from now. Missed checks are never replayed all at once.`
- `p.then`: `Checking ` + `<span class="tag">Resumes from now</span>`

**6.**
- `h3`: `Stay quiet when it is the one that broke`
- `p`: `A separate watchdog on a different cloud, with its own way of alerting, raises the alarm if results stop arriving.`
- `p.then`: `Watched by ` + `<span class="tag">A second cloud</span>`

The `.tag`s here carry **no** `ok`/`warn`/`bad` modifier and **no** inner `<i>` dot.
`.rules` carries `box` and `body` (the shared reveal-on-scroll classes used across sections).

---

## 3. `#setup` — three steps

Authoring comment (2436): `================= SETUP =================`

```
section.sec#setup[data-mark="Setup"]
└── div.wrap
    ├── div.head → h2 + p.lede
    └── ol.bento.body.setup
        └── li.bc.box × 3
            ├── div.bc-v[aria-hidden="true"] → div.mini-ui.tile → …
            └── div.bc-t → h3 (span.num[aria-hidden] + title) + p
```

Note the list is an **`<ol>`** with `class="bento body setup"` and the items are `<li class="bc box">`
(same `.bc` card primitive as `#platform`, but as list items). All three `.bc-v` are
`aria-hidden="true"`; the step number lives in `<span class="num" aria-hidden="true">N</span>`
inside the `h3`, so the accessible heading text is just the title.

Head:

```html
<h2>From a URL to your first result in three steps.</h2>
<p class="lede">Nothing to install for public sites.</p>
```

**Step 1**

```html
<div class="bc-v" aria-hidden="true">
  <div class="mini-ui tile">
    <p class="mu-in mono">https://shop.example.com</p>
    <p class="ok">Tested from Singapore. 200 in 184 ms.</p>
  </div>
</div>
<div class="bc-t">
  <h3><span class="num" aria-hidden="true">1</span>Paste a URL</h3>
  <p>A probe tests it straight away. If it works, that result becomes the first check. If it fails, you see the reason and can fix the address or save it anyway.</p>
</div>
```

**Step 2**

```html
<div class="bc-v" aria-hidden="true">
  <div class="mini-ui tile">
    <p class="mu-chips"><span class="chip">30 s</span><span class="chip on">1 min</span><span class="chip">3 min</span><span class="chip">5 min</span><span class="chip">10 min</span></p>
    <p class="mu-chips"><span class="chip on">sgp</span><span class="chip on">fra</span><span class="chip on">iad</span></p>
  </div>
</div>
<div class="bc-t">
  <h3><span class="num" aria-hidden="true">2</span>Choose how often</h3>
  <p>From every 30 seconds to every 10 minutes. Each check goes out from one of three regions, and the other two step in the moment something fails.</p>
</div>
```

Selected chips carry the `on` modifier: `1 min`, and all three of `sgp` / `fra` / `iad`.

**Step 3**

```html
<div class="bc-v" aria-hidden="true">
  <div class="mini-ui tile">
    <p class="mu-row"><span class="mono lab">now</span>Slack, push and email, on-call</p>
    <p class="mu-row"><span class="mono lab">5 min</span>Phone call, next on call</p>
    <p class="mu-row"><span class="mono lab">10 min</span>Phone call, the whole team</p>
  </div>
</div>
<div class="bc-t">
  <h3><span class="num" aria-hidden="true">3</span>Decide who gets woken</h3>
  <p>Alerts start with your sign-up email. Add more channels and an escalation policy when you are ready.</p>
</div>
```

---

## 4. `#faq` — Fair questions, straight answers

Authoring comment (2460): `================= QUESTIONS =================`

```
section.sec#faq[data-mark="Questions"]
└── div.wrap.split
    ├── div.split-h → h2 + p.lede
    └── div.faq.box
        └── details[name="faq"] × 6   (first one also has `open`)
            ├── summary
            └── p.a → b + text
```

Head:

```html
<h2>Fair questions, straight answers.</h2>
<p class="lede">How it decides, how sure it is, and what it is allowed to touch.</p>
```

**Critical structural details**

- The `.wrap` here also has `split` — a two-column layout (sticky heading left, accordion right).
- Every `<details>` carries `name="faq"` — the native **exclusive accordion** group, so opening
  one closes the others with no JS. React 19 passes `name` through on `<details>`; do **not**
  replace this with a JS accordion.
- Only the first `<details>` has the `open` attribute.
- Inside `p.a`, the `<b>` lead sentence is immediately followed by the body text with **no space
  and no separator element**; the CSS makes the `<b>` a block. Preserve exactly — do not insert a
  space or a `<br>`.
- `.faq` carries `box` (the shared reveal/surface class); note there is **no** `body` class here.

All six pairs, verbatim and in order:

**1.** `<summary>` `How does it avoid false alarms?`
`<p class="a"><b>` `It asks two more regions before it tells anyone.` `</b>` `One failed check only makes a monitor suspect. An incident opens when a majority of healthy regions fail. A region that starts failing checks for many unrelated sites is treated as the problem and sits out of the vote.`
(this one is `<details name="faq" open>`)

**2.** `<summary>` `How often does it check, and from where?`
`<b>` `As often as every 30 seconds, from three regions.` `</b>` `Checks go out from Singapore, Frankfurt and Virginia. Each one runs from a single region, and the other two are asked the moment something fails.`

**3.** `<summary>` `How sure is the “likely cause”?` — curly quotes inside the summary
`<b>` `It is the best explanation, shown with its evidence.` `</b>` `That is why it says likely. Every diagnosis comes with what it is based on, so you can check it yourself in seconds.`

**4.** `<summary>` `Can it change production on its own?`
`<b>` `No. Built-in fixes wait for your approval.` `</b>` `Restart, roll back and scale up always sit behind an approve button. Auto-fix webhooks are the one exception, and only because you set them up yourself to run your own scripts.`

**5.** `<summary>` `How is the cost of downtime worked out?`
`<b>` `The hourly value of the service, times the time it was down.` `</b>` `You set the hourly value once per service. $12,000 an hour for 6 min 31 s is $1,303. The cost shows on the alert, on the incident and in the reports.`

**6.** `<summary>` `Can it check services behind a firewall?`
`<b>` `Yes, with the private agent.` `</b>` `A lightweight agent runs inside your network and reports back out. The check then sits in the same list as all your others.`

---

## 5. `#tonight` — the countdown end block

Authoring comment (2478, verbatim):

```
================= FINAL BLOCK: a clock counting down to the visitor's next 3:01 a.m. =================
```

### 5.0 DOM outline — note the wrapper inversion

Unlike every other section, the `.wrap` is **outside** and the section is **inside** it:

```
div.wrap
└── section.end.box#tonight
    ├── div.glow.end-glow[aria-hidden="true"]
    │   └── div.glow-band
    │       └── canvas.mesh
    ├── div.end-in
    │   ├── p.end-now        → text + b#now-time + text
    │   ├── p.sr#clock-sr    (empty)
    │   ├── div.clock#clock[aria-hidden="true"]
    │   ├── h2
    │   ├── p.lede
    │   ├── form.join[data-start][novalidate]
    │   └── p.micro          → text + a[href="#channels"]
    └── div.hz[data-mark=".78"][aria-hidden="true"]
        ├── svg (empty — JS draws into it)
        └── span.hz-note → span + b
```

`#tonight` has **no `data-mark`** and **no `sec` class**; it is `class="end box"`.

### 5.1 Glow / canvas (browser-only)

```html
<div class="glow end-glow" aria-hidden="true"><div class="glow-band"><canvas class="mesh"></canvas></div></div>
```

`canvas.mesh` is drawn by script → must sit in a `"use client"` component with a `ref`.

### 5.2 Intro line and countdown

```html
<p class="end-now">It’s <b id="now-time">late</b> where you are. Your next 3:01 a.m. is in</p>
<p class="sr" id="clock-sr"></p>
<div class="clock" id="clock" aria-hidden="true">
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>hours</small></span><b>:</b>
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>minutes</small></span><b>:</b>
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>seconds</small></span>
</div>
```

- `It’s` uses a curly apostrophe.
- Server-rendered default digit for all six cells is `0`; default `#now-time` text is `late`.
  These are the **SSR-safe placeholders** — the live values depend on the visitor's clock
  (`new Date()`, local midnight arithmetic) and must only be written after mount, or React will
  log a hydration mismatch. **Browser-only.**
- Each digit cell is `<i><span>0</span></i>` — the inner `<span>` is the flipping/rolling glyph;
  keep the two-level nesting, the CSS animation depends on it.
- The `<b>:</b>` separators sit between the `.cg` groups with no whitespace around them in source.
- The three `<small>` labels are `hours`, `minutes`, `seconds`.
- The visible clock is `aria-hidden="true"`; `p.sr#clock-sr` is the accessible equivalent.
  **It has no `aria-live` or `role` in the source** — if an assistive-tech announcement is
  wanted, that is a deliberate addition, not something to copy. UNCLEAR: whether the script adds
  `aria-live` at runtime (script is outside this range).

### 5.3 Headline, lede, form, micro

```html
<h2>If it breaks tonight, you’ll know why.</h2>
<p class="lede">Add your site before you go to bed. The next alert comes with the cause, the cost and the fix.</p>
<form class="join" data-start novalidate>
  <label class="sr" for="url-end">Website or API address</label>
  <div class="join-row">
    <input id="url-end" name="url" type="text" inputmode="url" autocomplete="url"
           autocapitalize="none" spellcheck="false" placeholder="your-site.com"
           aria-describedby="msg-end">
    <button class="btn btn-f" type="submit">Start monitoring</button>
  </div>
  <p class="join-msg" id="msg-end" role="status"></p>
</form>
<p class="micro">Alerts by email, Slack, Discord, WhatsApp, push, SMS and phone call. <a href="#channels">See where they land</a></p>
```

- `you’ll` uses a curly apostrophe.
- `type="text"` (not `type="url"`) with `inputmode="url"` — deliberate, so the browser's native
  URL validation does not fire; `novalidate` on the form reinforces it. Keep both.
- React mapping: `inputMode="url"`, `autoCapitalize="none"`, `spellCheck={false}`,
  `noValidate`, `data-start` stays as-is.
- `p.micro` ends with a link and **no trailing full stop** after `See where they land`.

### 5.4 Halftone line with the "next 03:01" mark

Authoring comment (2502, verbatim):

```
Tonight, still calm: the same halftone line, with a mark where the next 3:01 a.m. will be (script part 11)
```

```html
<div class="hz" data-mark=".78" aria-hidden="true">
  <svg></svg>
  <span class="hz-note"><span>next</span><b>03:01</b></span>
</div>
```

The `<svg>` is **empty in the HTML** — the script generates its contents. `data-mark=".78"` is
the fractional position of the mark along the line (string, leading dot, no zero).

---

## 6. `footer.foot`

```
footer.foot
└── div.wrap
    ├── div.foot-grid
    │   ├── div.foot-brand → a.brand[href="#top"] + p
    │   ├── nav.foot-col[aria-label="Product"]
    │   ├── nav.foot-col[aria-label="Get started"]
    │   └── nav.foot-col[aria-label="Account"]
    └── div.foot-base → span × 3
```

### 6.1 Brand

```html
<div class="foot-brand">
  <a class="brand" href="#top">
    <span class="mark" aria-hidden="true">
      <svg class="mark-u" viewBox="10 4 28 42"><path d="M15 24v8a9 9 0 0 0 18 0v-8"/></svg>
      <svg class="mark-hat" viewBox="10 4 28 42"><path d="M17 14.5 24 8.5l7 6"/></svg>
    </span>
    <span class="word" translate="no">Upcause</span>
  </a>
  <p>Uptime monitoring that tells you why it broke, what it cost, and how to fix it.</p>
</div>
```

Two separate `<svg>` elements (the "u" bowl and the detached hat/chevron) so they can animate
independently; identical `viewBox="10 4 28 42"`. `translate="no"` on the wordmark.

### 6.2 Nav columns — every link and href

Each column is `<nav class="foot-col" aria-label="…">` containing a `<p class="foot-h">` heading
followed by bare `<a>` children (no list).

**`aria-label="Product"`**, heading `Product`:

| text | href |
|---|---|
| `How it works` | `#demo` |
| `Alert channels` | `#channels` |
| `Escalation policies` | `#escalation` |
| `Features` | `#features` |
| `Checks` | `#coverage` |
| `Status pages` | `#status-pages` |
| `Reports and teams` | `#platform` |

Note: "How it works" points at **`#demo`** (the stage inside `#how`), and "Checks" points at
**`#coverage`** — neither label matches its target id.

**`aria-label="Get started"`**, heading `Get started`:

| text | href |
|---|---|
| `Setup in three steps` | `#setup` |
| `API` | `#api` |
| `Questions` | `#faq` |

**`aria-label="Account"`**, heading `Account`:

| text | href | extra |
|---|---|---|
| `Log in` | `/login` | the only non-hash href in the footer → real route / `next/link` |
| `Start monitoring` | `#top` | `data-go` (JS focuses the hero field) |

### 6.3 `div.foot-base` — three `<span>`s, verbatim

1. `© 2026 Upcause`
2. `checkout-api, shop.example.com and every number on this page are sample data.`
3. `Gmail, Slack, Discord, WhatsApp, Telegram, GitHub and Terraform are trademarks of their owners, who do not sponsor or endorse Upcause.`

---

## 7. `.dock` — sticky bottom CTA

```html
<div class="dock" id="dock"><a class="btn btn-f" href="#top" data-go>Start monitoring</a></div>
```

- Sibling of `<main>` and `<footer>`, last element before the `<script>`.
- Single child: an `<a>`, **not** a button. `href="#top"` is the no-JS fallback; `data-go` is the
  JS hook.
- Visibility is script-driven on scroll (and presumably suppressed without `.js` on `<html>`);
  UNCLEAR: the exact state class, it is set in the script below line 2540.
- Copy: `Start monitoring` (same string as the hero and `#tonight` submit buttons).

---

## 8. Implementation gotchas for this range

1. **Client components required:** `#tonight` (clock, `#now-time`, `canvas.mesh`, `.hz` SVG
   drawing, the `data-start` form), `#dock`, `#sp`/`#sp-draft`/`#sp-post`, `#plan`/`#plan-ok`,
   the two `.ubars`, the `data-logo` icon swaps. Everything else in this range is static and can
   stay a server component.
2. **Hydration:** `#now-time` must ship `late` and the clock must ship `0`×6 from the server; only
   update after mount.
3. **Do not promote fake buttons:** `span.btn.fake[aria-hidden="true"]` appears twice (`Edit`,
   `Edit plan`). They must stay non-interactive, non-focusable spans.
4. **Both halves of a state pair ship in the DOM** (`.sp-wait`/`.sp-live`,
   `.draft-go`/`.draft-done`, `.plan-go`/`.plan-done`) and CSS chooses. Do not conditionally
   render them away — the no-JS presentation depends on the default CSS state.
5. **Native accordion:** `<details name="faq">` ×6 with `open` on the first only.
6. **Sprite icons:** every `svg.ic` uses `<use href="#i-…">` against the inline sprite defined
   earlier in the document; the sprite must be rendered once per page, above these sections.
7. **Inline custom property** `--w:71%` and the three other inline styles must survive the port.
8. **Typography:** curly quotes/apostrophes in `“No data.”`, the draft quote, `It’s`, `you’ll`,
   `“likely cause”`, and `©`. Use the literal characters, not entities, and do not let a
   formatter "straighten" them.
9. **`data-mark` means two different things:** section label (`#platform`, `#never`, `#setup`,
   `#faq`) vs. position fraction (`.hz[data-mark=".78"]`).
10. **ID uniqueness:** `url-end` / `msg-end` are the end-block pair; the hero form uses its own
    ids. Keep them distinct and keep `aria-describedby="msg-end"` pointing at the right one.
