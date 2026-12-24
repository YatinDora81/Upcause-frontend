# 54 — Console views: On-call, Integrations, Maintenance, Status pages (admin + public)

Source of truth: `temp/index-3.html`, lines **1032–1198**, script sections:

- `/* ===== 10. On-call: schedules, escalation policies, my contacts ===== */`
- `/* ===== 11. Integrations and maintenance ===== */`
- `/* ===== 12. Status pages: the admin side and the public page ===== */`

Everything below is literal. Copy strings are quoted exactly, including curly quotes (`“ ”`), ellipsis
characters (`…`), the hash-prefixed `#incidents`, and sentence-final periods. Do not reword.

---

## 0. Shared primitives used by these views

These helpers are defined elsewhere in the file (outside the 1032–1198 range). They are referenced
here with their observed call signatures so the implementer knows the exact shape required. The
canonical definitions live in the earlier primitives spec; if the two disagree, the earlier spec wins
for the helper body, this spec wins for the **arguments passed**.

| Helper | Observed signature | Notes |
| --- | --- | --- |
| `head(title, lede, actionHtml)` | page header | 3rd arg is the top-right primary action, `""` when hidden |
| `tabs(base, pairs, current)` | `pairs` = `[[subroute, label], …]` | `""` subroute = default tab |
| `card(titleHtml, bodyHtml, footerHtml)` | section card | footer may be `""` |
| `table(columns, rows, emptyStateSpec)` | `columns` = `[{ h, f, c? }]` | `h` = header text, `f(row)` → cell HTML, `c` = extra `<td>/<th>` class (only `"hide-s"` used here). `emptyStateSpec` may be `""` to disable |
| `emptyState({ t, d, a })` | title / description / action HTML | |
| `B(label, act, opts)` | button | `opts.k` = extra class (`btn-f` filled, `btn-d` danger, `btn-t` text, `btn-s` small), `opts.i` = leading icon name, `opts.id` → `data-id`, `opts.x` → `data-x`. Emits `data-act="<act>"` |
| `form(name, fields, submitLabel, extraHtml)` | builds `<form class="f" data-form="name" novalidate>` | `extraHtml` is injected (hidden inputs / notes) |
| `fld({ n, l, t, v, o, ph, h, w, show })` | one field | `n` name, `l` label, `t` type (`select`,`checks`,`textarea`,`date`,`time`,`number`,`datetime-local`,`password`,`tel`; default text), `v` value, `o` options `[[value,label],…]`, `ph` placeholder, `h` hint text, `w:"half"` half width, `show:"field=a,b"` conditional visibility |
| `opt(pairs, selected)` | `<option>` list | |
| `chip(text, iconName?)`, `tag(tone, text?)`, `kv(pairs)`, `stat(label, value, sub)`, `ic(name)` | inline atoms | `tag("verified")` is called with no second arg — the tone name doubles as the label |
| `openDlg(title, html, big?, keep?)` | modal | **UNCLEAR:** the 3rd positional arg (passed `true` for the policy editor, page form and update form) is presumed "wide/large dialog"; the 4th (`keep`) preserves focus/scroll on re-render |
| `closeDlg()`, `ask(message, confirmLabel, onConfirm)`, `toast(msg, tone?)`, `done(auditKey, subject, toastMsg)`, `audit(key, subject)`, `fail(form, errorsByFieldName)`, `render()`, `need(role)`, `can(role)`, `plan()`, `esc()`, `cap()` | | `fail` key `_` targets the form-level `[data-err="_"]` |
| Formatters | `dt(ms)` date+time, `dayS(ms)` day string, `hms(ms)` time, `two(n)` zero-pad, `ymd(d)`, `dur(ms)`, `every(seconds)`, `pct(n)`, `nid(prefix)`, `hash(str)` | |
| Data helpers | `now()`, `user(id)`, `me()`, `mon(id)`, `mstat(m)`, `groupName(id)`, `scopeText(w)`, `winNow(w)`, `covers(w, m)`, `rota(sc, t)`, `shiftAt(sc, t)`, `upPct(monitors, from, to)`, `dayBars(monitors)` | |
| Constants | `DAY`, `HOUR`, `PAID`, `PCH`, `CH_ICON`, `KIND_CH`, `KIND_LABEL`, `TONE`, `THEME_B`, `HOME_URL`, `reduce` | `reduce` is the `prefers-reduced-motion` boolean |
| Registries | `VIEWS`, `ACT`, `FORMS`, `INS`, `ui`, `db` | `INS[name]` fires on `input`/`change` of `[data-in="name"]` |

**Browser-only surfaces in this range** (must live in client components):

1. `Intl.DateTimeFormat().resolvedOptions().timeZone` — default timezone for the schedule form (line 1045) and stored on every maintenance window (line 1149).
2. `now()` / `new Date()` / `Date.getTime()` — all shift maths, "Updated <time>", 90-day windows. Never render these during SSR without a hydration guard; the public status page prints `Updated ${hms(t)}` directly into markup.
3. `Math.random()` — the demo verification code (line 1115).
4. `reduce` (`matchMedia('(prefers-reduced-motion: reduce)')`) — gates the 900 ms delay of the integration test toast (line 1141).
5. `setTimeout` — same line.
6. `f.outerHTML = …` — the subscribe form replaces itself in the DOM (line 1197). In React this must become state, not DOM mutation.
7. `hash()` of `now()` — the Telegram deep link (line 1118) and the DNS TXT token (line 1177) are generated client-side.
8. `document`-scoped queries `$('form[data-form="policy"]', dlg)` / `$$()` in `readDraft()` — the policy editor reads the live DOM back into `ui.draft` before every mutation.

---

# SECTION 10 — On-call

## 10.1 Route and view shell

```js
VIEWS["on-call"] = (r) =>
  head("On-call", "Who is told, how, and how long to wait before trying someone else.",
    can("member")
      ? (r.a === "policies" ? B("New policy", "new-policy", { k: "btn-f", i: "plus" })
         : r.a ? "" : B("New schedule", "new-schedule", { k: "btn-f", i: "plus" }))
      : "")
  + tabs("on-call", [["", "Schedules"], ["policies", "Escalation policies"], ["contacts", "My contacts"]], r.a)
  + (r.a === "policies" ? policiesView() : r.a === "contacts" ? contactsView() : schedulesView());
```

- Page title: **"On-call"**
- Page lede: **"Who is told, how, and how long to wait before trying someone else."**
- Routes: `#/on-call` (Schedules), `#/on-call/policies`, `#/on-call/contacts`. `r.a` is the second path segment.
- Tabs, in DOM order, with exact labels: **"Schedules"**, **"Escalation policies"**, **"My contacts"**.
  The active tab is the one whose subroute equals `r.a`; the tab component is responsible for
  `aria-current` (see the primitives spec).
- Header action matrix:
  - viewer (`!can("member")`) → no header action on any tab.
  - member/admin + `r.a === "policies"` → `B("New policy", "new-policy", { k: "btn-f", i: "plus" })`.
  - member/admin + `r.a` falsy (Schedules tab) → `B("New schedule", "new-schedule", { k: "btn-f", i: "plus" })`.
  - member/admin + `r.a === "contacts"` (or any other truthy `r.a`) → **empty string, no button**.
- Fallback: any unknown `r.a` renders `schedulesView()` with no header action.

## 10.2 Schedules tab (`schedulesView`, lines 1033–1044)

### Empty state (`db.schedules.length === 0`)

Wrapper `<section class="box">`, containing `emptyState({…})`:

- title: **"No schedule yet"**
- description: **"A schedule is a rotation: who is on call, and when it hands over. Without one, a policy can still page named people."**
- action: `B("New schedule", "new-schedule", { k: "btn-f", i: "plus" })` — **note: this empty-state
  action is NOT role-gated**, unlike the maintenance/status-page empty states. Reproduce as-is
  (the `new-schedule` action itself calls `need("member")`).

### One card per schedule

`card(esc(sc.name), body, footer)`.

**Body** = `<div class="bb stack">` containing:

1. `<div class="stats">` with up to 4 `stat()` tiles:
   - First tile: `stat("On call now", <value>, <sub>)`
     - value: `name(cur.user)` when a shift is current, else **"Nobody"**.
     - sub, when current: `"until " + dayS(cur.to) + ", " + hms(cur.to).slice(0, 5)` then
       `" (override)"` appended if `cur.override`. Example shape: `until Fri 2 Jan, 09:00 (override)`.
     - sub, when no current shift: **"The rotation has not started"**.
   - Then `next.slice(0, 3)` tiles: `stat("From " + dayS(s.from), name(s.user), "for " + sc.days + " days")`.
2. `<p class="lab">` with: `sc.members.map(name).join(", then ")` + `". "` + `sc.days` +
   `" days each, handoff at "` + `two(Math.floor(sc.handoff / 60)) + ":" + two(sc.handoff % 60)` +
   `" ("` + `esc(sc.tz)` + `"). Handoffs stay at the same local time all year."`
   Literal tail: **"Handoffs stay at the same local time all year."**
