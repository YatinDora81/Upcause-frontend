# 53 — Console views: Plans, Acknowledge, Monitors, Incidents

Source of truth: `temp/index-3.html`, script sections **7** (plans + one-tap acknowledge), **8** (Monitors), **9** (Incidents), lines **786–1031**.

Everything below is literal. Copy strings are quoted exactly, including curly quotes (`“ ” ’ …`), the ellipsis character `…`, the multiplication sign `×`, and non-breaking spacing as written in the source.

---

## 0. Contract with helpers defined OUTSIDE this range

These are referenced constantly by sections 7–9 but are **defined elsewhere in the script** (sections 1–6). Do not re-invent them; wire them up from the sibling specs. Inferred signature + observed behaviour is given so this document is usable on its own.

### 0.1 Layout / markup helpers

| Helper | Observed call shape | What it must produce |
| --- | --- | --- |
| `head(title, sub, actions)` | `head("Monitors", "Everything you watch, checked from three regions.", B(...))` | Page header. `title` and `sub` may both contain raw HTML (e.g. `dot()` + escaped name; a run of `tag()`/`chip()`/`<span class="mono">`). `actions` is a right-hand button run; may be `""`. |
| `bare(html, flag)` | `bare("<h1>…</h1>…", true)` | Full-width marketing-ish shell, no console chrome. Second arg `true` on both plans and (implicitly none) — see §1. |
| `card(title, body, aside?)` | `card("Response time", "<div class=\"bb\">…</div>", "<div class=\"row\">…</div>")` | Titled panel. Third arg is an optional header-right slot (used for segmented controls). Body always arrives pre-wrapped in `<div class="bb">` (or `<div class="bb stack">`) by the caller. |
| `kv(rows)` | `kv([[label, valueHtml], …])` | Definition-list style key/value block. Values are raw HTML. |
| `table(cols, rows, empty, hrefFn?)` | see §4.3 | `cols` = `[{ h, f, c?, r? }]`. `h` = header text, `f(row)` = cell HTML, `c` = extra class on the column (`"hide-s"` = hidden at the small breakpoint), `r: 1` = right-aligned / numeric column. `empty` is either a plain string or an `emptyState`-shaped object `{ t, d, a? }`. `hrefFn(row)` makes each row a link. |
| `emptyState({ t, d, a })` | `{ t: title, d: description, a: actionButtonHtml }` | Empty block. |
| `seg(key, options)` | `seg("ms", [["all","All"], …])` | Segmented control bound to `ui[key]`. `options` = `[value, label]` pairs. |
| `opt(options, selected)` | `opt([["all","Every type"], …], ui.mt)` | `<option>` list for a `<select>`. |
| `stat(label, value, sub, tone?)` | `stat("Last 24 hours", pct(...), "uptime")` | Stat tile. 4th arg is a tone class (`"bad"` seen). |
| `tag(state, label?)` | `tag("up", "Your plan")`, `tag(mstat(m))` | Status pill. Label defaults to the state word. |
| `chip(text, icon?)` | `chip("Managed by a file", "code")` | Small chip; 2nd arg is an icon id. |
| `dot(state)` | `dot("down")` | Coloured status dot (`<span class="dot …">`). |
| `B(label, act, opts?)` | `B("New monitor", "new-monitor", { k: "btn-f", i: "plus" })` | Button. `k` = extra button class, `i` = icon, `id`/`x` become `data-id` / `data-x`, the action becomes `data-act`. |
| `form(name, fields, submitLabel, extraHtml)` | see §5 | Dialog form renderer. Field objects documented in §5.1. |
| `fail(formEl, errorsObject)` | `fail(f, e)` / `fail(f, {})` | Paints per-field errors keyed by field name; `_` is the form-level error. `fail(f, {})` clears. |

### 0.2 Formatting / data helpers

`esc`, `cap`, `first(name)` (first word of a name), `pct(ratio, decimals?)`, `every(seconds)` (e.g. `"every 60 s"` — exact wording lives in the earlier spec), `dur(ms)`, `ago(ts)`, `dt(ts, long?)`, `hms(ts)` (HH:MM:SS — the code does `.slice(0, 5)` to get HH:MM), `dayS(ts)`, `hash(str)`, `noise(n)`.

### 0.3 Domain helpers

`now()`, `db` (monitors, incidents, groups, policies, schedules, windows, notifs, pages, monN), `ui` (q, ms, mt, mg, is, evr, creg, range, pendingMon), `mon(id)`, `imon(incident)`, `user(id)`, `mstat(m)`, `istate(i)`, `uptime(m, days)`, `upPct(monitors, from, to)`, `dayBars(monitors)`, `checksOf(m, n)` (newest first), `beats(m, n)` (newest first), `chart(m)`, `causeWords(cause)`, `errWord(check)`, `groupName(id)`, `polOfMon(m)`, `policyOf(incident)`, `stepsFor(policy, severity)`, `describe(target)`, `covers(window, monitor)`, `winNow(window)`, `shiftAt(schedule, t)`, `acknowledge(inc, via)`, `audit(action, id)`, `done(action, id, toastMsg)`, `toast(msg, tone?)`, `ask(message, confirmLabel, cb)`, `openDlg(title, html, isForm)`, `go(hash)`, `render()`, `can(role)`, `need(role)`, `plan()`, `VIEWS.missing()`.

### 0.4 Constants referenced here but defined elsewhere

`PLANS`, `PRICE`, `PLAN_ROWS`, `HOME_URL`, `TYPES` (`TYPES[key] = [longLabel, shortLabel]`), `REGIONS` (`{ sgp: …, fra: …, iad: … }` plus others), `LIGHT` (array of monitor types that are multi-region probed), `WEB` (array of HTTP-ish types), `IVS` (interval options `[seconds, label]`), `REASON` (HTTP status → reason phrase), `VIA` (ack channel → words), `CH_ICON` (channel → icon id), `DAY`, `reduce` (prefers-reduced-motion flag), `dlg` (the `<dialog>` element), `$(sel, root)`.

> UNCLEAR: the exact membership of `LIGHT` and `WEB` is not in lines 786–1031. From usage: `WEB` contains `http` and `keyword` (because `W = "type=http,keyword"` is the same gate used for method/status/headers, and `WEB.includes(type)` drives `spec.method`), and `perf` is handled as web-ish separately (`web = WEB.includes(type) || type === "perf"` in `readMonitor`). `LIGHT` must contain the probed-from-many-regions types; it is **not** `cron`, and it is used as `L = "type=" + LIGHT.join(",")` to gate interval / confirm / slow_ms / regions. Read the real arrays from the constants section before implementing.

---

## 1. View: **Plans** (`#/plans`)

```js
VIEWS.plans = () => bare(`…`, true);
```

Rendered inside `bare(..., true)` — i.e. the marketing shell, **not** the console shell.

### 1.1 Copy, verbatim, in DOM order

1. `<h1>` — **"Three plans. The same checks on all of them."**
2. `<p class="lede">` — **"Every plan confirms a failure from more than one region before anyone is told. The plans differ in how much and how fast."**
3. `planCards("")` — see §1.2.
4. `<p class="micro">` — **"You sign up and log in on the "** + `<a href="${HOME_URL}">`**"homepage"**`</a>` + **". Or "** + `<a href="#/monitors">`**"open the console"**`</a>` + **"."**

### 1.2 `planCards(cur)`

```js
const planCards = (cur) => `<div class="plans">${Object.entries(PLANS).map(([k, p]) =>
  `<section class="pcard box${k === cur ? " cur" : ""}">
     <div>
       <h2>${p.name}</h2>
       ${PRICE[k] ? `<p class="price">${esc(PRICE[k])}<span class="lab"> a month</span></p>` : ""}
     </div>
     ${kv(PLAN_ROWS.map(([l, fn]) => [l, fn(p)]))}
     ${cur
       ? (k === cur ? tag("up", "Your plan")
                    : B("Switch to " + p.name + " (demo)", "set-plan", { id: k }))
       : `<a class="btn ${k === "free" ? "btn-f" : "btn-t"}" href="${HOME_URL}">${k === "free" ? "Start free" : "Start free, upgrade later"}</a>`}
   </section>`).join("")}</div>`;
```

Rules:

- Wrapper `div.plans`; each plan is `section.pcard.box`, plus class **`cur`** when `k === cur` (the current plan).
- Heading is `<h2>{plan.name}</h2>`.
- Price paragraph only when `PRICE[k]` is truthy: `<p class="price">{PRICE[k]}<span class="lab"> a month</span></p>`. Note the **leading space inside the `.lab` span**: `" a month"`.
- Feature rows come from `PLAN_ROWS`, each `[label, fn]`, rendered via `kv()` with `fn(plan)` as the value.
- Footer of the card, three mutually exclusive cases:
  - `cur` empty string (the public `#/plans` page): an anchor `<a class="btn btn-f" href="{HOME_URL}">`**"Start free"**`</a>` for `k === "free"`, otherwise `<a class="btn btn-t" href="{HOME_URL}">`**"Start free, upgrade later"**`</a>`.
  - `cur` set and `k === cur`: `tag("up", "Your plan")` → pill reading **"Your plan"**.
  - `cur` set and `k !== cur`: button **`"Switch to " + p.name + " (demo)"`** → `data-act="set-plan"`, `data-id="{k}"`. (e.g. `"Switch to Pro (demo)"`.) `ACT["set-plan"]` is defined outside this range.

> `planCards` is shared: the billing/settings view calls it with the current plan key. Build it as a reusable component.

---

## 2. View: **Acknowledge** (`#/ack/{incidentId}`)

```js
VIEWS.ack = (r) => { const inc = db.incidents.find((i) => i.id === r.a); return bare(… ); };
```

Route param `r.a` is the incident id. Rendered with `bare(...)` (second arg omitted → falsy, unlike plans). Three mutually exclusive states:

### 2.1 Unknown incident (`!inc`)

- `<h1>` — **"This link is not valid any more."**
- No other content.

### 2.2 Already acknowledged or resolved (`inc.acked || inc.resolved`)

- `<h1>` — **"Acknowledged."**
- `<p class="lede">` — **"Nobody else will be told about this alert."**

### 2.3 Open and unacknowledged