3. Overrides block, only when `sc.overrides.length`:
   ```html
   <div><h3>Overrides</h3>
     <div class="rg" style="grid-template-columns:minmax(0,1fr) auto">
       <span><b>{name(o.user)}</b> covers {dt(o.from)} to {dt(o.to)}</span>
       {B("Remove", "del-override", { id: sc.id, x: o.id, k: "btn-d" })}
     </div>
     …repeat per override…
   </div>
   ```
   Heading text: **"Overrides"**. Row copy: `<b>NAME</b> covers {from} to {to}`.
   The inline style `grid-template-columns:minmax(0,1fr) auto` must be preserved (a CSS Module class
   is acceptable as long as the computed value matches).

**Footer** = `<div class="row">` + `B("Add an override", "new-override", { id: sc.id })` +
`B("Delete", "del-schedule", { id: sc.id, k: "btn-d" })` + `</div>`.
**Not role-gated in markup** — a viewer sees both buttons; the actions reject with `need("member")`.

### Next-shift computation (reproduce exactly)

```js
const t = now();
const cur = shiftAt(sc, t);
const next = [];
let p = (rota(sc, t) || {}).to || t;
for (let k = 0; k < 4; k++) {
  const s = rota(sc, p + 1000);   // +1000 ms to step past the boundary
  if (!s) break;
  next.push(s);
  p = s.to;
}
// only next.slice(0, 3) is rendered — the 4th is computed and discarded
```

`name(id)` = `esc((user(id) || {}).name || "Removed person")`. Fallback string: **"Removed person"**.

### Dialog: New schedule

`ACT["new-schedule"] = () => need("member") && openDlg("New schedule", form("schedule", [...], "Create schedule"))`

Dialog title: **"New schedule"**. Submit label: **"Create schedule"**.

| # | name | label | type | default | width |
| --- | --- | --- | --- | --- | --- |
| 1 | `name` | "Name" | text | `"Primary"` | full |
| 2 | `tz` | "Timezone" | text | `Intl.DateTimeFormat().resolvedOptions().timeZone` (browser) | full |
| 3 | `start` | "First shift starts" | `date` | `ymd(new Date())` | `half` |
| 4 | `handoff` | "Handoff time" | `time` | `"09:00"` | `half` |
| 5 | `days` | "Days per shift" | `number` | `7` | `half` |
| 6 | `members` | "People, in rotation order" | `checks` | checked: `[db.me]`; options: every `db.users` entry as `[u.id, u.name]` | full |

**Validation** (`FORMS.schedule`, all messages verbatim), evaluated in this order, all collected
before `fail()`:

- `!v.name.trim()` → `name`: **"Give it a name."**
- `!/^\d{4}-\d\d-\d\d$/.test(v.start)` → `start`: **"Pick a date."**
- `!(+v.days >= 1 && +v.days <= 365)` → `days`: **"1 to 365."**
- `!v.members.length` → `members`: **"At least one person."**
- `isNaN(hm[0])` where `hm = (v.handoff || "").split(":").map(Number)` → `handoff`: **"A time like 09:00."**

**On success**: push
`{ id: nid("sch"), name: v.name.trim(), tz: v.tz, start: v.start, handoff: hm[0] * 60 + (hm[1] || 0), days: +v.days, members: v.members, overrides: [] }`
(`handoff` is stored as **minutes since local midnight**), then
`done("schedule.put", v.name, "Schedule created.")`.
API comment in source: `// PUT /v1/schedules`.

### Action: Delete schedule

```js
const inUse = (kind, id) => db.policies.some((p) =>
  p.steps.some((s) => s.targets.some((g) => g.kind === kind && g.id === id)));
```

`ACT["del-schedule"]`:
1. `need("member")` — abort silently if false (the helper shows its own toast).
2. `inUse("schedule", id)` → `toast("In use: a policy step still targets this schedule.", "warn")` and stop.
3. `ask("Delete this schedule?", "Delete schedule", cb)` — confirm copy **"Delete this schedule?"**,
   confirm button **"Delete schedule"**.
4. cb: remove from `db.schedules`, `done("schedule.delete", el.dataset.id, "Deleted.")`.

### Dialog: Add an override

`ACT["new-override"]` → `openDlg("Add an override", form("override", [...], "Add override", '<input type="hidden" name="id" value="{scheduleId}">'))`, gated by `need("member")`.

Dialog title: **"Add an override"**. Submit label: **"Add override"**.

| name | label | type | default | width |
| --- | --- | --- | --- | --- |
| `user` | "Who covers" | `select` over `db.users` as `[u.id, u.name]` | `db.me` | full |
| `from` | "From" | `datetime-local` | none | `half` |
| `to` | "To" | `datetime-local` | none | `half` |

Plus the hidden `id` input carrying the schedule id.

**Validation** (`FORMS.override`): with `a = new Date(v.from).getTime()`, `b = new Date(v.to).getTime()`,
if `!(b > a) || b - a > 90 * DAY` → `fail(f, { to: "After the start, and at most 90 days later." })`.
Note the error is attached to the **`to`** field even when `from` is the bad value.

**On success**: push `{ id: nid("ovr"), user: v.user, from: a, to: b }` onto the schedule's `overrides`,
then `done("schedule.override", v.id, "Override added. It wins over the rotation.")`.

### Action: Remove override

`ACT["del-override"]` — no confirm, no role check: filter `sc.overrides` by `el.dataset.x`, then
`done("schedule.override_delete", sc.id, "Override removed.")`.

## 10.3 Escalation policies tab (`policiesView`, lines 1053–1060)

> **No empty state.** `db.policies.map(...).join("")` — when there are no policies the tab renders an
> empty string below the tabs. Reproduce this (or flag it to design); do not invent an empty state.

### Channel derivation per step

```js
const stepCh = (s) => [...new Set(s.targets.flatMap((g) =>
  g.kind === "integration"
    ? [KIND_CH[(db.integrations.find((x) => x.id === g.id) || {}).kind]]
    : (g.channels && g.channels.length ? g.channels : ["push", "email"])
))].filter(Boolean);
```

An integration target contributes exactly one channel (looked up from its kind); a person/schedule
target with no explicit channels defaults to `["push", "email"]`.

### Per-policy card

- Derived: `crit = p.steps.filter(s => s.sev !== "warning")`, `warn = p.steps.find(s => s.sev === "warning")`,
  `used = db.monitors.filter(m => m.policy === p.id || (p.default && !m.policy)).length`.
- Card title: `esc(p.name)` + (if `p.default`) `" " + chip("Default")`. Chip label: **"Default"**.
- Body `<div class="bb stack">`:
  ```html
  <ol class="pflow">
    <li class="tile">
      <p class="row sb"><b>Step {i+1}</b><span class="lab">{i ? "after " + every(crit[i-1].wait) + " of silence" : "at once"}</span></p>
      <p class="w">{esc(cap(s.targets.map(describe).join("; ")))}</p>
      <p class="row">{stepCh(s).map(c => chip(cap(c), CH_ICON[c])).join("")}</p>
    </li>
  </ol>
  ```
  - Step label: **"Step 1"**, **"Step 2"**, … (1-based, warning route excluded from numbering).
  - Timing label for the first step: **"at once"**. For step *i* > 0:
    `"after " + every(crit[i-1].wait) + " of silence"` — the wait of the **previous** step.
    Literal suffix: **" of silence"**.
  - Targets line joins `describe(target)` with `"; "`, then `cap()` (sentence-case first letter) then `esc()`.
  - Channel chips use `cap(channel)` as label and `CH_ICON[channel]` as icon.
- Warning note, only when a warning step exists:
  ```html
  <p class="note">Warnings go to {esc(warn.targets.map(describe).join("; "))}, once. Nobody is phoned for a warning unless the policy says so.</p>
  ```
  Literal: `Warnings go to ` … `, once. Nobody is phoned for a warning unless the policy says so.`
- Footer line `<p class="lab">`:
  - repeat 0 → **"It runs once."**
  - repeat 1 → **"If nobody acknowledges, it starts over once."**
  - repeat n>1 → `"If nobody acknowledges, it starts over " + n + " times."`
  - then, always, a leading space and **"It stops the moment a person acknowledges. Used by {used} monitor."**
    with `"monitor"` singular when `used === 1`, else `"monitors"`.
- Card footer: `can("member")` → `<div class="row">` + `B("Edit", "edit-policy", { id })` +
  `B("Delete", "del-policy", { id, k: "btn-d" })` + `</div>`; otherwise `""`.

### Target picker options

```js
const WHO = () => [
  ...db.schedules.map((s) => ["schedule:" + s.id, "On call: " + s.name]),
  ...db.users.map((u) => ["user:" + u.id, u.name]),
  ...db.integrations.map((n) => ["integration:" + n.id, n.name + " (" + KIND_LABEL[n.kind] + ")"]),
];
const firstTarget = () => db.schedules[0]
  ? { kind: "schedule", id: db.schedules[0].id, channels: ["push", "email"] }
  : { kind: "user", id: db.me, channels: ["push", "email"] };
```

Option label formats: `On call: {schedule name}`, `{user name}`, `{integration name} ({KIND_LABEL})`.
The option **value** is `"<kind>:<id>"` and is split on `:` when read back.

### Policy editor dialog (`policyEditor`, lines 1063–1072)

Dialog title: `ui.draft.id ? "Edit policy" : "New policy"`. Opened with `openDlg(title, html, true, keep)`.

Markup (exact):

```html
<form class="f" data-form="policy" novalidate>
  {fld({ n: "name", l: "Name", v: d.name, w: "half" })}
  {fld({ n: "repeat", l: "If nobody acknowledges", t: "select", v: d.repeat,
         o: [[0, "Run once"], [1, "Start over once"], [2, "Start over twice"], [3, "Start over 3 times"]],
         w: "half" })}
  <label class="ck"><input type="checkbox" name="default"{ checked }>Use it for monitors that have no policy of their own</label>
  <ol class="ed">
    <!-- per step i (array order; a warning route, when present, is always index 0) -->
    <li class="tile">
      <div class="row sb">
        <b>{ isWarning ? "Warning route" : "Step " + n }</b>
        <!-- warning: -->   <span class="lab">Runs once, for warnings.</span>
        <!-- critical: -->  <label class="row lab">then wait <input class="in sm" type="number" min="0" max="1440" name="w{i}" value="{s.wait / 60}" aria-label="Minutes to wait after step {n}"> min</label>
        {B("Remove", "pol-x", { id: String(i) })}
      </div>
      <!-- per target j -->
      <div class="ed-t">
        <select class="in" name="who{i}_{j}" aria-label="Who to tell" data-in="pol-who">{opt(WHO(), g.kind + ":" + g.id)}</select>
        <div class="checks"{ g.kind === "integration" ? " hidden" : "" }>
          <!-- one per channel c in PCH -->
          <label class="ck"><input type="checkbox" name="ch{i}_{j}" value="{c}"{ checked }>{c}</label>
        </div>
        <button class="x" type="button" data-act="pol-xt" data-id="{i}" data-x="{j}" aria-label="Remove this target">{ic("x")}</button>
      </div>
      <div>{B("Add someone", "pol-t", { id: String(i), i: "plus" })}</div>
    </li>
  </ol>
  <div class="row">
    {B("Add a step", "pol-step", { i: "plus" })}
    { hasWarningStep ? "" : B("Add a warning route", "pol-warn") }
  </div>
  <p class="errm" data-err="_" role="alert"></p>
  <div class="fa">
    <button class="btn btn-f" type="submit">Save policy</button>
    <button class="btn btn-t" type="button" data-act="close">Cancel</button>
  </div>
</form>
```

Exact strings: **"Name"**, **"If nobody acknowledges"**, options **"Run once" / "Start over once" /
"Start over twice" / "Start over 3 times"** (values `0,1,2,3`), checkbox label **"Use it for monitors
that have no policy of their own"**, **"Warning route"**, **"Runs once, for warnings."**,
**"then wait"** … **"min"**, **"Remove"**, **"Add someone"**, **"Add a step"**, **"Add a warning
route"**, **"Save policy"**, **"Cancel"**.

Accessibility details that must survive the port:
- wait input `aria-label="Minutes to wait after step {n}"` (n = the 1-based **critical** step number).
- target select `aria-label="Who to tell"`.
- target remove button `aria-label="Remove this target"`, class `x`, contains `ic("x")`.
- form-level error paragraph has `role="alert"` and `data-err="_"`.
- Channel checkbox labels are the **raw lowercase channel keys** from `PCH` (e.g. `push`, `email`,
  `sms`) — **not** capitalised, unlike the read-only chips in `policiesView`.
- The `.checks` wrapper gets the boolean **`hidden`** attribute when the selected target is an
  integration — this is ancestor-state-driven styling (`div.checks[hidden]`).
- Wait is stored in **seconds** but displayed in **minutes** (`value="{s.wait / 60}"`, `min=0`, `max=1440`).

### Editor state machine (DOM-read draft)

```js
const reDraft = (keep) => openDlg(ui.draft.id ? "Edit policy" : "New policy", policyEditor(), true, keep);

function readDraft() {           // reads the live form back into ui.draft
  const f = $('form[data-form="policy"]', dlg), d = ui.draft; if (!f) return;
  d.name = f.elements.name.value.trim();
  d.repeat = +f.elements.repeat.value;
  d.default = f.elements.default.checked;
  d.steps.forEach((s, i) => {
    const w = f.elements["w" + i]; if (w) s.wait = Math.round((+w.value || 0) * 60);
    s.targets.forEach((g, j) => {
      const [kind, id] = f.elements["who" + i + "_" + j].value.split(":");
      g.kind = kind; g.id = id;
      g.channels = kind === "integration" ? [] : $$('input[name="ch' + i + "_" + j + '"]:checked', f).map((c) => c.value);
    });
  });
}
const editStep = (fn) => { readDraft(); fn(ui.draft.steps); reDraft(true); };
```

Actions:

| action | effect |
| --- | --- |
| `new-policy` | `need("member")`; `ui.draft = { id: "", name: "", repeat: 0, default: false, steps: [{ wait: 300, targets: [firstTarget()] }] }`; `reDraft()` |
| `edit-policy` | deep clone (`JSON.parse(JSON.stringify(...))`) of the policy into `ui.draft`; `reDraft()` |
| `pol-step` | `steps.push({ wait: 300, targets: [firstTarget()] })` — **new steps default to 300 s = 5 min** |
| `pol-warn` | `steps.unshift({ wait: 0, sev: "warning", targets: [firstTarget()] })` — warning route is always prepended |
| `pol-x` | `steps.splice(+id, 1)` |
| `pol-t` | `steps[+id].targets.push(firstTarget())` |
| `pol-xt` | `steps[+id].targets.splice(+x, 1)` |
| `INS["pol-who"]` | `editStep(() => {})` — changing the *Who to tell* select re-reads and re-renders the whole editor (this is what hides/shows the channel checkboxes for integrations) |

All of these re-render the dialog with `keep = true`.

### `FORMS.policy` (submit)

```js
readDraft();
const d = ui.draft, crit = d.steps.filter((s) => s.sev !== "warning"), e = {};
if (!d.name || d.name.length > 100) e.name = "1 to 100 characters.";
if (!crit.length || crit.length > 10) e._ = "A policy needs 1 to 10 steps, plus at most one warning route.";
else if (d.steps.some((s) => !s.targets.length || s.targets.length > 20)) e._ = "Each step tells 1 to 20 people or tools.";
else if (!plan().paid && d.steps.some((s) => s.targets.some((g) => (g.channels || []).some((c) => PAID.includes(c)))))
  e._ = "SMS, WhatsApp and calls need the pro plan.";
if (Object.keys(e).length) return fail(f, e);
if (d.default) db.policies.forEach((p) => (p.default = false));
const old = db.policies.find((p) => p.id === d.id);
if (old) { const was = old.default; Object.assign(old, d); old.default = was || d.default; }
else db.policies.push({ ...d, id: nid("pol"), default: d.default || !db.policies.length });
if (!db.policies.some((p) => p.default)) db.policies[0].default = true;
done("policy.put", d.name, "Policy saved.");
```

Exact messages: **"1 to 100 characters."**, **"A policy needs 1 to 10 steps, plus at most one warning
route."**, **"Each step tells 1 to 20 people or tools."**, **"SMS, WhatsApp and calls need the pro
plan."**, toast **"Policy saved."**. The three `_` errors are mutually exclusive (`else if` chain).
Invariants to preserve: at most one default policy; an existing default is **sticky** (editing it
cannot clear the flag); the first policy created is automatically the default; if nothing is default
after the write, `db.policies[0]` becomes default.
API comment in source: `// PUT /v1/policies: one whole document`.

### `ACT["del-policy"]`

Order of checks (note `p` is looked up *before* the role check):
1. `p = db.policies.find(x => x.id === el.dataset.id)`
2. `need("member")` → stop.
3. `p.default` → `toast("Every monitor without its own policy uses this one. Make another policy the default first.", "warn")`.
4. any monitor with `m.policy === p.id` → `toast("In use: a monitor still points at this policy.", "warn")`.
5. `ask("Delete the policy " + esc(p.name) + "?", "Delete policy", cb)` — message is
   `Delete the policy {name}?`, confirm button **"Delete policy"**.
6. cb: filter out, `done("policy.delete", p.name, "Deleted.")`.

## 10.4 My contacts tab (`contactsView`, lines 1103–1119)

Derived: `mine = db.contacts.filter(c => c.user === db.me)`, `u = me()`,
`tg = mine.find(c => c.kind === "telegram")`.

Layout: `<div class="cols">` with two `<div class="stack">` columns.

### Column 1, card "How to reach me"

`table(columns, mine, emptyState)` with columns, in order:

| # | Header | Cell |
| --- | --- | --- |
| 1 | **"Kind"** | `chip(cap(c.kind), icon)` where icon = `"phone"` if `c.kind === "phone"`, `"bell"` if `"push"`, else `"send"` |
| 2 | **"Where"** | `<b>{esc(c.label \|\| c.address)}</b>` plus, for phones only, `' <span class="mono lab">{esc(c.address)}</span>'` |
| 3 | **"State"** | see below |
| 4 | `""` (empty header) | `B("Remove", "del-contact", { id: c.id, k: "btn-d" })` |

State cell, three mutually exclusive renders:
1. `c.verified` → `tag("verified")` (the tone name is also the label — renders as "verified").
2. else if `ui.code[c.id]` exists → inline verify form:
   ```html
   <form class="row" data-form="verify" novalidate>
     <input type="hidden" name="id" value="{c.id}">
     <input class="in sm6" name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="6 digits" aria-label="The 6-digit code">
     <button class="btn btn-f btn-s" type="submit">Verify</button>
     <span class="errm" data-err="code"></span>
   </form>
   ```
   Placeholder **"6 digits"**, `aria-label="The 6-digit code"`, button **"Verify"**.
3. else → `B("Send me a code", "send-code", { id: c.id })`.

Empty state (no spec `a`, so no action button):
- title **"Email only, for now"**
- description **"Add a phone to be reached by SMS, WhatsApp and calls. Email works already."**

### Column 1, card "Add a phone"

```html
<div class="bb">
  <form class="row" data-form="phone" novalidate>
    <input class="in q" name="phone" id="ph-n" type="tel" placeholder="+14155550123" aria-label="Phone number in international format">
    <button class="btn btn-f btn-s" type="submit">Add phone</button>
    <span class="errm" data-err="phone" style="flex:1 1 100%"></span>
  </form>
  <p class="hint" style="margin-top:8px">A phone is used only after a code is confirmed. A code is valid for 10 minutes and five tries.</p>
</div>
```

Card title **"Add a phone"**. Input id `ph-n` (unique on the page). Hint copy verbatim:
**"A phone is used only after a code is confirmed. A code is valid for 10 minutes and five tries."**
The error span carries inline `flex:1 1 100%` so it wraps onto its own row.

### Column 2, card "Always on"

```html
<div class="bb">
  {kv([
    ["Email", esc(u.email)],
    ["Push", pushCount + " registered " + (pushCount === 1 ? "device" : "devices")],
    ["Telegram", tg ? "Linked" : B("Link Telegram", "tg-link")],
  ])}
  <p class="note" style="margin-top:12px">Push devices register themselves from the mobile app.</p>
</div>
```

`pushCount = mine.filter(c => c.kind === "push").length`. Key labels **"Email"**, **"Push"**,
**"Telegram"**. Value **"Linked"** when a Telegram contact exists, else the button **"Link Telegram"**.
Note copy: **"Push devices register themselves from the mobile app."**

### Contact forms and actions

**`FORMS.phone`** (`// POST /v1/me/contacts`):
- regex `/^\+[1-9][0-9]{7,14}$/` on `v.phone.trim()`; on failure
  `fail(f, { phone: "International format, like +14155550123." })`.
- on success push `{ id: nid("cm"), user: db.me, kind: "phone", address: v.phone.trim(), label: "Mobile", verified: false }`,
  then `toast("Added. Verify it before it can be used.")` and `render()`.
  (Plain `toast` + `render`, **not** `done()` — no audit entry.)

**`ACT["send-code"]`**:
- `!plan().paid` → `toast("SMS, WhatsApp and calls need the pro plan.", "warn")` and stop.
- `code = String(100000 + Math.floor(Math.random() * 9e5))` (always 6 digits), stored at
  `ui.code[id]`; `ui.tries[id] = 0`.
- `toast("Demo: the text would read “Your uptime code is " + code + "”.")` — **curly quotes** around
  the inner sentence; final period is **outside** the closing curly quote.
- `render()`.

**`FORMS.verify`**:
- wrong code → `++ui.tries[id]`; when it reaches 5: `delete ui.code[id]`,
  `toast("Five wrong tries. Ask for a new code.", "bad")`, `render()`.
- wrong code, fewer than 5 tries → `fail(f, { code: "That is not the code. " + (5 - ui.tries[id]) + " tries left." })`
  — e.g. `That is not the code. 4 tries left.` (no singular form; at 1 it reads "1 tries left" — reproduce as-is,
  **UNCLEAR** whether that is intended).
- correct → set `verified = true`, `delete ui.code[id]`, `toast("Verified.", "ok")`, `render()`.

**`ACT["del-contact"]`**: no confirm, no role check — filter, `toast("Removed.")`, `render()`.

**`ACT["tg-link"]`** — dialog title **"Link Telegram"**:
```js
const url = "https://t.me/UpcauseBot?start=" + hash(String(now())).toString(16) + hash(db.me).toString(16);
```
```html
<p class="lede2">Open this link and press Start. The chat that sends us the code becomes your contact.</p>
<p class="copy"><code>{url}</code>{B("Copy", "copy", { x: url, i: "copy" })}</p>
<div class="fa">{B("I pressed Start (demo)", "tg-done", { k: "btn-f" })}</div>
```
Exact strings: **"Open this link and press Start. The chat that sends us the code becomes your contact."**,
**"Copy"**, **"I pressed Start (demo)"**. Bot handle literal: `UpcauseBot`.

**`ACT["tg-done"]`**: push `{ id: nid("cm"), user: db.me, kind: "telegram", address: "5550142", label: "Telegram chat", verified: true }`,
`closeDlg()`, `toast("Telegram linked.", "ok")`, `render()`.

---

# SECTION 11 — Integrations and maintenance

## 11.1 `VIEWS.integrations` (lines 1123–1129)

Header: `head("Integrations", "Where your team's tools are, and the nine ways an alert can reach a person.", can("admin") ? B("Add an integration", "new-integration", { k: "btn-f", i: "plus" }) : "")`

- Title **"Integrations"**
- Lede **"Where your team's tools are, and the nine ways an alert can reach a person."**
- Header action is **admin-only**.

Derived:
```js
const mine = db.contacts.filter((c) => c.user === db.me && c.verified);   // verified only
const paid = plan().paid > 0;
const has = (k) => db.integrations.some((n) => n.kind === k);
const phone = mine.some((c) => c.kind === "phone") ? "Ready" : "No verified phone";
```

### Card 1 — "Your team's tools"

`table(columns, db.integrations, emptyState)`:

| # | Header | Cell | Extra class |
| --- | --- | --- | --- |
| 1 | **"Name"** | `<span class="nm">{ic(CH_ICON[KIND_CH[n.kind]])}<b>{esc(n.name)}</b></span>` | — |
| 2 | **"Kind"** | `KIND_LABEL[n.kind]` (not escaped — comes from a constant map) | — |
| 3 | **"Goes to"** | `esc(n.hint)` | `hide-s` |
| 4 | `""` | `<div class="row" style="justify-content:flex-end">` + `B("Send a test", "test-int", { id })` + `B("Delete", "del-int", { id, k: "btn-d" })` + `</div>` | — |

Empty state:
- title **"No integrations yet"**
- description **"Connect Slack, Discord, a Telegram group or a webhook. Then add it to a step of an escalation policy."**
- action: admin only — `B("Add an integration", "new-integration", { k: "btn-f", i: "plus" })`, else `""`.

### Card 2 — "The nine channels"

Static source rows (`CH`), in this exact order; `[key, label, reaches, ackFrom, available, state]`:

| key | label | "Reaches" | "Acknowledge from it" | available | state expression |
| --- | --- | --- | --- | --- | --- |
| `email` | **"Email"** | "The account's email" | "Signed link" | `1` | `"Ready"` (constant) |
| `push` | **"Mobile push"** | "A registered device" | "In the app" | `1` | `"Ready"` if a verified push contact exists, else `"No device yet"` |
| `slack` | **"Slack"** | "A channel picked at install" | "Acknowledge button" | `1` | `has("slack_app") ? "Connected" : "Not connected"` |
| `discord` | **"Discord"** | "A channel" | "No" | `1` | `has("discord") ? "Connected" : "Not connected"` |
| `telegram` | **"Telegram"** | "A chat linked by a one-time code" | "Inline button" | `1` | `has("telegram_chat") \|\| mine.some(c => c.kind === "telegram") ? "Linked" : "Not linked"` |
| `webhook` | **"Webhook"** | "Your URL, signed" | "By API call" | `1` | `has("webhook") ? "Connected" : "Not connected"` |
| `sms` | **"SMS"** | "A verified phone" | "No" | `paid` | `phone` |
| `whatsapp` | **"WhatsApp"** | "A verified phone" | "No" | `paid` | `phone` |
| `call` | **"Phone call"** | "A verified phone" | "Press 1" | `paid` | `phone` |

Columns:

| # | Header | Cell | Extra class |
| --- | --- | --- | --- |
| 1 | **"Channel"** | `<span class="nm">{ic(CH_ICON[c[0]])}<b>{c[1]}</b></span>` | — |
| 2 | **"Reaches"** | `c[2]` | `hide-s` |
| 3 | **"Acknowledge from it"** | `c[3]` | — |
| 4 | **"Plan"** | `PAID.includes(c[0]) ? "Pro and business" : "All plans"` | `hide-s` |
| 5 | **"For you"** | `c[4] ? (/^(Ready\|Connected\|Linked)$/.test(c[5]) ? tag("up", c[5]) : tag("paused", c[5])) : tag("paused", "Needs the pro plan")` | — |