- `<h1>` — **"Acknowledge this alert?"**
- `<p class="lede">` — `{esc(inc.name)}` + `" "` + `{esc(causeWords(inc.cause))}` + **". Nobody else will be told about it."**
  Example rendering: `Shop home did not answer. Nobody else will be told about it.`
- `<div>` containing:
  `<button class="btn btn-f" type="button" data-act="ack" data-id="{inc.id}" data-x="link">`**Acknowledge**`</button>`
  (note `data-x="link"` — this is the ack channel attribution, vs. `"console"` by default.)
- `<p class="micro">` — **"Opening this page changes nothing, because mail scanners open links too. Only the button acknowledges."**

### 2.4 `ACT.ack`

```js
ACT.ack = (el) => {
  const inc = db.incidents.find((i) => i.id === el.dataset.id);
  if (!inc || inc.resolved || inc.acked) return;
  acknowledge(inc, el.dataset.x || "console");
  toast("Acknowledged. The escalation stopped.", "ok");
  render();
};
```

- No-op guard: missing, resolved, or already acked → return silently.
- Toast: **"Acknowledged. The escalation stopped."**, tone `"ok"`.
- Shared with the incident detail page's "Acknowledge" button (which passes no `data-x`, so via = `"console"`).

---

## 3. Shared Monitors pieces

### 3.1 `strip(m)` — the recent-checks sparkbar

```js
const strip = (m) => {
  const n = m.type === "cron" ? 14 : 30,
    cs = m.type === "cron"
      ? beats(m, n).map((b) => (b.none ? "" : b.ok ? "ok" : "bad"))
      : checksOf(m, n).map((c) => (!c.ok ? "bad" : c.total > (m.spec.slow_ms || 1e9) ? "slow" : "ok"));
  return `<span class="strip" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${cs[n - 1 - i] || ""}"></i>`).join("")}</span>`;
};
```

- **14** segments for `cron`, **30** for everything else.
- cron classes: `""` (no beat), `"ok"`, `"bad"`.
- probed classes: `"bad"` if not ok; `"slow"` if `c.total > (m.spec.slow_ms || 1e9)`; else `"ok"`.
- Rendering is **reversed**: `cs` comes newest-first, the loop indexes `cs[n - 1 - i]`, so the leftmost `<i>` is the oldest and the rightmost is the newest. Missing entries render as `class=""`.
- `aria-hidden="true"` on the wrapper — decorative, excluded from the accessibility tree.

### 3.2 `lastLine(m)` — the "Last result" cell

```js
const lastLine = (m) => {
  if (m.paused) return "Paused";
  if (m.type === "cron") { const b = beats(m, 1)[0]; return b.none ? "No check-in yet" : "Checked in " + ago(b.at); }
  if (m.type === "ssl" || m.type === "domain") return m.spec.expiry_days + " days left";
  if (m.type === "perf") return "Largest paint " + (((m.spec.perf || {}).lcp_ms || 0) / 1000).toFixed(1) + " s";
  const c = checksOf(m, 1)[0];
  return c ? (c.ok ? c.total.toLocaleString() + " ms" : errWord(c)) : "No check yet";
};
```

Exact strings: **"Paused"**, **"No check-in yet"**, **"Checked in " + ago(...)**, **`{days} days left`**, **`Largest paint {x.x} s`**, **`{n} ms`**, **"No check yet"**, or `errWord(c)`.

> Browser-only: `Number.prototype.toLocaleString()` is locale-dependent → SSR/CSR mismatch. Pin a locale or render client-side.

### 3.3 `fall(c)` — the DNS/TCP/TLS/first-byte waterfall cell

```js
const fall = (c) => (c.ok
  ? `<span class="fall" title="dns ${c.dns} + tcp ${c.tcp} + tls ${c.tls} + first byte ${c.ttfb} ms">${[c.dns, c.tcp, c.tls, c.ttfb].map((v) => `<i style="width:${((100 * v) / Math.max(c.total, 1)).toFixed(1)}%"></i>`).join("")}</span>`
  : `<span class="lab">${esc(causeWords(c.error))}</span>`);
```

- Tooltip text, verbatim template: **`dns {dns} + tcp {tcp} + tls {tls} + first byte {ttfb} ms`**.
- Four `<i>` bars, each `width` = `(100 * v / max(total,1)).toFixed(1)` + `%` (one decimal place).
- Failed check → just the cause words in a `.lab` span.

### 3.4 `checkinUrl(m)`

```js
const checkinUrl = (m) =>
  `https://app.example.net/checkin/${hash(m.id).toString(16).padStart(8, "0")}-0000-7000-8000-00000000${m.id.slice(2).padStart(4, "0")}/${m.spec.checkin_rev}/${[0, 1, 2, 3].map((k) => hash(m.id + m.spec.checkin_rev + k).toString(16).padStart(8, "0")).join("")}`;
```

Shape: `https://app.example.net/checkin/{8 hex}-0000-7000-8000-00000000{4 chars of id}/{checkin_rev}/{32 hex}`. Deterministic from the monitor id + rev — safe to compute during SSR as long as `hash` is pure.

---

## 4. View: **Monitors list** (`#/monitors`)

`VIEWS.monitors = (r) => (r.a ? monitorDetail(r.a) : monitorsList());`

### 4.1 Page header

```js
head("Monitors",
     "Everything you watch, checked from three regions.",
     can("member") ? B("New monitor", "new-monitor", { k: "btn-f", i: "plus" }) : "")
```

- Title: **"Monitors"**
- Sub-copy: **"Everything you watch, checked from three regions."**
- Action (only for role `member` and above): button **"New monitor"**, class `btn-f`, icon `plus`, `data-act="new-monitor"`.

### 4.2 Summary card (`summary()`), rendered immediately below the header

Markup skeleton:

```html
<section class="box">
  <div class="sum-top">
    <div>
      <p class="sum-s"><span class="dot {tone}"></span>{line}</p>
      <p class="lab">{n} {monitor|monitors}, checked from three regions.{ " " + rest + "." }</p>
    </div>
    <div>
      <p class="sum-u"><span class="lab">Uptime, last 90 days</span><b>{pct(upPct(ms, t - 90*DAY, t), 3)}</b></p>
      <div class="ubars" role="img" aria-label="Uptime of all monitors, day by day, over the last 90 days">{dayBars(ms)}</div>
    </div>
  </div>
  <dl class="sum-f">
    <div><dt>{k}</dt><dd class="{c}">{v}</dd></div> …
  </dl>
</section>
```

**Tone** (class on the dot): `down.length ? "bad" : soft.length ? "warn" : ms.length ? "ok" : ""`, where `soft = [...degraded, ...suspect]`.

**Headline sentence `line`**, exact precedence:

| Condition | Text |
| --- | --- |
| no monitors | **"No monitors yet"** |
| exactly 1 down | `{esc(name)} is down` |
| >1 down | `{n} monitors are down` |
| exactly 1 degraded/suspect | `{esc(name)} needs attention` |
| >1 degraded/suspect | `{n} monitors need attention` |
| otherwise | **"Everything is up"** |

**Second line**: `` `${ms.length} ${ms.length === 1 ? "monitor" : "monitors"}, checked from three regions.` `` then, only if non-empty, `" " + rest + "."` where `rest` is built from `["paused", "pending"]`, keeping only non-zero counts, as `` `${count} ${state}` `` joined with `", "`. Example full line: `12 monitors, checked from three regions. 2 paused, 1 pending.`

**Uptime block**: label **"Uptime, last 90 days"** inside `.lab`, value `<b>` = `pct(upPct(ms, t - 90 * DAY, t), 3)` (3 decimals). The bars container has `role="img"` and `aria-label="Uptime of all monitors, day by day, over the last 90 days"`.

**Six facts** (`dl.sum-f`, in this exact order; `<dd>` gets the tone class only when non-empty):

| # | `<dt>` | `<dd>` HTML | tone class |
| --- | --- | --- | --- |
| 1 | **Up** | `{upCount} <span class="lab">of {total}</span>` | — |
| 2 | **Need attention** | `{down.length + soft.length}` | `"bad"` if any down, else `"warn"` if any soft, else none |
| 3 | **Open incidents** | `<a href="#/incidents">{openCount}</a>` | `"bad"` when `openCount > 0` |
| 4 | **On call now** | `{esc(user(shift.user).name)}` — fallback **"Removed person"** when the user record is gone; **"Nobody"** when there is no shift | — |
| 5 | **Next maintenance** | active window → `Running until {hms(w.to).slice(0,5)}`; upcoming window → `{dayS(w.from)}, {hms(w.from).slice(0,5)}`; none → **"None planned"** | — |
| 6 | **Last incident** | `<a href="#/incidents/{id}">{last.resolved ? ago(last.started) : "Open now"}</a>`; none → **"None yet"** | — |

Window selection: `db.windows.map(winNow).filter(x => x.state !== "ended").sort((a,b) => a.from - b.from)[0]`.
Last incident: `[...db.incidents].sort((a,b) => b.started - a.started)[0]`.
On-call shift: `shiftAt(db.schedules[0], now())`.

### 4.3 Filter bar + table (`section.box > div.bar-t`)

In DOM order inside `.bar-t`:

1. **Search input**
   `<input class="in q" id="mq" type="search" placeholder="Search by name, address or tag" aria-label="Search monitors" value="{esc(ui.q)}" data-in="mq">`
   - Placeholder, verbatim: **"Search by name, address or tag"**
   - `aria-label`, verbatim: **"Search monitors"**
2. **Status segmented control** `seg("ms", …)` — options in order:
   `["all","All"]`, `["problem","Problems"]`, `["up","Up"]`, `["pending","Pending"]`, `["paused","Paused"]`
3. **Type select** `<select class="in sel" aria-label="Type" data-in="set" data-x="mt">` — options: `["all","Every type"]` then every `TYPES` entry as `[key, TYPES[key][1]]` (the **short** label).
4. **Group select** `<select class="in sel" aria-label="Group" data-in="set" data-x="mg">` — options: `["all","Every group"]` then every `db.groups` entry as `[g.id, g.name]`.

Then `<div id="mlist">{monitorRows()}</div>`.

#### Filtering logic (`monitorRows`)

```js
const q = ui.q.trim().toLowerCase();
const list = db.monitors.filter((m) => {
  const s = mstat(m);
  return (ui.ms === "all" || (ui.ms === "problem" ? ["down","degraded","suspect"].includes(s) : s === ui.ms))
      && (ui.mt === "all" || m.type === ui.mt)
      && (ui.mg === "all" || m.group === ui.mg)
      && (!q || (m.name + " " + m.target + " " + m.tags.join(" ")).toLowerCase().includes(q));
});
```