The empty-state argument is `""` (the list is never empty). The `For you` regex is exact —
only the three words **Ready**, **Connected**, **Linked** get the `up` tone; everything else gets
`paused`. When the channel is unavailable on the current plan the cell reads **"Needs the pro plan"**.

### Dialog: Add an integration

`ACT["new-integration"] = () => need("admin") && openDlg("Add an integration", form("integration", [...], "Add integration", extra))`

Dialog title **"Add an integration"**, submit **"Add integration"**, and this extra HTML appended
inside the form:
```html
<p class="note">The token or URL is sealed with a key that only the alerting side holds. These pages can never show it again.</p>
```

| # | name | label | type | placeholder | `show` condition | hint |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `kind` | "Kind" | `select`, options `Object.entries(KIND_LABEL)`, default `"slack_app"` | — | always | — |
| 2 | `iname` | "Name" | text | `#incidents` | always | — |
| 3 | `token` | "Bot token" | `password` | `xoxb-…` | `kind=slack_app` | "The bot token of our Slack app in your workspace." |
| 4 | `channel` | "Channel" | text | `#incidents` | `kind=slack_app` | — |
| 5 | `url` | "URL" | text | `https://…` | `kind=discord,webhook` | — |
| 6 | `secret` | "Signing secret" | `password` | — | `kind=webhook` | "At least 16 characters. Every delivery is signed with it." |
| 7 | `chat_id` | "Chat id" | text | — | `kind=telegram_chat` | "The numeric id of the chat our bot was added to." |

Note the placeholders contain the real ellipsis character `…`, and the field name is `iname` (not
`name`) to avoid clashing with the form element lookup.

**`FORMS.integration`** (`// POST /v1/integrations`), with `hint` starting as `v.iname.trim()`:

- `!hint || hint.length > 100` → `iname`: **"1 to 100 characters."**
- `kind === "slack_app"`:
  - `!/^xoxb-/.test(v.token)` → `token`: **"A bot token starts with xoxb-."**
  - `!v.channel.trim()` → `channel`: **"The channel to post in."**
  - `hint = v.channel.trim()`
- `kind === "discord" || kind === "webhook"`: parse `new URL(v.url)`; require `protocol === "https:"`;
  on success `hint = u.hostname`; on any throw → `url`: **"An https address."**
- `kind === "webhook" && v.secret.length < 16` → `secret`: **"At least 16 characters."**
- `kind === "telegram_chat"`: `!/^-?\d+$/.test(v.chat_id.trim())` → `chat_id`: **"The numeric id of the chat."**;
  on success `hint = "chat " + v.chat_id.trim()`
- success: push `{ id: nid("int"), kind, name: v.iname.trim(), hint }`, then
  `done("integration.create", v.iname.trim(), "Integration added. Send a test to check it.")`.

**`ACT["test-int"]`** (`// POST /v1/integrations/{id}/test`):
```js
toast("A test message is on its way to " + n.name + ".");
setTimeout(() => toast("Accepted by " + KIND_LABEL[n.kind] + ".", "ok"), reduce ? 0 : 900);
```
Two toasts: immediate `A test message is on its way to {name}.`, then after **900 ms** (or **0 ms**
when reduced motion is on) `Accepted by {KIND_LABEL}.` with tone `ok`. No role check on this action.

**`ACT["del-int"]`**: `need("admin")`; `inUse("integration", id)` →
`toast("In use: a policy step still targets this integration.", "warn")`; else
`ask("Delete this integration?", "Delete integration", …)` → filter, `done("integration.delete", id, "Deleted.")`.

## 11.2 `VIEWS.maintenance` (lines 1144–1150)

Header: title **"Maintenance"**, lede **"Planned work, without the pages. Results inside a window are
kept with a flag and left out of uptime."**, action (member+) `B("New window", "new-window", { k: "btn-f", i: "plus" })`.

Body: a single `<section class="box">` wrapping `table(columns, db.windows.map(winNow), emptyState)`.
`winNow(w)` enriches each window with a computed `state` (values seen: `"active"`, plus others that
are rendered via `cap(w.state)` — e.g. `"upcoming"`, `"past"`; **UNCLEAR:** full enum, defined in `winNow`).

| # | Header | Cell | Extra class |
| --- | --- | --- | --- |
| 1 | **"Covers"** | `<b>{esc(scopeText(w))}</b>` + (`w.note` ? `<br><span class="lab">{esc(w.note)}</span>` : `""`) | — |
| 2 | **"When"** | `dt(w.from) + " to " + hms(w.to).slice(0, 5)` | — |
| 3 | **"Repeats"** | `w.repeat === "none" ? "Once" : cap(w.repeat)` | `hide-s` |
| 4 | **"Timezone"** | `esc(w.tz)` | `hide-s` |
| 5 | **"State"** | `tag(w.state === "active" ? "active" : "paused", w.state === "active" ? "Active now" : cap(w.state))` | — |
| 6 | `""` | member+ → `B("Delete", "del-window", { id: w.id, k: "btn-d" })`, else `""` | — |

Empty state:
- title **"No maintenance planned"**
- description **"Add a window for a monitor, a group, a tag or everything. Inside it no incident opens and no escalation step fires."**
- action: member+ → `B("New window", "new-window", { k: "btn-f", i: "plus" })`, else `""`.

### Dialog: New maintenance window

`ACT["new-window"]` precomputes:
```js
const tags = [...new Set(db.monitors.flatMap((m) => m.tags))];
const t = new Date(now() + DAY); t.setMinutes(0, 0, 0);          // tomorrow, on the hour
const loc = (d) => ymd(d) + "T" + two(d.getHours()) + ":00";     // local datetime-local value
```
Then `need("member")` and `openDlg("New maintenance window", form("window", [...], "Create window"))`.

Dialog title **"New maintenance window"**, submit **"Create window"**.

| # | name | label | type / options | default | width | `show` |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `scope` | "Covers" | select: `[["all","All monitors"],["group","A group"],["tag","A tag"],["monitor","One monitor"]]` | `"all"` | full | — |
| 2 | `g` | "Group" | select over `db.groups` as `[g.id, g.name]` | — | full | `scope=group` |
| 3 | `t` | "Tag" | select over unique monitor tags as `[tag, "#" + tag]` | — | full | `scope=tag` |
| 4 | `m` | "Monitor" | select over `db.monitors` as `[m.id, m.name]` | — | full | `scope=monitor` |
| 5 | `from` | "Starts" | `datetime-local` | `loc(t)` = tomorrow on the hour | `half` | — |
| 6 | `to` | "Ends" | `datetime-local` | `loc(t + HOUR)` | `half` | — |
| 7 | `repeat` | "Repeats" | select: `[["none","Once"],["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"]]` | `"none"` | full | — |
| 8 | `note` | "Note" | text, placeholder `Weekly deploy window` | — | full | — |

**`FORMS.window`** (`// POST /v1/maintenance-windows`):
```js
const a = new Date(v.from).getTime(), b = new Date(v.to).getTime();
const sid = { group: v.g, tag: v.t, monitor: v.m }[v.scope] || "";
if (!(b > a) || b - a > 7 * DAY) return fail(f, { to: "After the start, and at most 7 days later." });
if (v.scope !== "all" && !sid) return fail(f, { scope: "There is nothing of that kind to pick yet." });
db.windows.push({ id: nid("mw"), scope: v.scope, sid, from: a, to: b, repeat: v.repeat,
                  tz: Intl.DateTimeFormat().resolvedOptions().timeZone, note: v.note.trim() });
done("window.create", scopeText({ scope: v.scope, sid }), "Window created.");
```
Messages: **"After the start, and at most 7 days later."** (on `to`), **"There is nothing of that kind
to pick yet."** (on `scope`), toast **"Window created."**. Max window length is **7 days**.

**`ACT["del-window"]`**: no confirm, no role check — filter, `done("window.delete", id, "Window deleted.")`.

---

# SECTION 12 — Status pages

```js
const compMons = (c) => (c.group ? db.monitors.filter((m) => m.group === c.group) : [mon(c.monitor)]).filter(Boolean);
```
A page component is either a **group** (all monitors in it) or a **single monitor**.

## 12.1 Admin view `VIEWS["status-pages"]` (lines 1154–1159)

Header: title **"Status pages"**, lede **"The public side. Served from a snapshot, so it stays up when
we are down."**, action (member+) `B("New page", "new-page", { k: "btn-f", i: "plus" })`.

### Empty state (`db.pages.length === 0`)

`<section class="box">` + `emptyState({...})`:
- title **"No status page yet"**
- description **"Give your customers one place to see what is up, with 90 days of history and updates by email."**
- action: member+ → `B("New page", "new-page", { k: "btn-f", i: "plus" })`, else `""`.

### One card per page