- `"problem"` = `down` **or** `degraded` **or** `suspect`.
- Search matches a single lowercased haystack of `name + " " + target + " " + tags.join(" ")`.

#### First-run empty state (checked BEFORE the filtered empty state)

If `db.monitors.length === 0`:

```js
emptyState({
  t: "No monitors yet",
  d: "Paste an address. A real probe tests it before anything is saved, and that result becomes the first check.",
  a: B("New monitor", "new-monitor", { k: "btn-f", i: "plus" })
})
```

- Title: **"No monitors yet"**
- Description: **"Paste an address. A real probe tests it before anything is saved, and that result becomes the first check."**
- Action: **"New monitor"** (`btn-f`, icon `plus`).
- Note: this is **not** gated on `can("member")` here, unlike the header button.

#### Table columns, in order

| # | Header (verbatim) | Cell content | Column opts |
| --- | --- | --- | --- |
| 1 | **Monitor** | `<span class="nm">{dot(mstat(m))}<span><b>{esc(m.name)}</b><small>{esc(m.target \|\| "waits for check-ins")}</small></span></span>` — fallback sub-line **"waits for check-ins"** | — |
| 2 | **Type** | `chip(TYPES[m.type][1])` (short label) | `hide-s` |
| 3 | **Recent checks** | `strip(m)` (§3.1) | `hide-s` |
| 4 | **Last result** | `esc(lastLine(m))` (§3.2) | `r: 1` |
| 5 | **Uptime, 30 days** | `pct(uptime(m, 30))` | `r: 1`, `hide-s` |
| 6 | **Every** | `every(m.interval)` | `hide-s` |
| 7 | **Status** | `tag(mstat(m))` | — |

Row link: `"#/monitors/" + m.id`.

#### Filtered empty state

```js
{ t: "Nothing matches", d: "No monitor fits these filters.", a: B("Clear filters", "clear-filters") }
```

- Title: **"Nothing matches"**
- Description: **"No monitor fits these filters."**
- Action: **"Clear filters"** (default button class), `data-act="clear-filters"`.

### 4.4 Interactions

| Handler | Behaviour |
| --- | --- |
| `INS.mq` | `ui.q = el.value; $("#mlist").innerHTML = monitorRows();` — **partial re-render only**, deliberately avoiding a full `render()` so the search input keeps focus and caret. In React: keep `q` in local state and re-render only the table body; do **not** remount the input. |
| `ACT["clear-filters"]` | `ui.q = ""; ui.ms = ui.mt = ui.mg = "all"; render();` — full re-render. |
| Type / Group selects | `data-in="set"` + `data-x="mt" \| "mg"` — generic "set `ui[x]` to the control's value" handler (defined outside this range), which does a full re-render. |

---

## 5. Monitor form / dialog (new + edit)

### 5.1 `monitorForm(m, pre = {})`

```js
const e = !!m;
const v = m || { type: "http", interval: Math.max(60, plan().min), regions: ["sgp", "fra", "iad"], spec: {}, tags: [], confirm: 1, group: "", policy: "", ...pre };
const s = v.spec;
const L = "type=" + LIGHT.join(",");     // gate for "light"/multi-region probe types
const W = "type=http,keyword";            // gate for HTTP-shaped types
```

Defaults for a **new** monitor: type `http`, interval `Math.max(60, plan().min)`, regions `["sgp", "fra", "iad"]`, empty spec, no tags, `confirm: 1`, no group, no policy. `pre` overrides any of these (used when pre-filling from elsewhere).

Field descriptor keys used: `n` (name), `l` (label), `t` (control type — absent = text input), `o` (options), `v` (value), `ph` (placeholder), `h` (help text), `show` (conditional-visibility expression `"<fieldName>=<csv of values>"`), `w: "half"` (half-width), `rows` (textarea rows), `attrs` (raw extra attributes).

#### Fields, in exact DOM order

| # | `n` | Label (verbatim) | Control | Options / value | Visible when | Width | Help / placeholder |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `type` | **What to check** | select | every `TYPES` entry as `[key, TYPES[key][0]]` (the **long** label) | **new only** (omitted entirely when editing) | full | — |
| 2 | `name` | **Name** | text | `v.name` | always | full | placeholder **"Shop home"** |
| 3 | `target` | **Address** | text | `v.target` | `type=http,keyword,tcp,icmp,ssl,dns,domain,perf` | full | placeholder **"https://shop.example.com/"**; help when **editing**: **"The address cannot change. A different address is a different monitor, with its own history."**; help when **creating**: **"A URL, host:port or hostname, depending on the type."**; extra attrs when editing: ` readonly` |
| 4 | `interval` | **Check every** | select | `IVS.map(([x, l]) => [x, l + (x < plan().min ? " (needs the pro plan)" : "")])` — suffix verbatim: **" (needs the pro plan)"** | `L` | half | — |
| 5 | `confirm` | **Alert after** | select | `[1, "1 failing round"]`, `[2, "2 failing rounds in a row"]`, `[3, "3 failing rounds in a row"]` | `L` | half | — |
| 6 | `period` | **The job runs every** | select | `[3600,"Hour"]`, `[21600,"6 hours"]`, `[43200,"12 hours"]`, `[86400,"Day"]`, `[604800,"Week"]`; value = `e ? v.interval : 86400` | `type=cron` | half | — |
| 7 | `grace` | **Grace before it counts as silent** | select | `[0,"None"]`, `[300,"5 minutes"]`, `[900,"15 minutes"]`, `[1800,"30 minutes"]`, `[3600,"1 hour"]`; value = `s.grace_s == null ? 1800 : s.grace_s` | `type=cron` | half | — |
| 8 | `keyword` | **Text to look for** | text | `s.keyword` | `type=keyword` | half | — |
| 9 | `keyword_mode` | **It passes when the text is** | select | `["present","Present"]`, `["absent","Absent"]` | `type=keyword` | half | — |
| 10 | `method` | **Method** | select | `GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE` (value = label); default `s.method \|\| "GET"` | `W` | half | — |
| 11 | `expect_status` | **Expected status** | text | `s.expect_status` | `W` | half | placeholder **"200-299"** |
| 12 | `headers` | **Secret headers** | textarea, `rows: 2` | — | `W` | full | placeholder **"Authorization: Bearer …"**; help = (editing **and** there are stored headers ? `"Leave empty to keep the sealed ones (" + esc(s.headers.join(", ")) + "). "` : `""`) + **"Sealed before they are stored. Only a probe can open them."** |
| 13 | `slow_ms` | **Warn when slower than (ms)** | number | `s.slow_ms \|\| ""` | `L` | half | placeholder **"No slow alert"** |
| 14 | `ssl_warn_days` | **Warn this many days before expiry** | number | `s.ssl_warn_days \|\| 14` | `type=ssl` | half | — |
| 15 | `record` | **Record type** | select | `A`, `AAAA`, `CNAME`, `MX`, `TXT`, `NS` (value = label); default `s.record \|\| "A"` | `type=dns` | half | — |
| 16 | `expect` | **Expected values** | text | `(s.expect \|\| []).join(", ")` | `type=dns` | half | placeholder **"Empty: any answer passes"** |
| 17 | `regions` | **Check from** | `checks` (checkbox group) | `Object.entries(REGIONS)` | `L` | full | — |
| 18 | `policy` | **Escalation policy** | select | `["", "The team's default"]` then `db.policies` as `[p.id, p.name]` | always | half | — |
| 19 | `group` | **Group** | select | `["", "No group"]` then `db.groups` as `[g.id, g.name]` | always | half | — |
| 20 | `tags` | **Tags** | text | `v.tags.join(", ")` | always | full | placeholder **"prod, api"** |

Note the apostrophe in option 18 is a plain ASCII `'` in the source: `"The team's default"`.

Submit button label: **"Test and save"** when creating, **"Save changes"** when editing.

Extra hidden inputs appended by the caller:
```html
<input type="hidden" name="id" value="{e ? m.id : ""}">
<!-- edit only: -->
<input type="hidden" name="type" value="{m.type}">
```

Dialog titles: **"New monitor"** (`openDlg("New monitor", monitorForm(null), true)`) and **`"Edit " + esc(m.name)`**.

### 5.2 Validation — `readMonitor(v, old)`

Comment in source: *"the same rules the API applies (400 invalid_field)"*. Error object keys map to field names; `_` is the form-level error.

```js
const hostOK = (h) => !!h && h.length <= 253 && !/[\s/\\?#@]/.test(h) && h.includes(".");
```
A host is OK when: non-empty, at most 253 chars, contains none of whitespace `/` `\` `?` `#` `@`, and contains a `.`.

| Key | Condition | Message (verbatim) |
| --- | --- | --- |
| `name` | `!name \|\| name.length > 100` (name is trimmed) | **"1 to 100 characters."** |
| `target` | create only, web types (`WEB.includes(type) \|\| type === "perf"`): after prefixing `https://` if there is no `http(s)://`, `new URL(target)` throws, or `!hostOK(u.hostname)`, or `u.username` is set | **"An http or https URL, without a password in it."** |
| `target` | create only, `type === "tcp"`: split on `:`; `!hostOK(host)` or port not in 1…65535 | **"host:port, like db.example.com:5432."** |
| `target` | create only, any other non-cron type: `!hostOK(type === "ssl" ? t.split(":")[0] : t)` | **"A hostname, like shop.example.com."** |
| `_` | create only, `db.monitors.length >= plan().monitors` | **`"The " + plan().name + " plan allows " + plan().monitors + " monitors."`** |
| `target` | create only, else-branch of the above: a monitor with the same `type` **and** same normalised `target` already exists | **"This team already watches that address with this type."** |
| `interval` | light type and `interval < plan().min` | **`"The " + plan().name + " plan allows every " + every(plan().min) + " at the fastest."`** |
| `regions` | light type and fewer than 2 regions selected | **"At least two. One region alone cannot open an incident."** |
| `keyword` | `type === "keyword"` and the trimmed keyword is empty | **"The text to look for."** |
| `headers` | any header name contains whitespace, or equals `host` case-insensitively | **"One per line, as Name: value. Host cannot be set."** |