Card title: `esc(p.title) + " " + (p.published ? tag("live", "Published") : tag("paused", "Draft"))`.
Tag labels: **"Published"** / **"Draft"**.

Body `<div class="bb stack">`:

`kv([...])` rows, in order:

| Key | Value |
| --- | --- |
| **"Address"** | `<a href="#/status/{esc(p.slug)}">/status/{esc(p.slug)}</a>` |
| **"Shows"** | `p.components.map(c => chip(c.name)).join(" ")` or, when empty, the literal **"Nothing yet"** |
| **"Own domain"** | when `p.domains.length`: per domain `<span class="mono">{esc(d.host)}</span> ` + `tag(d.state === "live" ? "live" : "paused", cap(d.state))` + (if not live) `" " + B("Check the record now", "check-domain", { id: p.id, x: d.id })`, joined by `"<br>"`. When no domains: literal **"None"** |
| **"Subscribers"** | `p.subscribers + " confirmed"` |

Then the updates block:
```html
<div><h3>Updates</h3>
  <!-- when p.updates.length -->
  <ol class="tline">
    <li class="{u.state === "resolved" ? "" : "late"}">
      <time>{dt(u.at)}</time>
      <div><b>{esc(u.title || "Update")} {chip(cap(u.state))}</b><span>{esc(u.body)}</span></div>
    </li>
  </ol>
  <!-- else -->
  <p class="lab">No update posted yet. Only the component state is automatic. Updates are written by a person.</p>
</div>
```
Heading **"Updates"**. Fallback title when `u.title` is empty: **"Update"**. Empty copy verbatim:
**"No update posted yet. Only the component state is automatic. Updates are written by a person."**
The `late` class on non-resolved entries is ancestor-independent but tone-bearing — keep it.

Card footer, member+ only:
```html
<div class="row">
  {B("Post an update", "new-update", { id: p.id, k: "btn-f" })}
  {B("Edit", "edit-page", { id: p.id })}
  {B("Add a domain", "new-domain", { id: p.id })}
  {B("Delete", "del-page", { id: p.id, k: "btn-d" })}
</div>
```

### Dialog: New / Edit status page (`pageForm`)

Titles: **"New status page"** (`new-page`, `need("member")`) and **"Edit status page"** (`edit-page`,
**not** role-gated in the action — only the button is hidden for viewers). Both open with
`openDlg(title, pageForm(...), true)`. Submit label: **"Create page"** when new, **"Save page"** when editing.
A hidden `<input type="hidden" name="id" value="{p ? p.id : ""}">` is appended to the form.

| # | name | label | type | default | placeholder / hint |
| --- | --- | --- | --- | --- | --- |
| 1 | `title` | "Title" | text | existing title or `""` | ph `Example Shop` |
| 2 | `slug` | "Address" | text | existing slug or `""` | ph `example-shop`; hint **"Lowercase letters, digits and hyphens. The page is at /status/…"** |
| 3 | `shows` | "Show these" | `checks` | existing components mapped to `"g:"+group` / `"m:"+monitor`, else `[]` | options: all groups as `["g:"+g.id, "Group: " + g.name]`, then all monitors as `["m:"+m.id, m.name]` |
| 4 | `published` | "Visibility" | `checks` with the single option `[["1", "Published"]]` | `["1"]` for new pages and already-published pages; `[]` for drafts | — |

**`FORMS.page`** (`// PUT /v1/status-pages`):
```js
const slug = v.slug.trim().toLowerCase(), old = db.pages.find((p) => p.id === v.id);
if (!v.title.trim() || v.title.length > 100) e.title = "1 to 100 characters.";
if (!/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(slug)) e.slug = "3 to 50 lowercase letters, digits and hyphens.";
else if (db.pages.some((p) => p.slug === slug && p !== old)) e.slug = "That address is taken.";
// …
const components = v.shows.map((x) => x[0] === "g"
  ? { name: groupName(x.slice(2)), group: x.slice(2) }
  : { name: mon(x.slice(2)).name, monitor: x.slice(2) });
const data = { title: v.title.trim(), slug, published: v.published.length > 0, components };
if (old) Object.assign(old, data);
else db.pages.push({ id: nid("sp"), subscribers: 0, domains: [], updates: [], ...data });
done("status_page.put", slug, old ? "Page saved." : "Page created.");
```
Messages: **"1 to 100 characters."**, **"3 to 50 lowercase letters, digits and hyphens."**,
**"That address is taken."**, toasts **"Page saved."** / **"Page created."**.
Component `name` is **snapshotted at save time** from the group/monitor name.

**`ACT["del-page"]`** (no role check in the action):
`ask("Delete this status page? Its subscribers are removed with it.", "Delete page", …)` → filter,
`done("status_page.delete", id, "Deleted.")`.

### Dialog: Post an update

`ACT["new-update"] = (el) => need("member") && openDlg("Post an update", form("update", [...], "Post, and mail subscribers", '<input type="hidden" name="id" value="{el.dataset.id}">'), true)`

Dialog title **"Post an update"**, submit **"Post, and mail subscribers"**.

| # | name | label | type | options | default | width |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `state` | "State" | select | `["investigating","identified","monitoring","resolved"].map(x => [x, cap(x)])` → labels "Investigating", "Identified", "Monitoring", "Resolved" | `"investigating"` | `half` |
| 2 | `inc` | "About incident" | select | `[["", "None"], ...db.incidents.slice(0, 8).map(i => [i.id, i.id + ", " + i.name])]` | `el.dataset.x` | `half` |
| 3 | `title` | "Title" | text, ph `Errors at checkout` | — | — | full |
| 4 | `body` | "What is happening" | `textarea`, ph **"Say what is affected, what you are doing, and when you will write again."** | — | — | full |

- The incident select lists **at most the 8 most recent incidents**, labelled `{incidentId}, {incidentName}`,
  with a leading **"None"** option whose value is `""`.
- The preselected incident comes from `el.dataset.x`. When the button is pressed from the status-page
  card (`B("Post an update", "new-update", { id: p.id, k: "btn-f" })`) there is **no `data-x`**, so `v`
  is `undefined` and nothing is preselected (the browser falls back to the first option, "None").
  **UNCLEAR:** whether another call site passes `x`; within this range none does.

**`FORMS.update`** (`// POST /v1/status-pages/{id}/updates`):
```js
if (!v.body.trim() || v.body.length > 5000) return fail(f, { body: "1 to 5000 characters." });
p.updates.unshift({ id: nid("upd"), state: v.state, title: v.title.trim(), body: v.body.trim(), at: now(), inc: v.inc });
done("status_page.update", p.slug, "Posted. " + p.subscribers + " subscribers are being mailed in batches.");
```
Error **"1 to 5000 characters."**; toast `Posted. {n} subscribers are being mailed in batches.`
Updates are **prepended** (newest first). Title is optional.

### Dialog: Add a domain

`ACT["new-domain"] = (el) => need("admin") && openDlg("Use your own domain", form("domain", [{ n: "host", l: "Hostname", ph: "status.example.com" }], "Add domain", hiddenId))`

Dialog title **"Use your own domain"**, one field **"Hostname"** (placeholder `status.example.com`),
submit **"Add domain"**. Admin-only.

**`FORMS.domain`** (`// POST /v1/status-pages/{id}/domains`):
```js
const host = v.host.trim().toLowerCase();
if (!plan().domain) return fail(f, { _: "A status page on your own domain needs the pro plan." });
if (!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(host)) return fail(f, { host: "A hostname like status.example.com." });
const token = "uptime-verify=" + hash(host).toString(16) + hash(host + "x").toString(16);
db.pages.find((p) => p.id === v.id).domains.push({ id: nid("dom"), host, state: "pending", token });
audit("status_page.domain", host);
render();
openDlg("Create this DNS record", …);
```
Plan gate message (form-level `_`): **"A status page on your own domain needs the pro plan."**
Host message: **"A hostname like status.example.com."**

Second dialog, title **"Create this DNS record"**:
```html
<p class="lede2">We look for it every minute for a day. Then we ask the CDN for a certificate and the domain goes live.</p>
{kv([["Type", "TXT"], ["Name", "<code>_uptime.{esc(host)}</code>"], ["Value", "<code>{token}</code>"]])}
<div class="fa">
  {B("Copy the value", "copy", { x: token, i: "copy" })}
  <button class="btn btn-t btn-s" type="button" data-act="close">Done</button>
</div>
```
Copy verbatim: **"We look for it every minute for a day. Then we ask the CDN for a certificate and the
domain goes live."**, kv keys **"Type" / "Name" / "Value"**, value **"TXT"**, record name
`_uptime.{host}`, buttons **"Copy the value"** and **"Done"**.

**`ACT["check-domain"]`** (demo): sets `d.state = "live"`, `toast("Record found. " + d.host + " is live.", "ok")`, `render()`.

## 12.2 Public status page `VIEWS.status` (lines 1181–1196)

Route: `#/status/{slug}`; `r.a` is the slug.

### Not found

When no page matches the slug, the whole chrome is dropped via `bare(...)`:
```html
<h1>No status page lives here.</h1>
<p class="lede">The address may be wrong, or the page was deleted.</p>
```
Strings verbatim: **"No status page lives here."** and **"The address may be wrong, or the page was deleted."**

### Derived state

```js
const t = now();
const comps = p.components.map((c) => {
  const ms = compMons(c);
  const maint = ms.some((m) => db.windows.some((w) => covers(w, m) && winNow(w).state === "active"));
  const s = maint ? "maintenance"
          : ms.some((m) => mstat(m) === "down") ? "down"
          : ms.some((m) => mstat(m) === "degraded") ? "degraded" : "up";
  return { name: c.name, ms, s };
});
const worst = comps.some(c => c.s === "down") ? "down"
            : comps.some(c => c.s === "degraded") ? "degraded"
            : comps.some(c => c.s === "maintenance") ? "maintenance" : "up";
const ids = comps.flatMap((c) => c.ms.map((m) => m.id));
const WORD = { up: "Operational", degraded: "Degraded", down: "Outage", maintenance: "Under maintenance" };
const BAN = { up: ["", "All systems operational"], degraded: ["warn", "Degraded performance"],
              down: ["bad", "Outage"], maintenance: ["quiet", "Under maintenance"] }[worst];
const past = db.incidents.filter((i) => i.severity === "critical" && ids.includes(i.monitor)
             && i.started > t - 90 * DAY && !i.quiet);
```

Precedence for the **component** state: maintenance beats down beats degraded beats up.
Precedence for the **banner**: down beats degraded beats maintenance beats up (different order!).
Past incidents are **critical only**, **not quiet**, within the last **90 days**, on any monitor shown
on the page. No cap on the count.

### Markup, in DOM order

```html
<div class="pub">
  <header class="row sb">
    <h1>{esc(p.title)} status</h1>
    <div class="row">
      <a class="btn btn-t btn-s" href="#/status-pages">Back to the console</a>
      {THEME_B}
    </div>
  </header>
  <main id="main" class="stack">
```

1. `<h1>` text is `{title} status` — the literal word **" status"** is appended.
2. Back link label: **"Back to the console"**, an `<a>` styled as `btn btn-t btn-s`, href `#/status-pages`.
3. `THEME_B` is the shared theme-toggle button (depends on `html[data-theme]`; defined in the base spec).
4. Draft banner, only when `!p.published`:
   ```html
   <p class="note">This page is a draft. Only your team sees it until it is published.</p>
   ```
5. Status banner + freshness line:
   ```html
   <p class="sp-ban {BAN[0]}"><i></i>{BAN[1]}</p>
   <p class="lab">Updated {hms(t)}. This page is served from a snapshot, so it loads even when the monitoring itself is in trouble.</p>
   ```
   - Banner tone class is `""` (none) for up, `warn`, `bad`, or `quiet`. The empty `<i></i>` is the dot/icon slot — keep it.
   - Banner text, exactly one of: **"All systems operational"**, **"Degraded performance"**, **"Outage"**, **"Under maintenance"**.
   - Freshness copy: `Updated {HH:MM:SS}.` then **"This page is served from a snapshot, so it loads even when the monitoring itself is in trouble."** `hms(t)` is clock-dependent → client component / hydration-safe.
6. Components section:
   ```html
   <section>
     <!-- per component -->
     <div class="sp-row">
       <div class="sp-l">
         <b>{esc(c.name)}</b>
         <span><span class="{TONE[c.s] || ""}">{WORD[c.s]}</span> <span class="mono lab">{pct(upPct(c.ms, t - 90 * DAY, t))}</span></span>
       </div>
       <div class="ubars" role="img" aria-label="Uptime of {esc(c.name)}, last 90 days">{dayBars(c.ms)}</div>
     </div>
     <!-- when there are no components: -->
     <p class="lab">Nothing is shown on this page yet.</p>
     <div class="axis-row"><span>90 days ago</span><span>today</span></div>
   </section>
   ```
   - Status word: **"Operational" / "Degraded" / "Outage" / "Under maintenance"**, wrapped in a span
     whose class is `TONE[state]` (falling back to `""`).
   - Uptime percentage over exactly the last 90 days: `pct(upPct(c.ms, t - 90 * DAY, t))`, rendered in
     `<span class="mono lab">`. There is a literal space between the status word span and the percentage span.
   - **90-day uptime bars**: `dayBars(c.ms)` inside `<div class="ubars" role="img" aria-label="Uptime of {name}, last 90 days">`.
     The bar strip is a single image to assistive tech — the individual bars must NOT be focusable or
     separately labelled. (`dayBars` itself is defined outside this range; it returns one element per day.)
   - **Axis row** is rendered **once per section, after all component rows** (not per row), and is
     rendered even when there are no components:
     `<div class="axis-row"><span>90 days ago</span><span>today</span></div>` — labels **"90 days ago"** and **"today"** (lowercase "today").
   - No-components fallback copy: **"Nothing is shown on this page yet."**
7. Updates section — rendered **only when `p.updates.length`**:
   ```html
   <section><h2>Updates</h2>
     <ol class="tline">
       <li class="{u.state === "resolved" ? "" : "late"}">
         <time>{dt(u.at)}</time>
         <div><b>{esc(u.title || "Update")} {chip(cap(u.state))}</b><span>{esc(u.body)}</span></div>
       </li>
     </ol>
   </section>
   ```
   Heading **"Updates"** (`<h2>`). Identical `<li>` markup to the admin card — share one component.
   Order is as stored (newest first, since `FORMS.update` unshifts).
8. Past incidents section — **always rendered**:
   ```html
   <section><h2>Past incidents</h2>
     <ol class="tline">
       <li class="quiet">
         <time>{dayS(i.started).replace(/^\w+,? /, "")}</time>
         <div><b>{esc(i.name)}</b><span class="lab">{hms(i.started)}{i.resolved ? " to " + hms(i.resolved) + ", " + dur(i.resolved - i.started) : ", ongoing"}</span></div>
       </li>
     </ol>
     <!-- or -->
     <p class="lab">No incidents in the last 90 days.</p>
   </section>
   ```
   - Heading **"Past incidents"**.
   - The `<time>` strips a leading weekday from `dayS()` using `/^\w+,? /` (removes e.g. `"Mon, "` or `"Mon "`).
   - Duration line: `{HH:MM:SS} to {HH:MM:SS}, {dur}` when resolved, else `{HH:MM:SS}, ongoing` — literal
     tail **", ongoing"**.
   - Every item carries the class `quiet`.
   - Empty copy: **"No incidents in the last 90 days."**
9. Subscribe section:
   ```html
   <section class="box pad">
     <h2>Get updates by email</h2>
     <form class="row" data-form="subscribe" novalidate style="margin-top:10px">
       <input class="in q" name="email" id="sub-e" type="email" placeholder="you@example.com" aria-label="Email address">
       <button class="btn btn-f btn-s" type="submit">Subscribe</button>
       <span class="errm" data-err="email" style="flex:1 1 100%"></span>
     </form>
   </section>
   ```
   Heading **"Get updates by email"**, placeholder `you@example.com`, `aria-label="Email address"`,
   input id `sub-e`, submit **"Subscribe"**. Inline styles: form `margin-top:10px`, error span `flex:1 1 100%`.
10. Footer:
    ```html
    <p class="micro">Monitored by <a href="{HOME_URL}">Upcause</a>.</p>
    ```
    Copy **"Monitored by Upcause."** with "Upcause" linked to `HOME_URL`; the trailing period is outside the link.

Closing tags: `</main></div>`.

**`FORMS.subscribe`**:
```js
if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail(f, { email: "That does not look like an email address." });
f.outerHTML = `<p class="note" style="margin-top:10px">Check your inbox. We sent a link to confirm your subscription.</p>`;
```
Error **"That does not look like an email address."**; success replaces the form with
**"Check your inbox. We sent a link to confirm your subscription."** in a `<p class="note">` with
`margin-top:10px`. Source comment: `// POST /status/{slug}/subscribe. The answer is the same whether
or not the address was already on the list.` — i.e. **no enumeration**: never reveal whether the
address was already subscribed. In React, model this as local `submitted` state replacing the form.

---

## 13. Cross-cutting notes for the port

1. **Ancestor-state selectors in this range**
   - `.pub` wraps the entire public page and is the styling root for `.sp-ban`, `.sp-row`, `.sp-l`,
     `.ubars`, `.axis-row`, `.tline`, `.micro`.
   - `THEME_B` reads/writes `html[data-theme]` — client-only, must not render a mismatched icon during SSR.
   - `div.checks[hidden]` in the policy editor (integration targets hide the channel checkboxes).
   - `.tline > li.late` (unresolved update) and `.tline > li.quiet` (past incident) are tone modifiers.
   - `.sp-ban.warn`, `.sp-ban.bad`, `.sp-ban.quiet`, and `.sp-ban` with no modifier (operational).
   - Column class `hide-s` hides the column at the small breakpoint (used in both Integrations tables
     and the Maintenance table).
   - `tabs("on-call", …)` sets `aria-current` on the active tab (see the primitives spec).