Normalisation performed in the same function:

- Web targets get `https://` prepended when no scheme is present.
- `type === "cron"` → `target = ""`.
- `interval = type === "cron" ? +v.period : light ? +v.interval : 86400`.
- `regions = light ? [].concat(v.regions || []) : type === "cron" ? [] : ["fra"]`.
- `quorum = light ? 2 : 1`; `confirm = +v.confirm || 1`.
- Headers are parsed from the textarea: split on `\n`, take the part before the first `:`, trim, drop empties. Only **names** are kept.
- Tags: `(v.tags || "").split(",").map(x => x.trim().replace(/^#/, "")).filter(Boolean).slice(0, 20)` → leading `#` stripped, max **20** tags.
- Spec assembly (merged over `old.spec` when editing):
  - `WEB` types → `spec.method = v.method || "GET"`, `spec.expect_status = (v.expect_status || "").trim()`, and `spec.headers = headers` when creating **or** when the textarea had content (so an empty textarea on edit keeps the sealed headers).
  - light + truthy `+v.slow_ms` → `spec.slow_ms = +v.slow_ms; spec.slow_for = 3;` otherwise `delete spec.slow_ms`.
  - `keyword` → `spec.keyword` (trimmed), `spec.keyword_mode`.
  - `ssl` → `spec.ssl_warn_days = +v.ssl_warn_days || 14`, `spec.expiry_days = spec.expiry_days || 90`.
  - `dns` → `spec.record`, `spec.expect` = comma-split, trimmed, non-empty.
  - `domain` → `spec.expiry_days = spec.expiry_days || 300`.
  - `perf` → `spec.budget = spec.budget || { lcp_ms: 2500, cls_x1000: 100, tbt_ms: 300 }`, `spec.perf = spec.perf || { lcp_ms: 1900, cls_x1000: 50, tbt_ms: 140, weight_kb: 1200 }`.
  - `cron` → `spec.grace_s = +v.grace`, `spec.checkin_rev = spec.checkin_rev || 1`.

### 5.3 Create flow — `FORMS["new-monitor"]`

1. Validate. On errors: `fail(f, e)` and stop.
2. `fail(f, {})` to clear previous errors.
3. If `type === "cron"` → save immediately (no probe), see §5.5.
4. Otherwise: `region = m.regions[0]`; replace the form-actions area (`$(".fa", f)`) with:
   ```html
   <p class="row"><i class="spin"></i>Testing from {REGIONS[region]}. Nothing is saved yet…</p>
   ```
   Verbatim: **`"Testing from " + REGIONS[region] + ". Nothing is saved yet…"`** (trailing `…` is the ellipsis character).
5. After `reduce ? 0 : 1300` ms (`reduce` = prefers-reduced-motion):
   - `if (!dlg.open) return;` — abandon if the dialog was closed.
   - `bad = /down|fail|\.invalid/i.test(m.target)`.
   - `cause = /\.invalid/i.test(m.target) ? "nxdomain" : WEB.includes(m.type) ? "http_503" : "timeout"`.
   - Not bad → `saveMonitor(m, region, false)`.
   - Bad → stash `ui.pendingMon = m` and replace the actions area with:
     ```html
     <div class="note bad" style="flex:1 1 100%">
       <b>The first check failed from {REGIONS[region]}: {esc(causeWords(cause))}.</b>
       Nothing was saved. Fix the address, or save it anyway. It is then checked on schedule and cannot page anyone until it has passed once.
     </div>
     <button class="btn btn-f" type="submit">Test again</button>
     <button class="btn btn-t" type="button" data-act="save-anyway">Save anyway</button>
     <button class="btn btn-t" type="button" data-act="close">Cancel</button>
     ```
     Bold sentence verbatim: **`"The first check failed from {region}: {cause words}."`**
     Rest verbatim: **"Nothing was saved. Fix the address, or save it anyway. It is then checked on schedule and cannot page anyone until it has passed once."**
     Buttons: **"Test again"** (submit, re-runs the whole flow), **"Save anyway"** (`data-act="save-anyway"`), **"Cancel"** (`data-act="close"`).
6. `ACT["save-anyway"]` → `const m = ui.pendingMon; ui.pendingMon = null; if (m) saveMonitor(m, "", true);`

> Browser-only: `setTimeout`, `dlg.open`, direct `innerHTML` writes into the live form. In React this is a `useState` machine: `idle → testing → failed`, with the timer in an effect and cleanup on dialog close.

### 5.4 `addMonitor(m, firstRegion, failed)`

Source comment: *"POST /v1/monitors: the row, its secret, the audit row and the first check, together"*.

```js
const t = now(), id = "m_" + ++db.monN;
db.monitors.unshift({
  id, timeout: 10, paused: false, managed: "console", key: "",
  base: { sgp: 184, fra: 171, iad: 203 },
  created: t - 1000, version: 1, since: t,
  ...m,
  status: firstRegion ? "up" : "pending",
  outages: failed ? [{ from: t - 1000, to: Infinity, cause: "http_503", sev: "critical" }] : [],
  first: firstRegion ? { at: t, region: firstRegion, ok: true, error: "", code: WEB.includes(m.type) ? 200 : 0, total: 184, dns: 12, tcp: 31, tls: 48, ttfb: 93, kind: "test" } : null
});
audit("monitor.create", id);
```

New monitors are **prepended** (`unshift`). Default `timeout: 10`, `managed: "console"`, `version: 1`.

### 5.5 `saveMonitor(m, firstRegion, failed)` — toasts, verbatim

| Case | Toast | Tone |
| --- | --- | --- |
| probe passed | **`"Saved as up. First check passed from " + REGIONS[firstRegion] + " in 184 ms: dns 12 + tcp 31 + tls 48 + first byte 93."`** | `"ok"` |
| `type === "cron"` | **"Saved. It turns up with its first check-in."** | `""` |
| saved anyway / pending | **"Saved as pending. Nobody is paged until it has passed once."** | `""` |

Then `go("#/monitors/" + id)`.

### 5.6 Edit flow — `FORMS["edit-monitor"]`

Source comment: *"PATCH /v1/monitors/{id} with If-Match"*.

```js
const old = mon(v.id), { e, m } = readMonitor({ ...v, target: old.target }, old);
if (Object.keys(e).length) return fail(f, e);
Object.assign(old, m, { target: old.target, version: old.version + 1 });
done("monitor.update", old.id, "Saved. Version " + old.version + ".");
```

- The target is force-restored from the existing record — it can never change.
- `version` is incremented **before** the message is built, so the toast shows the **new** version: **`"Saved. Version {newVersion}."`**

### 5.7 Guards and other actions

| Action | Guard / dialog | Copy |
| --- | --- | --- |
| `ACT["new-monitor"]` | `need("member") && openDlg("New monitor", monitorForm(null), true)` | dialog title **"New monitor"** |
| `ACT["edit-monitor"]` | `need("member")`; if `m.managed === "code"` → `byFile()` | dialog title **`"Edit " + esc(m.name)`** |
| `byFile()` | — | toast **"Managed by a file. Change the file and apply it."**, tone `"warn"` |
| `ACT.pause` | `need("member")`; `managed === "code"` → `byFile()`; else `setPaused(m, !m.paused)` then `render()` | see below |
| `ACT["del-monitor"]` | `need("member")`; `managed === "code"` → `byFile()`; else `ask(...)` | confirm message **`"Delete " + esc(m.name) + "? Its checks stop. Its incident history stays."`**, confirm label **"Delete monitor"**; on confirm: close open incidents quietly, remove the monitor, `audit("monitor.delete", id)`, toast **"Deleted."**, `go("#/monitors")` |
| `ACT.rotate` | `ask(...)` | confirm message **"Rotate the check-in address? The old one stops working at once."**, confirm label **"Rotate"**; on confirm `m.spec.checkin_rev++` then `done("monitor.rotate_checkin", m.id, "New address ready. Update your job.")` → toast **"New address ready. Update your job."** |

`setPaused(m, p)` (source comment: *"PATCH /v1/monitors/{id} {paused}. It starts again from pending."*):

- Sets `paused = p`, `status = "pending"`, `since = t`, `version++`.
- Resolves every open incident for this monitor with `resolved = t` and `quiet = true`.
- Closes any live outage (`o.live && o.to === Infinity` → `o.to = t`).
- `audit("monitor.update", m.id)`.
- **On resume only**: after **2500 ms**, if still not paused, still `pending`, and no open-ended outage, flip `status = "up"`, `since = now()`, `render()`.
- Toast: paused → **`m.name + " is paused."`**; resumed → **`m.name + " resumed. It turns up with its first passing check."`** (no tone argument).

> Browser-only: the 2500 ms resume timer.

---

## 6. View: **Monitor detail** (`#/monitors/{id}`)

`monitorDetail(id)`; unknown id → `VIEWS.missing()`.

Derived values:

```js
const s = mstat(m);
const open = db.incidents.find((i) => i.monitor === id && !i.resolved);
const probed = m.type !== "cron";
const fast = LIGHT.includes(m.type);
const needN = Math.max(m.quorum, Math.floor(m.regions.length / 2) + 1);
const w = db.windows.filter((x) => covers(x, m)).map(winNow).filter((x) => x.state !== "ended").sort((a, b) => a.from - b.from)[0];
const lastBy = {};  // first (newest) check per region, from checksOf(m, 12)
const incs = db.incidents.filter((i) => i.monitor === id).slice(0, 5);
```

### 6.1 Page header

- **Title**: `dot(mstat(m)) + " " + esc(m.name)` — the status dot is part of the title string.
- **Sub-line** (concatenated, no separators beyond the markup):
  1. `tag(mstat(m))`
  2. `chip(TYPES[m.type][0])` — the **long** type label
  3. `<span class="mono">{esc(m.target)}</span>` — only when `m.target` is set
  4. `chip(groupName(m.group))` — only when grouped
  5. `chip("#" + tag)` for every tag, in order
  6. `chip("Managed by a file", "code")` — only when `m.managed === "code"`; label verbatim **"Managed by a file"**, icon `code`
- **Actions** (only when `can("member")`, in this order):
  - `B(m.paused ? "Resume" : "Pause", "pause", { id })` → label **"Resume"** or **"Pause"**
  - `B("Edit", "edit-monitor", { id })` → **"Edit"**
  - `B("Delete", "del-monitor", { id, k: "btn-d" })` → **"Delete"**, destructive class `btn-d`