2. **Role gating is inconsistent in the source** — reproduce it exactly rather than normalising:
   - Schedules card footer buttons render for everyone; the actions call `need("member")`.
   - The schedules empty-state action is ungated.
   - `edit-page`, `del-page`, `del-window`, `del-override`, `del-contact`, `test-int` have **no** role
     check in the action handler.
3. **Destructive actions without a confirm**: `del-override`, `del-contact`, `del-window`. With a
   confirm: `del-schedule`, `del-policy`, `del-integration` (`del-int`), `del-page`.
4. **Audit keys emitted** (first arg of `done`/`audit`): `schedule.put`, `schedule.delete`,
   `schedule.override`, `schedule.override_delete`, `policy.put`, `policy.delete`,
   `integration.create`, `integration.delete`, `window.create`, `window.delete`, `status_page.put`,
   `status_page.delete`, `status_page.update`, `status_page.domain`.
5. **API endpoints documented in comments**: `PUT /v1/schedules`, `PUT /v1/policies` (whole document),
   `POST /v1/me/contacts`, `POST /v1/integrations`, `POST /v1/integrations/{id}/test`,
   `POST /v1/maintenance-windows`, `PUT /v1/status-pages`, `POST /v1/status-pages/{id}/updates`,
   `POST /v1/status-pages/{id}/domains`, `POST /status/{slug}/subscribe`.
6. **Time units**: policy step `wait` is **seconds** in state, **minutes** in the input.
   Schedule `handoff` is **minutes since local midnight** in state, `HH:MM` in the input.
   Shift/override/window boundaries are **epoch milliseconds**.

---

## 14. Proposed React component trees (Next.js 16 + React 19 + CSS Modules)

Convention below: `(s)` = server component, `(c)` = `"use client"`. Anything that touches `now()`,
`Intl`, `Math.random`, `matchMedia` or `localStorage` must be `(c)` or guarded behind an effect.

### 14.1 `/on-call` — shared shell

```
app/(console)/on-call/layout.tsx (s)
└─ <PageHead title="On-call" lede="Who is told, how, and how long to wait before trying someone else." action={…} />
└─ <Tabs base="on-call" items={[["","Schedules"],["policies","Escalation policies"],["contacts","My contacts"]]} /> (c, needs aria-current)
└─ {children}
```
Header action is role- and tab-dependent; compute it in the layout from the segment, or expose a
`<PageHeadActionSlot>` that each page fills.

### 14.2 Schedules (`/on-call`)

```
SchedulesPage (c — needs now())
├─ EmptyState (s)                               // "No schedule yet"
└─ ScheduleCard (c)                      [per schedule]
   ├─ Card (s)  title={schedule.name}
   ├─ StatRow (s)
   │  ├─ Stat label="On call now" …
   │  └─ Stat label={`From ${dayS}`} …     [0–3]
   ├─ RotationSummary (s)                      // the .lab paragraph
   ├─ OverrideList (s)
   │  └─ OverrideRow (s) + RemoveOverrideButton (c)
   └─ CardFooter: AddOverrideButton (c) | DeleteScheduleButton (c)

Dialogs (portal, client):
├─ NewScheduleDialog (c)   // uses Intl timezone default
└─ AddOverrideDialog (c)
```

### 14.3 Escalation policies (`/on-call/policies`)

```
PoliciesPage (s, data) → PolicyCard (s) [per policy]
├─ CardTitle + DefaultChip
├─ PolicyFlow (s) <ol class="pflow">
│  └─ PolicyStepTile (s) — step number, timing label, targets sentence, ChannelChip[]
├─ WarningRouteNote (s)
└─ PolicyFooterCopy (s) + CardFooter: EditPolicyButton (c) | DeletePolicyButton (c)

PolicyEditorDialog (c)  — holds the whole draft in useReducer; NO DOM read-back
├─ Field name / Field repeat (select) / DefaultCheckbox
├─ StepList <ol class="ed">
│  └─ StepTile
│     ├─ StepHeader (title, wait input or "Runs once, for warnings.", RemoveStepButton)
│     ├─ TargetRow [per target]
│     │  ├─ WhoSelect (onChange → reducer; hides ChannelChecks for integrations)
│     │  ├─ ChannelChecks (hidden when kind === "integration")
│     │  └─ RemoveTargetButton
│     └─ AddTargetButton
├─ AddStepButton | AddWarningRouteButton
└─ FormError role="alert" + SavePolicyButton | CancelButton
```
The vanilla version re-reads the DOM (`readDraft`) on every mutation purely because it re-renders the
dialog as a string. In React, keep `ui.draft` in a reducer; the only behaviour to preserve is that
changing the Who select **clears channels for integration targets** (`g.channels = []`).

### 14.4 My contacts (`/on-call/contacts`)

```
ContactsPage (c)
└─ TwoColumns .cols
   ├─ Column .stack
   │  ├─ Card "How to reach me"
   │  │  └─ DataTable columns=[Kind, Where, State, ""] empty={…}
   │  │     └─ ContactStateCell (c): VerifiedTag | VerifyCodeForm | SendCodeButton
   │  └─ Card "Add a phone" → AddPhoneForm (c) + Hint
   └─ Column .stack
      └─ Card "Always on" → KeyValueList + Note
         └─ LinkTelegramButton (c) → LinkTelegramDialog (c, uses hash(now()))
```
`ui.code` / `ui.tries` are per-contact ephemeral client state (a `Map` in a context or local state on
`ContactsPage`). Never persist the demo code.

### 14.5 Integrations

```
IntegrationsPage (s for the table data, c for the test action)
├─ PageHead "Integrations" + AddIntegrationButton (admin)
├─ Card "Your team's tools"
│  └─ DataTable columns=[Name, Kind, Goes to(hide-s), ""] empty={…}
│     └─ RowActions (c): SendTestButton | DeleteIntegrationButton
└─ Card "The nine channels"
   └─ DataTable columns=[Channel, Reaches(hide-s), Acknowledge from it, Plan(hide-s), For you]
      (rows derived client-side from contacts + integrations + plan)

AddIntegrationDialog (c) — conditional fields driven by the `kind` select
```

### 14.6 Maintenance

```
MaintenancePage (c — winNow() is time-dependent)
├─ PageHead "Maintenance" + NewWindowButton (member)
└─ Box section
   └─ DataTable columns=[Covers, When, Repeats(hide-s), Timezone(hide-s), State, ""] empty={…}
NewWindowDialog (c) — defaults from now()+DAY, Intl timezone on submit
```

### 14.7 Status pages (admin)

```
StatusPagesPage (s)
├─ PageHead "Status pages" + NewPageButton (member)
├─ EmptyState (s)
└─ StatusPageCard (s) [per page]
   ├─ CardTitle + PublishedTag/DraftTag
   ├─ KeyValueList: Address / Shows / Own domain / Subscribers
   │  └─ DomainRow (c) → CheckRecordButton
   ├─ UpdatesBlock (s) → UpdateTimeline (shared with the public page)
   └─ CardFooter: PostUpdateButton | EditPageButton | AddDomainButton | DeletePageButton (all c)

Dialogs: StatusPageFormDialog (c, new+edit), PostUpdateDialog (c), AddDomainDialog (c) → DnsRecordDialog (c)
```

### 14.8 Public status page (`/status/[slug]`)

```
app/status/[slug]/page.tsx (s — fetch the snapshot)
└─ <PublicStatus … />            // .pub root
   ├─ PublicHeader (s): <h1>{title} status</h1>, BackToConsoleLink, ThemeToggle (c)
   ├─ DraftNotice (s)            // only when !published
   ├─ StatusBanner (s)           // .sp-ban + tone, four fixed strings
   ├─ FreshnessLine (c)          // "Updated HH:MM:SS." — clock, hydration-guard
   ├─ ComponentsSection (s)
   │  ├─ ComponentRow (s) [per component]
   │  │  ├─ ComponentLabel: name, StatusWord (TONE class), UptimePercent (.mono .lab)
   │  │  └─ UptimeBars (s) role="img" aria-label={`Uptime of ${name}, last 90 days`}
   │  │     └─ 90 × DayBar (presentational, not focusable)
   │  ├─ NothingShownNotice (s)   // when no components
   │  └─ AxisRow (s)              // rendered once: "90 days ago" / "today"
   ├─ UpdatesSection (s)          // only when updates exist — shares UpdateTimeline
   ├─ PastIncidentsSection (s)    // always rendered, with its own empty copy
   ├─ SubscribeSection (c)        // local submitted state replaces the form
   └─ PoweredByFooter (s)         // "Monitored by Upcause."
   NotFound: StatusPageMissing (s) — bare layout, no console chrome
```

Shared leaf components worth extracting across these views: `Card`, `DataTable`,
`EmptyState`, `Stat`, `Chip`, `Tag`, `KeyValueList`, `Timeline` (`.tline` + `li.late` / `li.quiet`),
`Dialog`, `Field`, `ChecksField`, `ConditionalField` (the `show:"kind=a,b"` mechanism), `FormError`,
`ConfirmDialog`, `Toast`.