### 6.2 Open-incident banner (only when an unresolved incident exists)

```html
<a class="alertb {open.severity === "warning" ? "warn" : ""}" href="#/incidents/{open.id}">
  <span>{tag(istate(open))}<b>{open.id}</b>{esc(m.name)} {esc(causeWords(open.cause))}. Open for <span data-since="{open.started}"></span>.</span>
  <span class="lab">Open the incident</span>
</a>
```

Verbatim: `{monitor name} {cause words}. Open for {live duration}.` and the right-hand label **"Open the incident"**.
`data-since` is a **live ticking duration** — a global ticker elsewhere in the script fills these in. Browser-only.

### 6.3 Pending note

When `m.status === "pending" && !m.paused`:

```html
<p class="note">This monitor has never passed a check. It is checked on schedule and cannot page anyone until it passes once.</p>
```

Verbatim: **"This monitor has never passed a check. It is checked on schedule and cannot page anyone until it passes once."**

### 6.4 Uptime stats row

```html
<div class="stats">…</div>
```
Four tiles from `[1, 7, 30, 90]`:

| Label (verbatim) | Value | Sub |
| --- | --- | --- |
| **Last 24 hours** | `pct(uptime(m, 1), 3)` | **uptime** |
| **Last 7 days** | `pct(uptime(m, 7), 3)` | **uptime** |
| **Last 30 days** | `pct(uptime(m, 30), 3)` | **uptime** |
| **Last 90 days** | `pct(uptime(m, 90), 3)` | **uptime** |

(Label template: `d === 1 ? "Last 24 hours" : "Last " + d + " days"`.)

### 6.5 Two-column body (`div.cols`)

#### Left column (`div.stack`)

**(a) Card "Response time"** — only when `fast`:
`card("Response time", '<div class="bb">' + chart(m) + '</div>', aside)` where the aside is
```html
<div class="row">
  {seg("creg", [["all","All"], ...m.regions.map(r => [r, r])])}
  {seg("range", [["6h","6 h"], ["24h","24 h"], ["7d","7 d"], ["30d","30 d"]])}
</div>
```
Region segment options: **"All"** then one option per region using the raw region code as both value and label (`sgp`, `fra`, `iad`, …).
Range segment options, verbatim labels (note the space before the unit): **"6 h"**, **"24 h"**, **"7 d"**, **"30 d"** with values `6h`, `24h`, `7d`, `30d`.

**(b) Card "Recent checks"** — only when `probed` (i.e. not cron). Table over `checksOf(m, 12)`:

| # | Header (verbatim) | Cell | Opts |
| --- | --- | --- | --- |
| 1 | **When** | `<span class="mono">{hms(c.at)}</span> <span class="lab">{ago(c.at)}</span>` | — |
| 2 | **From** | `<span class="mono">{c.region}</span>` | — |
| 3 | **Kind** | `c.kind` (raw) | `hide-s` |
| 4 | **Result** | ok → `<span class="ok">{c.code \|\| "ok"}</span>`; fail → `<b class="bad">{esc(errWord(c))}</b>` | — |
| 5 | **Total** | `c.total.toLocaleString() + " ms"` | `r: 1` |
| 6 | **DNS, TCP, TLS, first byte** | `fall(c)` (§3.3) | `hide-s` |

Empty-state string: `m.paused ? "Paused. No checks are running." : "No checks yet. The first one runs at its next slot."`
Verbatim: **"Paused. No checks are running."** / **"No checks yet. The first one runs at its next slot."**

**(c) `typeCard(m)`** — see §6.7. Returns `""` for types with no rows (e.g. `tcp`, `icmp`).

#### Right column (`div.stack`)

**(d) Card "Checked from"** — only when `fast`:
```html
<div class="bb">
  <!-- one per region, in m.regions order -->
  <div class="rg">
    <span class="mono">{regionCode}</span>
    <span>{REGIONS[regionCode]}</span>
    <span class="mono {c ? (c.ok ? "ok" : "bad") : ""}">{cellText}</span>
  </div>
  …
  <p class="note" style="margin-top:12px">One region runs each check. When it fails, the others test the same target at once.</p>
</div>
```
`cellText`: no check for that region → **"no result yet"**; ok → `` `${c.code || "ok"}, ${c.total.toLocaleString()} ms` `` (e.g. `200, 184 ms`); failed → `esc(errWord(c))`.
Note copy verbatim: **"One region runs each check. When it fails, the others test the same target at once."**

**(e) Card "How it is judged"** — `kv(rules)`. Rules array (falsy entries filtered out), in order:

| Row label | Value | Present when |
| --- | --- | --- |
| **Checked every** | `every(m.interval)` + (probed ? `""` : `", grace " + every(m.spec.grace_s \|\| 0)`) | always |
| **Timeout** | `m.timeout + " s"` | `probed` |
| **Agreement needed** | `needN + " healthy regions"` | `fast` |
| **Alert after** | `m.confirm + (m.confirm === 1 ? " failing round" : " failing rounds in a row")` | `fast` |
| **Slow alert** | `"Above " + m.spec.slow_ms.toLocaleString() + " ms on " + (m.spec.slow_for \|\| 3) + " checks in a row"` | `m.spec.slow_ms` set |
| **Early warning** | **"1.5 × its usual p95 on 5 of 6 checks"** (multiplication sign `×`) | `m.spec.early_warning` set |
| **Escalation policy** | `<a href="#/on-call/policies">{esc(polOfMon(m).name)}</a>` | always |
| **Maintenance** | active window → `"In a window until " + dt(w.to)`; upcoming → `"Next window " + dt(w.from)`; none → **"None planned"** | always |

**(f) Card "Incidents"** — table over the latest 5 incidents for this monitor:

| # | Header (verbatim) | Cell | Opts |
| --- | --- | --- | --- |
| 1 | **Incident** | `<span class="nm">{dot(i.resolved ? "up" : i.severity === "warning" ? "degraded" : "down")}<span><b>{i.id}</b><small>{esc(cap(causeWords(i.cause)))}</small></span></span>` | — |
| 2 | **Started** | `dt(i.started)` | — |
| 3 | **Lasted** | `i.resolved ? dur(i.resolved - i.started) : "open"` — literal lowercase **"open"** | `r: 1` |

Empty-state string: **"No incident so far."** Row link: `"#/incidents/" + i.id`.

### 6.6 Layout nesting (exact)

```html
<div class="cols">
  <div class="stack"> (a) (b) (c) </div>
  <div class="stack"> (d) (e) (f) </div>
</div>
```

### 6.7 `typeCard(m)` — per-type detail card

Card title is `TYPES[m.type][0]` (the long label) for every type except `cron`, which uses the literal title **"Check-ins"**.

**cron → card("Check-ins", …)**
```html
<div class="bb stack">
  <ol class="beats">
    <!-- beats(m, 6).reverse() : oldest → newest -->
    <li class="{x.none ? "due" : x.ok ? "" : "miss"}">{new Date(x.at).toLocaleDateString([], { weekday: "short" })}</li>
    …
    <li class="due">next</li>
  </ol>
  <div>
    <span class="lab">Your job calls this address when it finishes. Add /fail to report a failure.</span>
    <p class="copy"><code>{checkinUrl(m)}</code>{B("Copy", "copy", { x: url, i: "copy" })}{B("Rotate", "rotate", { id: m.id })}</p>
  </div>
  <pre class="ev">curl -fsS {checkinUrl(m)}</pre>
</div>
```
- Beat `<li>` classes: `"due"` (no beat yet), `""` (ok), `"miss"` (failed). The trailing literal `<li class="due">next</li>` — text **"next"**, lowercase.
- Help copy verbatim: **"Your job calls this address when it finishes. Add /fail to report a failure."**
- Buttons: **"Copy"** (`data-act="copy"`, `data-x={url}`, icon `copy`) and **"Rotate"** (`data-act="rotate"`, `data-id={m.id}`).
- Code sample verbatim: **`curl -fsS {url}`**
- Browser-only: `new Date(...).toLocaleDateString([], { weekday: "short" })` — locale-dependent weekday abbreviation; and `ACT.copy` presumably uses the clipboard API.

**ssl** rows: `["Chain", "Valid to a public root"]`, `["Hostname", "Matches"]`, `["Expires in", s.expiry_days + " days"]`, `["Warns at", s.ssl_warn_days + " days"]`

**domain** rows: `["Registration expires in", s.expiry_days + " days"]`, `["Warns at", "30, 14 and 7 days"]`, `["Asked", "Once a day"]`

**dns** rows: `["Record", esc(s.record || "A")]`, `["Expected", esc((s.expect || []).join(", ") || "Any answer")]`, `["Last answer", esc((s.expect || []).join(", ") || "203.0.113.10")]`

**perf** rows:
- `["Largest paint", `{p.lcp_ms} ms <span class="lab">budget {b.lcp_ms}</span>`]`
- `["Layout shift", `{(p.cls_x1000/1000).toFixed(2)} <span class="lab">budget {(b.cls_x1000/1000).toFixed(2)}</span>`]`
- `["Blocking time", `{p.tbt_ms} ms <span class="lab">budget {b.tbt_ms}</span>`]`
- `["Page weight", p.weight_kb + " KB"]`

**keyword** rows: `["Looks for", "“" + esc(s.keyword) + "”"]` (curly double quotes), `["Passes when it is", s.keyword_mode === "absent" ? "Absent" : "Present"]`, `["Reads", "The first 1 MiB of the page"]`

**http** rows:
- `["Request", `<span class="mono">{esc(s.method || "GET")}</span>`]`
- `["Expects status", esc(s.expect_status || "200 to 399")]` — fallback verbatim **"200 to 399"**
- one `["Assert", `<span class="mono">{esc(a.path || a.source)} {a.op} {esc(a.value || "")}</span>`]` row per entry in `s.asserts`
- `["Secret headers", headers.length ? esc(headers.join(", ")) + ` <span class="lab">sealed</span>` : "None"]` — the word **"sealed"** in a `.lab` span, or **"None"**

Any other type (`tcp`, `icmp`, …) → `rows.length === 0` → the card is omitted entirely.

---

## 7. View: **Incidents list** (`#/incidents`)

`VIEWS.incidents = (r) => (r.a ? incidentDetail(r.a) : incidentsList());`

### 7.1 Derived values

```js
const t = now();
const open  = db.incidents.filter((i) => !i.resolved);
const wait  = open.filter((i) => !i.acked).length;
const month = db.incidents.filter((i) => !i.quiet && i.started > t - 30 * DAY);
const acks  = month.filter((i) => i.acked).map((i) => i.acked - i.detected).sort((a, b) => a - b);
const list  = db.incidents.filter((i) => ui.is === "all" || istate(i) === ui.is)
                          .sort((a, b) => !!a.resolved - !!b.resolved || b.started - a.started);
const last  = db.incidents[0];
```
Sort: **unresolved first**, then newest `started` first.

### 7.2 Page header

`head("Incidents", open.length ? open.length + " open right now." : "Nothing is open. All quiet.")`

- Title: **"Incidents"**
- Sub-copy: **`{n} open right now.`** when something is open, otherwise **"Nothing is open. All quiet."**
- **No header action.**

### 7.3 Stats row (`div.stats`) — four tiles, in order

| Label (verbatim) | Value | Sub (verbatim) | Tone |
| --- | --- | --- | --- |
| **Waiting for an answer** | `wait` | **"open, nobody has acknowledged"** | `"bad"` when `wait > 0`, else `""` |
| **Acknowledged** | `open.length - wait` | **"open, someone is on it"** | — |
| **Last 30 days** | `month.length` | `` `${criticalCount} critical` `` | — |
| **Median time to acknowledge** | `acks.length ? dur(acks[Math.floor(acks.length / 2)]) : "—"` (em dash) | **"last 30 days"** | — |

Median uses the upper-middle element (`floor(len/2)`), not a true average of two middles.

### 7.4 Filter bar (`section.box > div.bar-t`)

1. `seg("is", …)` — options in order: `["all","All"]`, `["open","Open"]`, `["acknowledged","Acknowledged"]`, `["resolved","Resolved"]`
2. `<span class="lab">`**One outage is one incident. Related incidents share one alert.**`</span>`

### 7.5 Table columns, in order

| # | Header (verbatim) | Cell | Opts |
| --- | --- | --- | --- |
| 1 | **Incident** | `<span class="nm">{dot(i.resolved ? "up" : i.severity === "warning" ? "degraded" : "down")}<span><b>{esc(i.name)}</b><small>{i.id}{n > 1 ? ", one alert with " + (n - 1) + " more" : ""}</small></span></span>` where `n` = number of incidents sharing `i.group` | — |
| 2 | **What failed** | `esc(cap(causeWords(i.cause)))` | — |
| 3 | **Severity** | `chip(cap(i.severity))` | `hide-s` |
| 4 | **Started** | `dt(i.started)` | `hide-s` |
| 5 | **Lasted** | resolved → `dur(i.resolved - i.started)`; open → `<span data-since="{i.started}"></span>` (live ticker) | `r: 1` |
| 6 | **State** | `tag(istate(i))` | — |

Grouped-alert sub-line verbatim: **`", one alert with " + (n - 1) + " more"`** (e.g. `inc_12, one alert with 2 more`).
Row link: `"#/incidents/" + i.id`.

### 7.6 Empty state

```js
{ t: ui.is === "open" ? "Nothing is open" : "No incidents here",
  d: last ? "The last incident started " + ago(last.started) + "." 
          : "When a majority of healthy regions agree that something is down, it shows up here." }
```
- Title: **"Nothing is open"** when the `open` filter is active, otherwise **"No incidents here"**.
- Description: **`"The last incident started " + ago(...) + "."`** if any incident has ever existed, otherwise **"When a majority of healthy regions agree that something is down, it shows up here."**
- No action button.

---

## 8. View: **Incident detail** (`#/incidents/{id}`)

`incidentDetail(id)`; unknown id → `VIEWS.missing()`.

### 8.1 Derived values

```js
const m = imon(inc), st = istate(inc);
const grp  = db.incidents.filter((i) => i.group === inc.group);
const lead = grp.find((i) => i.lead) || inc;
const pol  = policyOf(lead);
const warnS = inc.severity === "warning";
const ns   = db.notifs.filter((n) => n.grp === inc.group).sort((a, b) => a.at - b.at);
const down = ns.filter((n) => n.kind === "down");
const cur  = down.reduce((mx, n) => Math.max(mx, n.step), -1);   // highest step reached
const regs = Object.keys(inc.votes), failed = regs.filter((r) => inc.votes[r] !== "ok");
const who  = inc.ack_by ? first((user(inc.ack_by) || {}).name) : "";
const steps = stepsFor(pol, inc.severity);
const page = db.pages[0];
```

### 8.2 Page header

- **Title**: `dot(inc.resolved ? "up" : warnS ? "degraded" : "down") + " " + esc(m.name) + " " + esc(causeWords(inc.cause))` — e.g. `● Shop home did not answer`.
- **Sub-line**, concatenated in order:
  1. `tag(istate(inc))`
  2. `chip(cap(inc.severity))` — e.g. "Critical", "Warning"
  3. `<span class="mono">{inc.id}</span>`
  4. `m.gone ? chip("Monitor deleted") : <a href="#/monitors/{m.id}">Open the monitor</a>` — chip label verbatim **"Monitor deleted"**, link text verbatim **"Open the monitor"**
- **Actions**:
  - When `istate(inc) === "open"` **and** `can("member")`: `B("Acknowledge", "ack", { id: inc.id, k: "btn-f", i: "check" })` → **"Acknowledge"**, class `btn-f`, icon `check`. (No `data-x`, so the ack channel is `"console"`.)
  - When `db.pages[0]` exists **and** `can("member")`: `B("Post a status update", "new-update", { id: page.id, x: inc.id })` → **"Post a status update"**, `data-id` = the status page id, `data-x` = the incident id.

### 8.3 Left column (`div.cols > div.stack`)

**(a) Card "Checked from"**

With region votes:
```html
<div class="bb">
  <div class="rg">
    <span class="mono">{r}</span>
    <span>{REGIONS[r]}</span>
    <span class="mono {vote === "ok" ? "ok" : "bad"}">{vote === "ok" ? "ok" : (/^http_/.test(vote) ? "HTTP " + vote.slice(5) : vote)}</span>
  </div> …
  <p class="note" style="margin-top:12px">{failed.length} of {regs.length} regions failed. {Math.max(2, Math.floor(regs.length / 2) + 1)} had to agree before anyone was told.</p>
</div>
```
Note copy verbatim: **`"{x} of {y} regions failed. {z} had to agree before anyone was told."`**
Vote display: `ok` stays lowercase **"ok"**; `http_503` becomes **"HTTP 503"**; anything else prints raw.

With no votes (`regs.length === 0`), a single `<p class="lab">` with:
- `inc.cause === "no_checkin"` → **"No check-in arrived within the period plus the grace."**
- `inc.cause === "slow"` → **"Above the slow limit on 3 checks in a row, each from a different region."**
- otherwise → `cap(causeWords(inc.cause)) + "."`

**(b) Card "What the probes saw"** → `evidenceHTML(inc, m)`, see §8.6.

**(c) Card "Timeline"**
```html
<div class="bb"><ol class="tline">
  <li class="{e.c}"><time>{hms(e.at)}</time><div><b>{esc(e.t)}</b><span class="lab">{esc(e.l)}</span></div></li> …
</ol></div>
```
Events, built then sorted ascending by `at`:

| Order built | `c` class | Title `t` | Label `l` |
| --- | --- | --- | --- |
| 1 | `bad` | warning → **"First slow check"**; `no_checkin` → **"A check-in was due and did not arrive"**; else **"First failed check"** + (first region exists ? `" from " + REGIONS[regs[0]]` : `""`) | `""` |
| 2 | `bad` | warning → **"Warning opened"**; else **"Incident opened"** | regions present → `` `${failed.length} of ${regs.length} regions agree` ``; else `cap(causeWords(inc.cause))` |
| 3…n | `quiet` | one per `kind + step` group of notifications: `up` → **"Recovery notice sent"**; else `(warnS ? "Warning route" : "Step " + step) + ": " + sentCount + " notifications sent"` where `sentCount` counts only `n.status === "sent"` | `cap(uniqueChannels.join(", "))` + (`up` ? **". Nobody is phoned to hear it is over."** : `""`) |
| ack | `late` | **"Acknowledged"** + (`who ? " by " + who : ""`) (`who` = first name only) | `cap(VIA[inc.ack_via] \|\| "") + ". Nothing after this is sent."` |
| resolve | `""` | `inc.quiet ? "Closed quietly" : "Resolved"` | `inc.quiet ? "The monitor was paused or deleted" : "Down for " + dur(inc.resolved - inc.started)` |

Verbatim strings to preserve: **"Recovery notice sent"**, **". Nobody is phoned to hear it is over."**, **". Nothing after this is sent."**, **"Closed quietly"**, **"Resolved"**, **"The monitor was paused or deleted"**, **`"Down for " + dur(...)`**.

### 8.4 Right column (`div.stack`)

**(d) Card "Facts"** — `kv([...])`, rows in order:

| Label | Value |
| --- | --- |
| **Started** | `dt(inc.started, 1)` |
| **Detected** | `{dt(inc.detected, 1)} <span class="lab">after {dur(inc.detected - inc.started)}</span>` |
| **Acknowledged** | acked → `{dt(inc.acked, 1)} <span class="lab">after {dur(inc.acked - inc.detected)}</span>`; else **"Not yet"** |
| **Resolved** | resolved → `dt(inc.resolved, 1)`; else **"Not yet"** |
| **Lasted** / **Open for** | label is **"Lasted"** when resolved, **"Open for"** when open. Value: `dur(inc.resolved - inc.started)` or `<span data-since="{inc.started}"></span>` (live ticker) |

**(e) Card `"Escalation: " + esc(pol.name)`**
```html
<div class="bb stack">
  <ol class="esc">{escal or fallback}</ol>
  {st === "open" ? `<a class="lab" href="#/ack/${inc.id}">See the one-tap page that the link in a message opens</a>` : ""}
</div>
```
- Fallback when the policy has no steps for this severity: `<li class="lab">This policy tells nobody about {inc.severity} incidents.</li>` — verbatim template **`"This policy tells nobody about {severity} incidents."`** (severity is lowercase here, un-capitalised).
- Link text verbatim: **"See the one-tap page that the link in a message opens"** → `#/ack/{inc.id}`.

Each escalation step `<li>`:
```html
<li class="tile {cls}">
  <p class="row sb"><b>{warnS ? "Warning route" : "Step " + no}</b><span class="lab">{i ? "after " + every(steps[i-1].wait) + " of silence" : "at once"}</span></p>
  <p>{esc(cap(names))}</p>
  {sent.length ? `<p class="row">{unique channels as chip(cap(channel), CH_ICON[channel])}</p>` : ""}
  <p class="lab st">{line}</p>
</li>
```
- `no = warnS ? 0 : i + 1`.
- Timing label: first step → **"at once"**; later steps → **`"after " + every(steps[i-1].wait) + " of silence"`**.
- `names`: if notifications were sent, the unique recipient display names (`first(user(n.user).name)` or `n.hint`) joined with **`", "`**; otherwise the step's configured targets `s.targets.map(describe).join("; ")` — joined with **`"; "`**. Then `cap()`-ed.
- Status line `line` + class `cls`, exact precedence:

| Condition | `cls` | `line` |
| --- | --- | --- |
| notifications sent, and `no === cur`, and `lead.acked` | `hit` | **`"Acknowledged at " + hms(lead.acked) + "."`** |
| notifications sent, and `no === cur`, and `!lead.resolved` | `ring` | **"Waiting for an answer…"** |
| notifications sent, `no === cur` otherwise | `done` | **`"Told at " + hms(sent[0].at) + "."`** |
| notifications sent, `no !== cur` | `done` | **`"Told at " + hms(sent[0].at) + ". No answer."`** |
| nothing sent, but lead is acked or resolved | `off` | **"Never ran."** |
| nothing sent, and `i === lead.step + 1` | `idle` | **`Runs in <b data-until="{lead.stepAt + steps[lead.step].wait * 1000}"></b> unless someone acknowledges.`** |
| otherwise | `idle` | **"Not reached yet."** |

`data-until` is a **live countdown**, filled by the global ticker. Browser-only.

**(f) Card `"One alert, " + grp.length + " monitors"`** — only when `grp.length > 1`:
```html
<div class="bb">
  <div class="rg" style="grid-template-columns:minmax(0,1fr) auto">
    <a href="#/incidents/{i.id}">{esc(i.name)}</a>{tag(istate(i))}
  </div> …
  <p class="note" style="margin-top:12px">They opened within 5 minutes in the same group, so there is one escalation, and one acknowledgement covers them all.</p>
</div>
```
Title template verbatim: **`"One alert, {n} monitors"`**. Note copy verbatim: **"They opened within 5 minutes in the same group, so there is one escalation, and one acknowledgement covers them all."**

### 8.5 Full-width card "Who was told" (AFTER the closing `</div>` of `.cols`)

`card("Who was told", table([...], ns, "Nobody has been told yet."))`

| # | Header (verbatim) | Cell | Opts |
| --- | --- | --- | --- |
| 1 | **When** | `<span class="mono">{hms(n.at)}</span>` | — |
| 2 | **Who** | `<b>{esc(n.user ? user(n.user)?.name \|\| "Removed person" : n.hint)}</b>` + (`n.user` ? ` <span class="lab">{esc(n.hint)}</span>` : `""`) — fallback name **"Removed person"** | — |
| 3 | **How** | `chip(cap(n.channel), CH_ICON[n.channel])` + (`n.provider` ? ` <span class="lab">{n.provider}</span>` : `""`) | — |
| 4 | **About** | `n.kind === "up" ? "The recovery" : "The outage"` | `hide-s` |
| 5 | **Step** | `n.kind === "up" ? "" : (n.step \|\| "warning")` — literal lowercase **"warning"** when step is 0/falsy | `hide-s` |
| 6 | **Outcome** | sent → `<span class="ok">Accepted</span> <span class="lab">in {((n.sent_at - n.at)/1000).toFixed(1)} s</span>`; else → `<b>{cap(n.status)}{n.reason ? ": " + n.reason : ""}</b>` | — |

Verbatim: **"The recovery"**, **"The outage"**, **"Accepted"**, **`"in {x.x} s"`**, and the empty state **"Nobody has been told yet."**

### 8.6 `evidenceHTML(inc, m)` — "What the probes saw"

**No failed region** (`failed.length === 0`):
```html
<p class="lab">Evidence is kept for failed checks only. {inc.cause === "no_checkin" ? "This incident is about silence, so no request was made." : "No check failed here. The site answered, slowly."}</p>
```
Verbatim: **"Evidence is kept for failed checks only. "** then **"This incident is about silence, so no request was made."** or **"No check failed here. The site answered, slowly."**

**Otherwise**:
```js
const r = (ui.evr = failed.includes(ui.evr) ? ui.evr : failed[0]);   // ⚠ state mutation inside render
const err = inc.votes[r];
const code = /^http_/.test(err) ? +err.slice(5) : 0;
const why = REASON[code] || "";
const web = WEB.includes(m.type) && m.target;
```

> **Gotcha:** `ui.evr` is *assigned during render* — the selected evidence region is clamped to the failed set as a side effect. In React, do this clamping in a `useMemo`/derived value, not in state during render.

Markup:
```html
<div class="row sb">
  {seg("evr", failed.map((x) => [x, REGIONS[x]]))}
  <span class="lab">Shown as text, never run. Secrets are replaced by a marker before a capture leaves the probe.</span>
</div>
<h3>What we sent</h3>
<pre class="ev">{esc(req)}</pre>
<h3>What came back</h3>
<pre class="ev">{esc(res)}</pre>
<div class="cols eq">
  <div>
    <h3>Network path</h3>
    <table class="tbl sm">
      <thead><tr><th class="num">Hop</th><th>Address</th><th class="num">Time</th></tr></thead>
      <tbody>{hops}</tbody>
    </table>
  </div>
  {web && inc.severity === "critical" ? shot(code, why, r) : ""}
</div>
```
- Segmented control `seg("evr", …)`: one option per **failed** region, value = region code, label = `REGIONS[code]` (the human region name).
- Caption verbatim: **"Shown as text, never run. Secrets are replaced by a marker before a capture leaves the probe."**
- Headings verbatim: **"What we sent"**, **"What came back"**, **"Network path"**.
- Network-path column headers verbatim, in order: **"Hop"** (`class="num"`), **"Address"**, **"Time"** (`class="num"`).

**Request block** (`req`), when the target parses as a URL:
```
{method} {pathname}{search} HTTP/1.1
Host: {u.host}
User-Agent: uptime-probe/3
Accept: */*
{each stored header name}: (hidden)
            ← blank line + "(hidden)" only when s.has_body
```
Exactly: `` `${s.method || "GET"} ${u.pathname}${u.search} HTTP/1.1\nHost: ${u.host}\nUser-Agent: uptime-probe/3\nAccept: */*` `` + each header as `"\n" + name + ": (hidden)"` + (`s.has_body ? "\n\n(hidden)" : ""`).
When the target is not a URL: `` `${TYPES[m.type][1].toUpperCase()} ${m.target || m.name}` `` — the short type label upper-cased.

**Response block** (`res`):
- With an HTTP code:
  ```
  HTTP/1.1 {code} {why}
  Server: nginx
  Content-Type: text/html

  <html>
  <head><title>{code} {why}</title></head>
  <body><center><h1>{code} {why}</h1></center><hr><center>nginx</center></body>
  </html>
  ```
- Without: **`"No response. The probe reports " + err + ": " + causeWords(err) + "."`**

**Hops** — exactly 8 rows, `i = 0…7`:
```js
const lost = !code && i > 5;
address = lost ? "no answer"
        : i === 7 ? "203.0.113.10"
        : [10,100,198,198,203,203,203][i] + "." + (10 + Math.floor(noise(hash(r) + i) * 200)) + "." + Math.floor(noise(hash(r) + i + 9) * 250) + "." + (i + 1);
time    = lost ? "" : Math.round(1 + (i * ((m.base && m.base[r]) || 180)) / 55 + noise(hash(inc.id + r) + i) * 6) + " ms";
```
Row markup: `<tr><td class="num">{i+1}</td><td class="mono">{address}</td><td class="num">{time}</td></tr>`. Literal **"no answer"** for lost hops.

### 8.7 `shot(code, why, r)` — the screenshot figure

```html
<figure class="shot">
  <h3>Screenshot</h3>
  <svg viewBox="0 0 320 200" role="img" aria-label="Screenshot of the page when the incident opened">
    <rect width="320" height="200" rx="6" class="sh-bg"/>
    <rect width="320" height="22" class="sh-bar"/>
    <circle class="sh-c" cx="12" cy="11" r="3"/>
    <circle class="sh-c" cx="23" cy="11" r="3"/>
    <circle class="sh-c" cx="34" cy="11" r="3"/>
    <rect x="50" y="5" width="220" height="12" rx="6" class="sh-bg"/>
    <text x="160" y="106" text-anchor="middle" class="sh-h">{code ? code + " " + why : "This site can’t be reached"}</text>
    <text x="160" y="126" text-anchor="middle" class="sh-s">{code ? "nginx" : "ERR_CONNECTION_TIMED_OUT"}</text>
  </svg>
  <figcaption class="lab">Taken once, when the incident opened, from {REGIONS[r]}. 1280 × 800.</figcaption>
</figure>
```
- Heading verbatim: **"Screenshot"**
- `aria-label` verbatim: **"Screenshot of the page when the incident opened"**
- Headline text: `{code} {why}` (e.g. `503 Service Unavailable`) or **"This site can’t be reached"** (curly apostrophe `’`)
- Sub text: **"nginx"** or **"ERR_CONNECTION_TIMED_OUT"**
- Caption verbatim: **`"Taken once, when the incident opened, from {region}. 1280 × 800."`** (multiplication sign `×`, spaces on both sides)
- Shown **only** when `web && inc.severity === "critical"`.

---

## 9. Ancestor-state and global-state dependencies

| Dependency | Where it bites |
| --- | --- |
| `can("member")` / `need("member")` | Hides the "New monitor" header button, the Pause/Edit/Delete trio, "Acknowledge" and "Post a status update". `need()` additionally blocks the action and presumably toasts. Note the *first-run empty state* "New monitor" button is **not** role-gated — reproduce that asymmetry or flag it as a bug. |
| `m.managed === "code"` | Edit / Pause / Delete all bail into `byFile()`; a `chip("Managed by a file", "code")` appears in the detail sub-line. |
| `ui.q`, `ui.ms`, `ui.mt`, `ui.mg` | Monitors list filters (module-level mutable state, persists across route changes). |
| `ui.is` | Incidents list filter. Also decides the empty-state title. |
| `ui.evr` | Selected evidence region; **mutated during render**. |
| `ui.creg`, `ui.range` | Response-time chart segmented controls (consumed by `chart(m)` outside this range). |
| `ui.pendingMon` | Holds the unsaved monitor between "first check failed" and "Save anyway". |
| `dlg.open` | The create flow aborts its probe timer if the `<dialog>` was closed. |
| `reduce` | prefers-reduced-motion → probe delay becomes 0 ms instead of 1300 ms. `matchMedia`, browser-only. |
| `data-since` / `data-until` | Live tickers driven by a global interval defined outside this range. Browser-only; must render a stable placeholder on the server. |
| `hidden` / `show:` on form fields | Field visibility keyed off the **current value of the `type` select**, as `"type=a,b,c"`. The `type` field itself is absent when editing, so visibility is fixed by the hidden `type` input. |

### Browser-only inventory (must live in client components)

1. `now()` / `Date.now()` everywhere (status, uptime, "ago", medians).
2. `Number.toLocaleString()` (check totals, slow thresholds) and `Date.toLocaleDateString([], { weekday: "short" })` (cron beats) — locale-dependent, hydration hazard.
3. `setTimeout` — probe simulation (1300 ms), resume-to-up (2500 ms).
4. `$("#mlist").innerHTML = …` and `$(".fa", f).innerHTML = …` — imperative partial DOM writes.
5. `<dialog>` (`dlg.open`, `openDlg`, `ask`).
6. Clipboard (`ACT.copy` with the check-in URL).
7. `data-since` / `data-until` tickers.
8. `window.location.hash` routing (`go()`, every `#/…` href).

---

## 10. React component tree proposals

All leaf state stays local; `db` comes from a store/context (`useUptimeStore`). Server components are only viable for pure layout — anything touching `now()` or a filter is `"use client"`.

### 10.1 Plans — `app/plans/page.tsx`

```
<PlansPage>                        server component (static copy)
  <BareShell marketing>
    <h1>Three plans. The same checks on all of them.</h1>
    <p className={s.lede}>…</p>
    <PlanCards current="" />       client only if `current` comes from the store
      <PlanCard key plan cur>      section.pcard.box(.cur)
        <h2>{plan.name}</h2>
        <PlanPrice price={PRICE[k]} />        p.price + span.lab " a month"
        <KeyValueList rows={PLAN_ROWS} />
        <PlanCardFooter>           <StatusTag|SwitchPlanButton|CtaLink>
    <p className={s.micro}>…</p>
```

### 10.2 Acknowledge — `app/ack/[id]/page.tsx`

```
<AckPage params={{id}}>            "use client" (reads db, mutates on click)
  <BareShell>
    <AckInvalid />        | <AckDone />      | <AckPrompt incident>
      h1 "This link…"       h1 "Acknowledged."  h1 "Acknowledge this alert?"
                            p.lede …           <p className={s.lede}>{name} {cause}. Nobody else…</p>
                                               <AcknowledgeButton via="link" />
                                               <p className={s.micro}>Opening this page changes nothing…</p>
```

### 10.3 Monitors list — `app/monitors/page.tsx`

```
<MonitorsPage>                     "use client"
  <PageHeader title sub actions={<NewMonitorButton/>} />
  <MonitorsSummaryCard>            section.box
    <SummaryTop>
      <SummaryHeadline tone line secondLine />          p.sum-s + p.lab
      <SummaryUptime pct90 >                            p.sum-u
        <UptimeDayBars role="img" aria-label="…" />     div.ubars
    <SummaryFacts facts={6} />                          dl.sum-f
  <section className={s.box}>
    <MonitorFilterBar>                                  div.bar-t
      <SearchInput id="mq" />      (uncontrolled-ish; must not remount)
      <SegmentedControl name="ms" options={5} />
      <Select ariaLabel="Type"  name="mt" />
      <Select ariaLabel="Group" name="mg" />
    <MonitorTable id="mlist">                           re-renders alone on search
      <DataTable columns={7} rows hrefFn emptyState />
        <MonitorNameCell>  <StatusDot/> <b>name</b><small>target</small>
        <TypeChip/> <ChecksStrip/> <LastResultCell/> <UptimeCell/> <IntervalCell/> <StatusTag/>
  <NewMonitorDialog />              portal, mounted at page level
```

### 10.4 Monitor detail — `app/monitors/[id]/page.tsx`

```
<MonitorDetailPage>                "use client"
  <PageHeader
     title={<><StatusDot/>{name}</>}
     sub={<StatusTag/><TypeChip/><MonoTarget/><GroupChip/><TagChips/><ManagedByFileChip/>}
     actions={<PauseButton/><EditButton/><DeleteButton/>} />
  <OpenIncidentBanner incident />                 a.alertb(.warn) + <LiveSince/>
  <PendingNote />                                 p.note
  <UptimeStatsRow periods={[1,7,30,90]} />        div.stats > StatTile ×4
  <div className={s.cols}>
    <div className={s.stack}>
      <ResponseTimeCard aside={<SegmentedControl name="creg"/><SegmentedControl name="range"/>}>
        <LatencyChart/>
      <RecentChecksCard>
        <DataTable columns={6} empty={pausedCopy|noChecksCopy}>
          <WhenCell/><RegionCell/><KindCell/><ResultCell/><TotalCell/><WaterfallCell/>
      <TypeCard>            → CronCheckinsCard | SslCard | DomainCard | DnsCard
                              | PerfCard | KeywordCard | HttpCard | null
        <CronCheckinsCard>  <BeatsList/> <CheckinUrlRow copy rotate/> <CurlSample/>
    <div className={s.stack}>
      <CheckedFromCard regions lastByRegion note />
      <HowItIsJudgedCard rules />
      <MonitorIncidentsCard>  <DataTable columns={3} empty="No incident so far." />
  <EditMonitorDialog />
  <ConfirmDialog />           delete / rotate
```

### 10.5 Monitor form (shared by both dialogs)

```
<MonitorFormDialog mode="new"|"edit" monitor? prefill?>
  <Dialog title={"New monitor" | `Edit ${name}`}>
    <Form onSubmit>
      <TypeSelect/>                     new only
      <TextField name="name"/>
      <TextField name="target" readOnly={edit} help/>
      <IntervalSelect/>  <ConfirmSelect/>          showIf LIGHT
      <PeriodSelect/>    <GraceSelect/>            showIf cron
      <KeywordField/>    <KeywordModeSelect/>      showIf keyword
      <MethodSelect/>    <ExpectStatusField/>      showIf http|keyword
      <SecretHeadersTextarea rows={2} help/>       showIf http|keyword
      <NumberField name="slow_ms"/>                showIf LIGHT
      <NumberField name="ssl_warn_days"/>          showIf ssl
      <RecordSelect/>    <ExpectField/>            showIf dns
      <RegionChecklist/>                           showIf LIGHT
      <PolicySelect/>    <GroupSelect/>
      <TagsField/>
      <FormActions state="idle"|"testing"|"failed">
        idle    → <SubmitButton>{edit ? "Save changes" : "Test and save"}</SubmitButton>
        testing → <Spinner/> "Testing from {region}. Nothing is saved yet…"
        failed  → <ProbeFailureNote/> "Test again" | "Save anyway" | "Cancel"
```

### 10.6 Incidents list — `app/incidents/page.tsx`

```
<IncidentsPage>                    "use client"
  <PageHeader title="Incidents" sub={openCopy} />
  <IncidentStatsRow>               div.stats > StatTile ×4
  <section className={s.box}>
    <IncidentFilterBar>            div.bar-t
      <SegmentedControl name="is" options={4} />
      <span className={s.lab}>One outage is one incident. Related incidents share one alert.</span>
    <DataTable columns={6} rows hrefFn emptyState>
      <IncidentNameCell/><WhatFailedCell/><SeverityChip/><StartedCell/><LastedCell live/><StateTag/>
```

### 10.7 Incident detail — `app/incidents/[id]/page.tsx`

```
<IncidentDetailPage>               "use client"
  <PageHeader
     title={<><StatusDot/>{monitorName} {causeWords}</>}
     sub={<StateTag/><SeverityChip/><MonoId/><MonitorLinkOrDeletedChip/>}
     actions={<AcknowledgeButton/><PostStatusUpdateButton/>} />
  <div className={s.cols}>
    <div className={s.stack}>
      <CheckedFromCard votes note | noVoteCopy />
      <ProbeEvidenceCard>                       "What the probes saw"
        <EvidenceRegionSegment name="evr" />    options = failed regions
        <EvidenceCaption/>
        <h3>What we sent</h3>   <PreBlock/>
        <h3>What came back</h3> <PreBlock/>
        <div className={`${s.cols} ${s.eq}`}>
          <NetworkPathTable hops={8} />
          <ScreenshotFigure/>                   only web && critical
      <TimelineCard> <ol className={s.tline}> <TimelineItem/>… 
    <div className={s.stack}>
      <FactsCard rows={5} />
      <EscalationCard title={`Escalation: ${policyName}`}>
        <ol className={s.esc}> <EscalationStepTile/>… | <NoRouteFallback/>
        <OneTapPageLink/>                       only when open
      <GroupedAlertCard/>                       only when grp.length > 1
  <WhoWasToldCard>                              full width, outside .cols
    <DataTable columns={6} empty="Nobody has been told yet." />
```

### 10.8 Shared primitives worth extracting once

`PageHeader`, `Card`, `KeyValueList`, `DataTable` (with `hide-s` + `r` column flags and the string-or-object empty state), `EmptyState`, `SegmentedControl`, `Select`, `StatTile`, `StatusTag`, `Chip`, `StatusDot`, `ChecksStrip`, `Waterfall`, `LiveSince` / `LiveUntil` (the `data-since` / `data-until` tickers), `Dialog`, `ConfirmDialog`, `Toast`, `Button` (with `btn-f` / `btn-t` / `btn-d` variants and icon slot), `RegionRow` (`div.rg`), `Note` (`p.note`, incl. the `.bad` variant).
