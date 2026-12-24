# 55 — Console views: Insights, Assistant, Settings (incl. audit log)

Source of truth: `temp/index-3.html`, script sections **13. Insights** (lines 1199–1228), **14. Assistant** (lines 1230–1252), **15. Settings** (lines 1254–1305).

This document is literal. Every string, number, class name, `aria-*` value and DOM order below is taken verbatim from the source. Where the source depends on a helper that is defined outside this line range, the helper is named and its *call signature as used here* is recorded; the helper's own implementation is specified in the sibling behaviour docs (`30-home-behaviour-part1.md`, `31-home-behaviour-part2.md`).

---

## 0. Shared helpers referenced by these three views

These are called but not defined in this range. Treat each as an existing primitive; the contract below is what these views rely on.

| Helper | Used as | Contract relied on here |
| --- | --- | --- |
| `head(title, lede?)` | page header | Returns the view header block. Second arg is the lede sentence. |
| `tabs(viewKey, pairs, active)` | sub-navigation | `pairs` is `[[slug, label], …]`; `""` slug is the default tab. `active` is `r.a` (route arg). |
| `card(title, innerHTML)` | section wrapper | Titled panel. Inner HTML is passed through unescaped. |
| `table(cols, rows, empty)` | data table | `cols` = `[{h, f, r?, c?}]`; `h` = header text, `f(row)` → HTML cell, `r:1` = right-aligned/numeric, `c:"hide-s"` = hidden on small screens. `empty` is either a string or an object `{t, d, a?}` passed to the empty state. |
| `emptyState({t, d, a})` | empty panel | `t` title, `d` description, `a` action HTML. |
| `stat(label, value, sub)` | KPI tile | Three-slot stat tile. |
| `seg(uiKey, pairs)` | segmented control | Renders a segmented button group bound to `ui[uiKey]`; selecting re-renders. |
| `B(label, actionName, opts?)` | button | `opts`: `id` → `data-id`, `k` → extra class (`btn-f` filled, `btn-d` destructive, `btn-s` small, `btn-t` text), `i` → leading icon name, `x` → `data-x` payload. Emits `data-act="<actionName>"`. |
| `ic(name)` | inline icon | SVG icon markup. |
| `tag(state, label?)` | status pill | `tag("up")`, `tag("down")`, `tag("degraded")`, `tag("up", "Yes")`. |
| `chip(text)` | neutral chip | |
| `kv(pairs)` | definition list | `[[term, description], …]`. |
| `form(formName, fields, submitLabel)` | dialog form | Builds `<form data-form="formName">`. |
| `fld(fieldSpec)` | single field | Field spec keys used here: `n` name, `l` label, `t` type (`select`, `time`, `password`, `checks`), `o` options, `v` value, `w:"half"` half-width, `h` hint, `ph` placeholder. |
| `opt(pairs, selected)` | `<option>` list | |
| `openDlg(title, html, wide?)` | modal | Third arg `true` is used by **preview-report**. |
| `ask(message, confirmLabel, onConfirm)` | confirm modal | Message may contain HTML (callers pre-escape). |
| `fail(formEl, errorsByFieldName)` | form error | `_` key is the form-level error. |
| `done(action, object, toastText)` | commit + audit + toast + render | Writes the audit row, toasts, re-renders. |
| `audit(action, object)` | audit row only | |
| `toast(text, tone?)` | toast | tone `"ok"` / `"bad"`. |
| `need(role)` / `can(role)` | permission | `need` toasts and returns falsy when not permitted; `can` is a silent boolean. Roles ranked by `RANK`. |
| `me()`, `user(id)`, `actorName(actor)`, `initials(name)` | identity | |
| `plan()` | current plan object | Fields used here: `.name`, `.monitors`, `.paid`, `.min`, `.sso`, `.audit`. |
| `planCards(currentPlanId)` | plan picker | Emits buttons with `data-act="set-plan"` + `data-id`. |
| `now()` | clock | **Browser-only** (wraps `Date.now`). |
| `DAY` | ms in a day | |
| `pct(value, decimals)`, `dur(ms)`, `dt(ms)`, `dayS(ms)`, `ago(ms)`, `two(n)`, `cap(s)`, `esc(s)`, `every(seconds)`, `hostOf(url)`, `causeWords(cause)` | formatters | |
| `upPct(monitors, from, to)` | uptime % | Excludes maintenance (stated in copy). |
| `mstat(monitor)` | live monitor state | Returns `"up" \| "down" \| "degraded" \| "suspect" \| …`. |
| `mon(id)` | monitor by id | |
| `addMonitor(spec, firstRegion, flag)` | create monitor | |
| `setPaused(monitor, bool)` | pause/resume | |
| `shiftAt(schedule, t)` | current shift | Returns `{user, to}` or falsy. |
| `nid(prefix)` | id generator | |
| `hash(str)` | numeric hash | Used for the fake API secret. |
| `render()` | full re-render | |
| `$(sel)` | querySelector | |
| `REGIONS` | `{sgp, fra, iad}` → display name map | Key order drives the map and the region table. |
| `LIGHT` | monitor types that count as "light" probes | |
| `IVS` | allowed interval pairs `[[seconds, label], …]` | |
| `RANK` | role → rank map; `Object.keys(RANK).reverse()` yields the role select order | |
| `VIEWS`, `ACT`, `FORMS`, `INS` | registries | `VIEWS[name](route)` renders; `ACT[name](el)` is a `data-act` click handler; `FORMS[name](values, formEl)` is a `data-form` submit handler; `INS[name](el)` is a `data-in` change handler. |
| `ui` | client UI state | Keys touched here: `ui.days`, `ui.chat`, `ui.via`, `ui.secret`, `ui.dry`, `ui.av`. |
| `db` | in-memory store | Collections touched here: `db.monitors`, `db.incidents`, `db.groups`, `db.reports`, `db.users`, `db.me`, `db.keys`, `db.sso`, `db.audit`, `db.schedules`, `db.team`. |

---

# PART A — View: Insights (`VIEWS.insights`)

## A.1 View shell

```js
VIEWS.insights = (r) =>
  head("Insights", "Every chart reads a rollup, so a screen costs the same at 100 monitors and at 100,000.")
  + tabs("insights", [["", "Overview"], ["trends", "Trends"], ["map", "World map"], ["reports", "Reports"]], r.a)
  + (r.a === "trends" ? insTrends()
    : r.a === "map" ? insMap()
    : r.a === "reports" ? insReports()
    : insOverview());
```

Copy, verbatim:

- Page title: **`Insights`**
- Page lede: **`Every chart reads a rollup, so a screen costs the same at 100 monitors and at 100,000.`**
- Tab labels, in DOM order: **`Overview`** (slug `""`, default/fallback), **`Trends`** (`trends`), **`World map`** (`map`), **`Reports`** (`reports`).

Routes: `#/insights`, `#/insights/trends`, `#/insights/map`, `#/insights/reports`.

---

## A.2 Tab: Overview — `insOverview()`

### A.2.1 Computation (exact)

```js
const d   = +ui.days;                 // 7 | 30 | 90  (segmented control, see A.2.2)
const t   = now();
const ms  = db.monitors;

const crit = (from, to) => db.incidents.filter(
  (i) => i.severity === "critical" && !i.quiet && i.started >= from && i.started < to
);

const per = (from, to) => {
  const inc = crit(from, to);
  return {
    up:     upPct(ms, from, to),
    n:      inc.length,
    down:   inc.reduce((s, i) => s + ((i.resolved || t) - i.started), 0),
    checks: ms.reduce((s, m) =>
              s + Math.max(0, Math.floor((to - Math.max(from, m.created)) / (m.interval * 1000))), 0)
  };
};

const a = per(t - d * DAY, t);                 // current window
const b = per(t - 2 * d * DAY, t - d * DAY);   // the window immediately before it

const groups = [
  ...db.groups.map((g) => [g.name, ms.filter((m) => m.group === g.id)]),
  ["No group", ms.filter((m) => !m.group)]
].filter((x) => x[1].length);
```

Notes an implementer must preserve:

- **Incident set is filtered three ways**: `severity === "critical"`, **not** `quiet`, and `started` in `[from, to)` — half-open interval, `>= from` and `< to`.
- **Downtime** of a still-open incident counts up to *now* (`i.resolved || t`).
- **Checks run** is *synthetic*, not stored: per monitor, `floor((to - max(from, m.created)) / (m.interval * 1000))`, clamped at 0, i.e. intervals are seconds and the monitor only counts from its creation time forward.
- **Groups list** always appends a synthetic `"No group"` bucket last, then drops every bucket with zero monitors (including `"No group"` when every monitor has a group).

### A.2.2 Markup (exact)

```html
<div class="row sb">
  <!-- seg("days", [[7,"7 days"],[30,"30 days"],[90,"90 days"]]) -->
  <span class="lab">Compared with the ${d} days before. Maintenance is left out of uptime.</span>
</div>
<div class="stats">
  <!-- stat("Uptime",     pct(a.up, 3),                 "before: " + pct(b.up, 3)) -->
  <!-- stat("Incidents",  a.n,                          "before: " + b.n) -->
  <!-- stat("Downtime",   dur(a.down),                  "before: " + dur(b.down)) -->
  <!-- stat("Checks run", a.checks.toLocaleString(),    "across " + ms.length + " monitors") -->
</div>
<!-- card("Health by group", table(...)) -->
```

Segmented control `seg("days", …)` options, verbatim labels and values:

| value | label |
| --- | --- |
| `7` | `7 days` |
| `30` | `30 days` |
| `90` | `90 days` |

`ui.days` is read with `+ui.days`, so it may be stored as a string. **UNCLEAR: the initial value of `ui.days` is set outside this line range** — infer it from the `ui` initialiser (most likely `7` or `30`).

Stat tiles, in DOM order:

| # | Label (verbatim) | Value | Sub-label |
| --- | --- | --- | --- |
| 1 | `Uptime` | `pct(a.up, 3)` | `"before: " + pct(b.up, 3)` |
| 2 | `Incidents` | `a.n` (raw number) | `"before: " + b.n` |
| 3 | `Downtime` | `dur(a.down)` | `"before: " + dur(b.down)` |
| 4 | `Checks run` | `a.checks.toLocaleString()` | `"across " + ms.length + " monitors"` |

> **Hydration hazard:** `toLocaleString()` is locale/ICU dependent. Server and client must agree — either render this tile client-only, or pin the locale (`toLocaleString("en-US")`).

### A.2.3 Card "Health by group"

Card title, verbatim: **`Health by group`**.
Rows are the `groups` array of `[name, monitorsArray]` tuples.

| Col | Header (verbatim) | Cell | Align |
| --- | --- | --- | --- |
| 1 | `Group` | `<b>${esc(g[0])}</b>` | default |
| 2 | `Monitors` | `g[1].length` | `r: 1` |
| 3 | `Uptime` | `pct(upPct(g[1], t - d * DAY, t), 3)` | `r: 1` |
| 4 | `Incidents` | `crit(t - d*DAY, t).filter((i) => g[1].some((m) => m.id === i.monitor)).length` | `r: 1` |
| 5 | `Now` | `tag(...)` — see rule below | default |

"Now" tag rule, exactly:

```js
tag(
  g[1].some((m) => mstat(m) === "down") ? "down"
  : g[1].some((m) => ["degraded", "suspect"].includes(mstat(m))) ? "degraded"
  : "up"
)
```

(`suspect` collapses into the **degraded** tag — do not add a third tag.)

Empty-table string, verbatim: **`No monitors yet. Add one and its numbers show up here.`**

> Note: column 4 recomputes `crit(...)` once per row. Memoise it once per render in React.

---

## A.3 Tab: Trends — `insTrends()`

### A.3.1 Computation (exact)

```js
const t = now(), wk = 7 * DAY;

const med = (a) => {
  a = a.filter((x) => x != null).sort((x, y) => x - y);
  return a.length ? a[Math.floor(a.length / 2)] : null;
};
const show = (v) => (v == null ? "—" : dur(v));   // em-dash is U+2014

const weeks = Array.from({ length: 12 }, (_, k) => {
  const to = t - (11 - k) * wk, from = to - wk;
  const inc = db.incidents.filter(
    (i) => i.severity === "critical" && !i.quiet && i.started >= from && i.started < to
  );
  return {
    from,
    n:   inc.length,
    det: med(inc.map((i) => i.detected - i.started)),
    ack: med(inc.map((i) => (i.acked ? i.acked - i.detected : null))),
    rec: med(inc.map((i) => (i.resolved ? i.resolved - i.started : null)))
  };
});

const max = Math.max(1, ...weeks.map((w) => w.n));
```

Semantics to preserve:

- `weeks[0]` is the **oldest** (12 weeks ago), `weeks[11]` is the **current** week; `weeks[11].to === t`.
- `med` is an **upper median**: for even-length arrays it takes `a[len/2]`, the higher of the two middle values. Reproduce exactly — do not average.
- `med` sorts **numerically** (`(x, y) => x - y`), and strips `null` first.
- `det` = detected − started. `ack` = acked − **detected** (not started), `null` when never acked. `rec` = resolved − **started**, `null` when unresolved.
- `max` is floored at 1 so an all-zero chart does not divide by zero.

### A.3.2 Chart card — "Incidents a week, last 12 weeks"

Card title, verbatim: **`Incidents a week, last 12 weeks`**.

```html
<div class="bb">
  <div class="wbars" role="img" aria-label="Incidents per week">
    <!-- one <i> per week, oldest first -->
    <i class="${w.n ? "on" : ""}"
       style="height:${(100 * w.n) / max}%"
       title="Week of ${dayS(w.from)}: ${w.n}"></i>
  </div>
  <div class="axis-row">
    <span>12 weeks ago</span>
    <span>this week</span>
  </div>
</div>
```

- Bars are `<i>` elements (not divs). Class is `"on"` when `w.n > 0`, otherwise the empty string (`class=""` is still emitted).
- Height is a raw percentage with **no rounding**: `(100 * w.n) / max` + `%`.
- Each bar carries a native `title` tooltip: **`Week of ${dayS(w.from)}: ${w.n}`**.
- The bar strip is a single `role="img"` with `aria-label="Incidents per week"` — the individual bars are therefore not independently announced. Keep this.
- Axis labels, verbatim: **`12 weeks ago`** and **`this week`**.

### A.3.3 Table card — "Detect, acknowledge, recover"

Card title, verbatim: **`Detect, acknowledge, recover`**.
Rows: `weeks.filter((w) => w.n).reverse()` — weeks with at least one incident, **newest first**.

| Col | Header (verbatim) | Cell | Align |
| --- | --- | --- | --- |
| 1 | `Week of` | `dayS(w.from)` | default |
| 2 | `Incidents` | `w.n` | `r: 1` |
| 3 | `To detect` | `show(w.det)` | `r: 1` |
| 4 | `To acknowledge` | `show(w.ack)` | `r: 1` |
| 5 | `To recover` | `show(w.rec)` | `r: 1` |

Empty string, verbatim: **`No critical incident in the last 12 weeks.`**

Footnote appended **inside the same card**, after the table:

```html
<p class="lab" style="padding:0 18px 16px">Times are medians: half the incidents were faster.</p>
```

---

## A.4 Tab: World map — `insMap()`

### A.4.1 Geometry constants

`POS` maps a region key to `[cx, cy, leftPercent, topPercent, labelLeftFlag]`:

```js
const POS = {
  sgp: [568, 189, 78.9, 57.3, 1],
  fra: [377,  72, 52.4, 21.8, 0],
  iad: [205,  98, 28.5, 29.7, 1]
};
```

- `[0]`, `[1]` → SVG `cx` / `cy` inside `viewBox="0 0 720 330"`.
- `[2]`, `[3]` → CSS `left` / `top` **percentages** for the absolutely-positioned HTML label.
- `[4]` → when truthy, the label gets the extra class `lf` (left-flipped label). `sgp` and `iad` are flipped; `fra` is not.

`LAND` is the world-map outline path (`<path class="land" d="…">`). Reproduce **byte for byte**:

```
M165 5H315.1M395 5H405.1M565 5h.1M115 15H205.1M255 15H315.1M465 15H475.1M535 15H585.1M645 15h.1M35 25H225.1M255 25H315.1M395 25H425.1M495 25H715.1M25 35H185.1M205 35H225.1M255 35H285.1M315 35H325.1M385 35H425.1M445 35H715.1M35 45H165.1M205 45H215.1M265 45H275.1M375 45H705.1M45 55H55.1M95 55H175.1M215 55H235.1M355 55h.1M385 55h.1M405 55H635.1M675 55H685.1M95 65H245.1M345 65H355.1M375 65H645.1M675 65h.1M115 75H225.1M245 75h.1M355 75H645.1M115 85H235.1M365 85H415.1M435 85H625.1M645 85h.1M115 95H205.1M345 95H355.1M385 95H455.1M475 95H615.1M645 95h.1M115 105H205.1M365 105H375.1M405 105H595.1M615 105h.1M635 105h.1M125 115H195.1M345 115H385.1M405 115h.1M435 115H595.1M625 115h.1M135 125H165.1M195 125h.1M335 125H595.1M145 135H165.1M335 135H425.1M445 135H475.1M495 135H595.1M605 135h.1M155 145H165.1M185 145h.1M205 145H215.1M335 145H425.1M445 145H475.1M505 145H525.1M555 145H565.1M175 155H185.1M325 155H435.1M455 155H465.1M515 155h.1M555 155H575.1M605 155h.1M195 165h.1M215 165h.1M335 165H455.1M515 165h.1M565 165H575.1M605 165h.1M205 175H235.1M335 175H455.1M525 175h.1M565 175h.1M595 175H605.1M205 185H255.1M385 185H445.1M555 185H565.1M585 185H595.1M205 195H265.1M385 195H445.1M565 195h.1M585 195H605.1M625 195h.1M205 205H285.1M385 205H435.1M575 205H585.1M605 205h.1M635 205H655.1M205 215H285.1M385 215H435.1M595 215H605.1M655 215h.1M215 225H275.1M385 225H435.1M455 225h.1M615 225H625.1M645 225h.1M225 235H275.1M385 235H435.1M455 235h.1M605 235H645.1M225 245H275.1M395 245H425.1M455 245h.1M595 245H655.1M225 255H255.1M395 255H425.1M595 255H665.1M215 265H255.1M395 265H415.1M595 265H665.1M215 275H245.1M405 275h.1M595 275h.1M635 275H655.1M705 275h.1M215 285H235.1M645 285H655.1M715 285h.1M215 295H225.1M655 295h.1M705 295h.1M215 305H225.1M695 305h.1M215 315h.1M225 325h.1
```

It is a dot-matrix style map: a series of absolute moves (`M x y`) each followed by a horizontal line (`H x` absolute, or `h .1` relative for a single dot). Store it as an exported constant (e.g. `WORLD_LAND_PATH`) in a module, not inline in JSX.

### A.4.2 Per-region computation (exact)

```js
const rs = Object.keys(REGIONS).map((r) => {
  const ms = db.monitors.filter(
    (m) => !m.paused && m.status !== "pending" && m.regions.includes(r) && LIGHT.includes(m.type)
  );
  const bad  = ms.filter((m) => m.status === "down").length;
  const pass = ms.length ? 100 * (1 - bad / ms.length) : null;
  return {
    r,
    n: ms.length,
    pass,
    p95: ms.length
      ? Math.round((ms.reduce((s, m) => s + (m.base[r] || 180), 0) / ms.length) * 1.12)
      : 0,
    tone: pass == null || pass >= 99.5 ? "" : pass >= 90 ? "warn" : "bad"
  };
});
```

- Region order is **`Object.keys(REGIONS)`** order, not alphabetical.
- Eligible monitors: not paused, `status !== "pending"`, region in `m.regions`, and `m.type` in `LIGHT`.
- `p95` is **derived, not measured**: mean of `m.base[r]` (default `180`) × `1.12`, rounded. It is `0` when no monitors.
- `tone`: `""` when there are no monitors **or** pass ≥ 99.5; `"warn"` when 90 ≤ pass < 99.5; `"bad"` when pass < 90.

### A.4.3 Card "From where your sites are reached"

Card title, verbatim: **`From where your sites are reached`**.

```html
<div class="bb">
  <div class="map">
    <svg viewBox="0 0 720 330" role="img" aria-label="The three probe regions on a world map">
      <path class="land" d="…LAND…"/>
      <!-- per region, in REGIONS key order: halo then dot -->
      <circle class="mk-h ${tone}" cx="${POS[r][0]}" cy="${POS[r][1]}" r="11"/>
      <circle class="mk-d ${tone}" cx="${POS[r][0]}" cy="${POS[r][1]}" r="4.5"/>
    </svg>
    <!-- labels are siblings of the <svg>, inside .map, after ALL circles -->
    <span class="mk-l${POS[r][4] ? " lf" : ""}" style="left:${POS[r][2]}%;top:${POS[r][3]}%">
      ${REGIONS[r]}<b>${n ? p95 + " ms" : "idle"}</b>
    </span>
  </div>
</div>
```

- Class strings are `"mk-h " + tone` / `"mk-d " + tone`, so when `tone` is `""` there is a **trailing space** in the attribute (`class="mk-h "`). Harmless; React normalises.
- Radii: halo `11`, dot `4.5`.
- SVG `aria-label` verbatim: **`The three probe regions on a world map`** (hardcoded "three", even though the region count comes from `REGIONS`). **UNCLEAR: whether this should stay hardcoded if `REGIONS` ever grows.** Keep as-is.
- Label text = `REGIONS[r]` (display name, inserted **unescaped**) followed by a `<b>` with either `"<p95> ms"` or the literal **`idle`**.

### A.4.4 Card "Each region, last 10 minutes"

Card title, verbatim: **`Each region, last 10 minutes`**. Rows: `rs`.

| Col | Header (verbatim) | Cell | Align |
| --- | --- | --- | --- |
| 1 | `Region` | `<span class="nm"><span class="dot ${x.tone \|\| "ok"}"></span><b>${REGIONS[x.r]}</b><span class="mono lab">${x.r}</span></span>` | default |
| 2 | `Monitors checked` | `x.n` | `r: 1` |
| 3 | `Checks passing` | `pct(x.pass, 1)` | `r: 1` |
| 4 | `95th percentile` | `x.n ? x.p95 + " ms" : "—"` (U+2014) | `r: 1` |
| 5 | `In the vote` | `tag("up", "Yes")` — constant for every row, regardless of tone or monitor count | default |

- The dot class falls back to `ok` when `tone` is `""` — i.e. `dot ok`, `dot warn`, `dot bad`.
- Empty string for this table is `""` (empty) — `REGIONS` is never empty, so the empty state is unreachable.

Footnote appended inside the same card after the table:

```html
<p class="lab" style="padding:0 18px 16px">A region that fails far more often than the others, across unrelated sites, sits out of the vote until its own results recover.</p>
```

---

## A.5 Tab: Reports — `insReports()`

### A.5.1 Table

Card title, verbatim: **`Scheduled reports`**. Rows: `db.reports`.

| Col | Header (verbatim) | Cell | Extra |
| --- | --- | --- | --- |
| 1 | `Sends` | `` `<b>${r.cadence === "weekly" ? "Every Monday" : "On the 1st"}</b> at ${two(Math.floor(r.send_at / 60))}:${two(r.send_at % 60)}` `` | — |
| 2 | `Timezone` | `esc(r.tz)` | `c: "hide-s"` |
| 3 | `To` | `esc(r.recipients.join(", "))` | — |
| 4 | `Last sent` | `r.last ? dt(r.last) : "Not yet"` | `c: "hide-s"` |
| 5 | `` (blank header) | row actions, see below | — |

- `send_at` is **minutes since midnight**; rendered `HH:MM` with `two()` zero-padding.
- Cadence words, verbatim: **`Every Monday`** (weekly) / **`On the 1st`** (anything else). The literal word **` at `** sits between the bold cadence and the time.
- `Last sent` fallback, verbatim: **`Not yet`**.

Row actions cell:

```html
<div class="row" style="justify-content:flex-end">
  <!-- B("Preview", "preview-report", { id: r.id }) -->
  <!-- if can("admin"): B("Delete", "del-report", { id: r.id, k: "btn-d" }) -->
</div>
```

Button labels verbatim: **`Preview`**, **`Delete`**. Delete is admin-only.

### A.5.2 Empty state (object form)

```js
{
  t: "No report scheduled",
  d: "A weekly or monthly summary by email, for the people who answer for the numbers.",
  a: can("admin") ? B("New report", "new-report", { k: "btn-f", i: "plus" }) : ""
}
```

Verbatim: title **`No report scheduled`**, description **`A weekly or monthly summary by email, for the people who answer for the numbers.`**, action button **`New report`** (filled, `plus` icon), admin-only.

### A.5.3 Footer button

After the card: `can("admin") && db.reports.length ? B("New report", "new-report", { i: "plus" }) : ""`.
So the **`New report`** button appears below the table only when the user is an admin **and** at least one report exists (otherwise the empty state carries it). Note the footer variant is *not* `btn-f` — it is the default button style with a `plus` icon.

### A.5.4 Action `new-report`

```js
ACT["new-report"] = () => need("admin") && openDlg(
  "New scheduled report",
  form("report", [
    { n: "cadence", l: "How often", t: "select",
      o: [["weekly", "Weekly, on Monday"], ["monthly", "Monthly, on the 1st"]], v: "weekly", w: "half" },
    { n: "at", l: "Send at", t: "time", v: "09:00", w: "half" },
    { n: "to", l: "Recipients", v: me().email, h: "Up to 20 addresses, separated by commas." }
  ], "Schedule report")
);
```

Dialog title verbatim: **`New scheduled report`**. Submit label verbatim: **`Schedule report`**.

| Field | `name` | Label (verbatim) | Type | Default | Width | Hint (verbatim) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `cadence` | `How often` | select | `weekly` | half | — |
| 2 | `at` | `Send at` | `time` | `09:00` | half | — |
| 3 | `to` | `Recipients` | text | `me().email` | full | `Up to 20 addresses, separated by commas.` |

Select options verbatim: **`Weekly, on Monday`** (`weekly`), **`Monthly, on the 1st`** (`monthly`).

### A.5.5 Form `report` — validation and commit

```js
FORMS.report = (v, f) => {
  const to = v.to.split(",").map((x) => x.trim()).filter(Boolean);
  const hm = v.at.split(":").map(Number);
  if (!to.length || to.length > 20 || to.some((x) => !/^\S+@\S+\.\S+$/.test(x)))
    return fail(f, { to: "1 to 20 email addresses." });
  db.reports.push({
    id: nid("rep"),
    cadence: v.cadence,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,   // BROWSER-ONLY
    send_at: (hm[0] || 0) * 60 + (hm[1] || 0),
    recipients: to,
    last: 0
  });
  done("report.create", v.cadence, "Report scheduled.");
};   // POST /v1/reports
```

- Error message verbatim, on field `to`: **`1 to 20 email addresses.`**
- Email regex is deliberately loose: `/^\S+@\S+\.\S+$/`.
- Audit action string: `report.create`; object = the cadence value. Toast verbatim: **`Report scheduled.`**
- **Browser-only:** `Intl.DateTimeFormat().resolvedOptions().timeZone` must run in a client component (no server equivalent, and it will mismatch on hydration).
- API comment in source: `POST /v1/reports`.

### A.5.6 Action `del-report`

```js
ACT["del-report"] = (el) => {
  db.reports = db.reports.filter((r) => r.id !== el.dataset.id);
  done("report.delete", el.dataset.id, "Report deleted.");
};
```

No confirm dialog. Toast verbatim: **`Report deleted.`** Audit action: `report.delete`.

### A.5.7 Action `preview-report`

```js
ACT["preview-report"] = (el) => {
  const r = db.reports.find((x) => x.id === el.dataset.id);
  const d = r.cadence === "weekly" ? 7 : 30;
  const t = now();
  const inc = db.incidents.filter((i) => i.severity === "critical" && i.started > t - d * DAY);
  openDlg("Your " + r.cadence + " uptime report", `…`, true);
};
```

- Dialog title is `"Your " + r.cadence + " uptime report"` → renders as **`Your weekly uptime report`** / **`Your monthly uptime report`** (cadence is lowercase, not capitalised).
- Third `openDlg` arg `true` → wide/alternate dialog variant.
- **Note the incident filter here differs from Overview/Trends**: it uses `started > t - d*DAY` (strict `>`, no upper bound) and does **not** exclude `quiet` incidents. Preserve the inconsistency.

Dialog body, verbatim structure:

```html
<p class="lede2">The last ${d} days: <b>${pct(upPct(db.monitors, t - d * DAY, t), 3)}</b> uptime,
  <b>${inc.length}</b> ${inc.length === 1 ? "incident" : "incidents"},
  <b>${dur(inc.reduce((s, i) => s + ((i.resolved || t) - i.started), 0))}</b> of downtime.</p>
<!-- table -->
<p class="lab" style="margin-top:12px">This is the mail the recipients get. Maintenance windows are left out of uptime.</p>
```

Singular/plural: **`incident`** when exactly 1, **`incidents`** otherwise.

Preview table:

| Col | Header (verbatim) | Cell | Align |
| --- | --- | --- | --- |
| 1 | `Incident` | `esc(i.name)` | default |
| 2 | `Started` | `dt(i.started)` | default |
| 3 | `Lasted` | `i.resolved ? dur(i.resolved - i.started) : "open"` | `r: 1` |

Empty string verbatim: **`No incident in this period.`** Unresolved-incident cell text verbatim: **`open`**.

---

# PART B — View: Assistant (`VIEWS.assistant`)

Source section header comment, verbatim: `/* ===== 14. Assistant: plain words in, API calls out, nothing changes before Confirm ===== */`

## B.1 Intent parser — `answer(q)`

`answer` is a **pure, synchronous, local** function. There is no network call; "the assistant" is a regex cascade. It returns `{ text }` or `{ text, plan }`.

```js
function answer(q) {
  const s = q.toLowerCase();
  const w = q.match(/\b(?:watch|monitor|check)\s+(\S+\.\S+)(?:.*?\bevery\s+(\d+)\s*(s|sec|second|m|min|minute))?/i);
  …
}
```

Branches are evaluated **in this order**; the first match wins.

### B.1.1 Branch 1 — create a monitor

Regex (run against the **original-case** `q`, with `i` flag):

```
/\b(?:watch|monitor|check)\s+(\S+\.\S+)(?:.*?\bevery\s+(\d+)\s*(s|sec|second|m|min|minute))?/i
```

```js
let target = w[1].replace(/[.,;]+$/, "");
if (!/^https?:\/\//i.test(target)) target = "https://" + target;
const iv = w[2] ? (/^m/i.test(w[3]) ? +w[2] * 60 : +w[2]) : 60;
```

- Trailing `.`, `,`, `;` characters are stripped from the captured target.
- A target without a scheme is prefixed with `https://`.
- Unit: anything starting with `m` (case-insensitive) → **minutes** (`×60`); otherwise **seconds**. Default interval when no `every …` phrase: **60** seconds.

Return value:

```js
{
  text: "Here is what I would do.",
  plan: {
    summary: "Create an HTTP monitor for " + target + ", checked every " + every(iv) + ".",
    calls: [{
      method: "POST",
      path: "/v1/monitors",
      why: "the monitor you asked for",
      run: () => {
        if (db.monitors.length >= plan().monitors
            || iv < plan().min
            || !IVS.some((x) => x[0] === iv)
            || db.monitors.some((m) => m.target === target)) return false;
        addMonitor({
          name: hostOf(target), type: "http", target, interval: iv,
          regions: ["sgp", "fra", "iad"], quorum: 2, confirm: 1,
          spec: { method: "GET" }, policy: "", group: "", tags: []
        }, "sgp", false);
      }
    }]
  }
}
```

Copy verbatim: `text` = **`Here is what I would do.`**; `why` = **`the monitor you asked for`**; summary template = `Create an HTTP monitor for <target>, checked every <every(iv)>.`

`run()` returns `false` (→ "refused") when **any** of: plan monitor limit reached, interval below `plan().min`, interval not one of the allowed `IVS` values, or a monitor with the same `target` already exists. Otherwise it creates with these fixed defaults: `type: "http"`, all three regions, `quorum: 2`, `confirm: 1`, `spec: { method: "GET" }`, no policy/group/tags, `addMonitor(…, "sgp", false)`.

### B.1.2 Branch 2 — pause / resume

```js
const pm = s.match(/\b(pause|resume)\s+(.+)/);   // NOTE: run against the lowercased string
const m = db.monitors.find((x) => x.name.toLowerCase() === pm[2].trim().replace(/[.!]$/, ""));
```

- Monitor lookup is an **exact, case-insensitive, whole-name** match after trimming and stripping one trailing `.` or `!`.
- Not found → `{ text: "I could not find a monitor with that name. Use the exact name from the Monitors page." }` (verbatim).
- Found →

```js
{
  text: "Here is what I would do.",
  plan: {
    summary: cap(pm[1]) + " " + m.name + ".",            // e.g. "Pause Staging site."
    calls: [{
      method: "PATCH",
      path: "/v1/monitors/" + m.id + "?if_match=" + m.version,
      why: pm[1] === "pause" ? "paused: true" : "paused: false",
      run: () => setPaused(m, pm[1] === "pause")
    }]
  }
}
```

The path includes the optimistic-concurrency query `?if_match=<m.version>`. `why` strings verbatim: **`paused: true`** / **`paused: false`**.

### B.1.3 Branch 3 — on call

Trigger: `/on.?call/.test(s)` (matches "on call", "on-call", "oncall").

```js
db.schedules.length
  ? db.schedules.map((sc) => {
      const sh = shiftAt(sc, now());
      return sh
        ? esc((user(sh.user) || {}).name) + " is on call for " + esc(sc.name) + " until " + dayS(sh.to) + "."
        : "Nobody is on call for " + esc(sc.name) + " yet.";
    }).join(" ")
  : "There is no on-call schedule yet. Policies page named people instead."
```

Copy verbatim: `<name> is on call for <schedule> until <day>.`, `Nobody is on call for <schedule> yet.`, and the no-schedules fallback **`There is no on-call schedule yet. Policies page named people instead.`** Sentences from multiple schedules are joined with a **single space**.

### B.1.4 Branch 4 — incidents

Trigger: `/incident|broke|down|outage/.test(s)`.

```js
const open = /open|now|right/.test(s);
const list = db.incidents.filter((i) => (open ? !i.resolved : i.started > now() - 30 * DAY));
```

Result text:

```js
list.length
  ? (open ? "Open right now: " : "In the last 30 days: ")
    + list.map((i) =>
        `<a href="#/incidents/${i.id}">${i.id}</a> ${esc(i.name)} ${esc(causeWords(i.cause))}`
        + (i.resolved ? ", " + dur(i.resolved - i.started) : ", still open")
      ).join("; ")
    + "."
  : (open ? "Nothing is open. All quiet." : "No incidents in the last 30 days.")
```

Verbatim: prefixes **`Open right now: `** / **`In the last 30 days: `**; suffix **`, still open`**; empties **`Nothing is open. All quiet.`** / **`No incidents in the last 30 days.`** Items are joined with **`; `** and the whole sentence ends with **`.`**.

**The reply contains anchors** (`<a href="#/incidents/{id}">`) — see B.2 on raw-HTML rendering.

### B.1.5 Branch 5 — uptime

Trigger: `/uptime/.test(s)`.

```js
"Uptime over 30 days: " + pct(upPct(db.monitors, now() - 30 * DAY, now()), 3)
  + " across " + db.monitors.length + " monitors."
```

(The word **`monitors`** is not pluralised conditionally.)

### B.1.6 Fallback

Verbatim, with **curly quotes** (U+201C / U+201D):

```
I understand a few kinds of sentence: “watch shop.example.com every 5 minutes”, “pause Staging site”, “what broke in the last 30 days”, “open incidents”, “who is on call”, “uptime”.
```

---

## B.2 Turn rendering — `turnHTML(t, i)`

```js
const turnHTML = (t, i) => (t.role === "me"
  ? `<p class="bub me">${esc(t.text)}</p>`
  : `<div class="bub bot"><p>${t.text}</p>${t.plan ? `<div class="planc">…</div>` : ""}</div>`);
```

- **User turn** (`role === "me"`): a single `<p class="bub me">` with **escaped** text.
- **Bot turn**: `<div class="bub bot">` containing `<p>${t.text}</p>` with text inserted **unescaped** — bot replies legitimately contain `<a href="#/incidents/…">` links. In React this requires `dangerouslySetInnerHTML` **or** (preferred) restructuring `answer()` to return a token array that renders `<Link>` elements. Note the per-item pieces are already individually `esc()`-ed inside `answer()`, so the only intentional HTML is the anchor.
- `turnHTML` is called as `ui.chat.map(turnHTML)`, so `i` is the **array index** — it is the plan's identity for Confirm/Dismiss.

Plan block, exactly:

```html
<div class="planc">
  <b>${esc(t.plan.summary)}</b>
  <ul class="plan">
    <!-- one <li> per call, index k -->
    <li>
      <code>${c.method} ${esc(c.path)}</code>
      <span class="lab">${esc(c.why || "")}</span>
      <!-- only after the plan has been run: -->
      <span class="ok">done</span>       <!-- when t.plan.done[k] is truthy -->
      <span class="bad">refused</span>   <!-- when t.plan.done[k] is falsy -->
    </li>
  </ul>
  <!-- only when t.plan.done is absent: -->
  <p class="row">
    <!-- B("Confirm and run", "plan-ok", { id: String(i), k: "btn-f" }) -->
    <!-- B("Dismiss", "plan-no", { id: String(i) }) -->
    <span class="lab">Nothing changes until you confirm.</span>
  </p>
</div>
```

- `c.method` is inserted **unescaped** (it is always a literal `POST`/`PATCH`); `c.path` and `c.why` are escaped.
- Per-call result badges, verbatim: **`done`** (`.ok`) and **`refused`** (`.bad`).
- Button labels verbatim: **`Confirm and run`** (filled) and **`Dismiss`**.
- Reassurance line verbatim: **`Nothing changes until you confirm.`**
- The confirm row and the result badges are mutually exclusive: badges appear **iff** `t.plan.done` exists; the button row appears **iff** it does not.

---

## B.3 Suggested prompts — `SUGG`

```js
const SUGG = [
  "Watch https://orders.example.com every 5 minutes",
  "What broke in the last 30 days?",
  "Who is on call?",
  "Pause Staging site"
];
```

All four, verbatim, in this order. Rendered only when `ui.chat` is empty:

```html
<div class="sugg">
  <button class="chip" type="button" data-act="ask" data-x="${esc(s)}">${esc(s)}</button>
</div>
```

---

## B.4 View markup

### B.4.1 Disabled state (`!db.team.assistant`)

```js
head("Assistant")
+ `<section class="box">${emptyState({
    t: "The assistant is switched off for this team",
    d: "An owner can switch it on in Settings.",
    a: `<a class="btn btn-t btn-s" href="#/settings">Open settings</a>`
  })}</section>`
```

- `head("Assistant")` with **no lede** in this state.
- Verbatim: title **`The assistant is switched off for this team`**, description **`An owner can switch it on in Settings.`**, link text **`Open settings`** → `#/settings` (classes `btn btn-t btn-s`).

### B.4.2 Enabled state

```js
head("Assistant", "Ask in plain words. Reading needs no yes. Anything that would change something is shown first and runs only when you confirm.")
```

Page lede verbatim: **`Ask in plain words. Reading needs no yes. Anything that would change something is shown first and runs only when you confirm.`**

```html
<section class="box">
  <div class="bb">
    <div class="chat" id="chat" aria-live="polite">
      <!-- ui.chat.length ? ui.chat.map(turnHTML).join("") : the .sugg chip block -->
    </div>
    <form class="row askf" data-form="ask" novalidate>
      <input class="in" name="q" id="ask-q"
             placeholder="Watch shop.example.com every minute"
             aria-label="Your message" autocomplete="off">
      <button class="btn btn-f" type="submit"><!-- ic("send") -->Send</button>
    </form>
    <p class="lab" style="margin-top:12px">It acts with your own rights, and every action lands in the audit log as “via assistant”. Monitor names and incident summaries go to an outside model. ${db.team.tokens.toLocaleString()} of 1,000,000 tokens used this month.</p>
  </div>
</section>
```

Accessibility / attribute details that must be preserved exactly:

- `#chat` carries **`aria-live="polite"`** — new turns are announced.
- Input: `id="ask-q"`, `name="q"`, `aria-label="Your message"`, `autocomplete="off"`, placeholder verbatim **`Watch shop.example.com every minute`**.
- Form has `novalidate` and `data-form="ask"`.
- Submit button: `btn btn-f`, icon `send`, label **`Send`**.
- Footer paragraph verbatim (note the **curly quotes** around “via assistant”, and the hardcoded `1,000,000`):
  `It acts with your own rights, and every action lands in the audit log as “via assistant”. Monitor names and incident summaries go to an outside model. <N> of 1,000,000 tokens used this month.`
  `<N>` = `db.team.tokens.toLocaleString()` — **hydration hazard**, pin the locale or render client-side.

---

## B.5 Behaviour

```js
const say = (q) => {
  q = (q || "").trim();
  if (!q) return;
  ui.chat.push({ role: "me", text: q }, { role: "bot", ...answer(q) });
  db.team.tokens += 350;
  render();
  const i = $("#ask-q");
  if (i) i.focus();
};   // POST /v1/assistant/messages

FORMS.ask = (v) => say(v.q);
ACT.ask   = (el) => say(el.dataset.x);
```

- Empty/whitespace input is a no-op (no turn appended).
- **Two** turns are pushed per message: the user turn then the bot turn.
- Token meter increments by a **flat 350** per message.
- Focus is restored to `#ask-q` after the re-render — **browser-only** (`document.querySelector` + `.focus()`). In React, use a ref + `useEffect`.
- The input is **not cleared explicitly** — it is wiped by the full `render()` rebuilding the DOM. A React port must clear the controlled input value in `say()`.
- API comment in source: `POST /v1/assistant/messages`.

### Confirm-before-change flow

```js
ACT["plan-ok"] = (el) => {
  if (!need("member")) return;
  const p = ui.chat[+el.dataset.id].plan;
  ui.via = "assistant";
  p.done = p.calls.map((c) => { try { return c.run() !== false; } catch (e) { return false; } });
  ui.via = "console";
  toast(p.done.every(Boolean) ? "Done." : "The API refused a step. The plan's limits or a duplicate, most likely.",
        p.done.every(Boolean) ? "ok" : "bad");
  render();
};   // POST /v1/assistant/plans/{id}/confirm

ACT["plan-no"] = (el) => { ui.chat[+el.dataset.id].plan = null; render(); };
```

Rules an implementer must not break:

1. **Nothing mutates until Confirm.** `answer()` only *describes*; the closures in `plan.calls[].run` hold the mutation.
2. Permission gate: **`need("member")`** — viewers cannot confirm.
3. `ui.via` is set to **`"assistant"`** for the duration of the run and reset to **`"console"`** afterwards. This is what makes the resulting audit rows show "Assistant" in the audit log's **Through** column (see D.6). The reset is to the literal `"console"`, **not** to a saved previous value.
4. A call counts as **done** when `run()` returns anything other than the literal `false`; a thrown exception counts as **refused**. `undefined` (the success path of the create-monitor closure) is therefore "done".
5. `p.done` is an array of booleans parallel to `p.calls`; its presence is what switches the plan block from the confirm row to the result badges. It is never cleared.
6. Toast copy verbatim: success **`Done.`** (tone `ok`); failure **`The API refused a step. The plan's limits or a duplicate, most likely.`** (tone `bad`).
7. **Dismiss** sets `plan = null` on that turn (the bot's `text` paragraph stays); it does not remove the turn.
8. `data-id` is the chat index as a string and is read back with `+el.dataset.id`.
9. API comment in source: `POST /v1/assistant/plans/{id}/confirm`.

---

# PART C — View: Settings (`VIEWS.settings`)

## C.1 View shell

```js
VIEWS.settings = (r) => {
  if (r.a !== "keys") ui.secret = "";
  return head("Settings", esc(db.team.name) + ", on the " + plan().name + " plan.")
    + tabs("settings", [["", "Team"], ["keys", "API keys"], ["code", "Monitors as code"],
                        ["sso", "Single sign-on"], ["audit", "Audit log"],
                        ["plan", "Plan and usage"], ["groups", "Groups and tags"]], r.a)
    + ({ keys: setKeys, code: setCode, sso: setSSO, audit: setAudit,
         plan: setPlan, groups: setGroups }[r.a] || setTeam)();
};
```

- Page title verbatim: **`Settings`**. Lede: `<team name>, on the <plan name> plan.` (team name escaped, then the literal `", on the "` + plan name + `" plan."`).
- **Side effect in the render path**: navigating away from the `keys` tab clears `ui.secret`. In React, move this to an effect on the keys route (or derive it) — do not mutate during render.

Tabs in DOM order:

| slug | Label (verbatim) | Renderer |
| --- | --- | --- |
| `""` | `Team` | `setTeam` (also the fallback for unknown slugs) |
| `keys` | `API keys` | `setKeys` |
| `code` | `Monitors as code` | `setCode` |
| `sso` | `Single sign-on` | `setSSO` |
| `audit` | `Audit log` | `setAudit` |
| `plan` | `Plan and usage` | `setPlan` |
| `groups` | `Groups and tags` | `setGroups` |

---

## C.2 Tab: Team — `setTeam()`

`const adm = can("admin");`

### C.2.1 Role copy table — `ROLE_WORDS`

```js
const ROLE_WORDS = [
  ["Owner",  "Everything, including SSO, the plan, other owners and deleting the team"],
  ["Admin",  "Everything except owners, SSO and the plan"],
  ["Member", "Monitors, policies, schedules, status updates, acknowledge"],
  ["Viewer", "Read everything, change nothing"]
];
```

All four rows verbatim, in this order.

### C.2.2 Card "People"

Card title verbatim: **`People`**. Rows: `db.users`.

| Col | Header (verbatim) | Cell |
| --- | --- | --- |
| 1 | `Name` | `<span class="nm"><span class="who">${initials(u.name)}</span><span><b>${esc(u.name)}${u.id === db.me ? " (you)" : ""}</b><small>${esc(u.email)}</small></span></span>` |
| 2 | `Role` | admin **and** not self → a `<select>`; otherwise `chip(cap(u.role))` |
| 3 | `` (blank) | admin **and** not self → `B("Remove", "del-member", { id: u.id, k: "btn-d" })`; otherwise `""` |

Self marker verbatim: **` (you)`** (leading space, inside the `<b>`).

Role select markup:

```html
<select class="in sel" aria-label="Role of ${esc(u.name)}" data-in="role" data-id="${u.id}">
  <!-- opt(Object.keys(RANK).reverse().map((r) => [r, cap(r)]), u.role) -->
</select>
```

- `aria-label` is **`Role of <name>`** — per-row, must be preserved.
- Option order is `Object.keys(RANK).reverse()`, labels are `cap(role)`.
- Change handler is registered as `data-in="role"` → `INS.role`.
- Empty-table string is `""` (unreachable — there is always at least the current user).

### C.2.3 `INS.role` — change a member's role

```js
INS.role = (el) => {
  const u = user(el.dataset.id), to = el.value;
  if ((to === "owner" || u.role === "owner") && me().role !== "owner") {
    toast("Only an owner can make or change an owner.", "bad");
    return render();
  }
  u.role = to;
  audit("member.role", u.email);
  toast(u.name + " is now " + to + ".");
  render();
};   // PATCH /v1/members/{id}
```

- Guard copy verbatim: **`Only an owner can make or change an owner.`** (tone `bad`). On refusal it re-renders, which **reverts the select** to the stored role.
- Success toast: `<name> is now <role>.` (role lowercase, default tone).
- Audit action `member.role`, object = the user's email.
- API comment: `PATCH /v1/members/{id}`.

### C.2.4 `ACT["del-member"]`

```js
ACT["del-member"] = (el) => {
  const u = user(el.dataset.id);
  if (!need("admin")) return;
  if (u.role === "owner" && me().role !== "owner") return toast("Only an owner can remove an owner.", "bad");
  ask("Remove " + esc(u.name) + "? They are signed out at once, and the API keys they made stop working.",
      "Remove member",
      () => { db.users = db.users.filter((x) => x !== u); done("member.remove", u.email, "Removed."); });
};
```

- Guard copy verbatim: **`Only an owner can remove an owner.`** (tone `bad`).
- Confirm message verbatim: `Remove <name>? They are signed out at once, and the API keys they made stop working.` (name is `esc()`-ed into the message — the confirm dialog takes HTML).
- Confirm button label verbatim: **`Remove member`**. Toast verbatim: **`Removed.`** Audit action `member.remove`, object = email.

### C.2.5 Card "Invite someone" (admin only)

Rendered inside `<div class="cols eq">` as the first of two equal columns; omitted entirely for non-admins (the "What each role can do" card then sits alone in the grid).

Card title verbatim: **`Invite someone`**.

```html
<div class="bb">
  <form class="row" data-form="invite-member" novalidate>
    <input class="in q" name="email" id="inv-e" type="email"
           placeholder="name@example.com" aria-label="Email to invite">
    <select class="in sel" name="role" aria-label="Role">
      <!-- opt([["admin","Admin"],["member","Member"],["viewer","Viewer"]], "member") -->
    </select>
    <button class="btn btn-f btn-s" type="submit">Send invite</button>
    <span class="errm" data-err="email" style="flex:1 1 100%"></span>
  </form>
  <p class="hint" style="margin-top:8px">The link is valid for 7 days and works once.</p>
</div>
```

- Role options verbatim: **`Admin`**, **`Member`**, **`Viewer`**; default selection **`member`**. **Owner is deliberately not invitable.**
- Submit label verbatim: **`Send invite`**. Hint verbatim: **`The link is valid for 7 days and works once.`**
- The error slot is `<span class="errm" data-err="email">` with `style="flex:1 1 100%"` so it wraps onto its own line in the flex row.

```js
FORMS["invite-member"] = (v, f) => {
  if (!/^\S+@\S+\.\S+$/.test(v.email)) return fail(f, { email: "That is not an email address." });
  audit("member.invite", v.email.trim());
  toast("Invitation sent to " + v.email.trim() + ".", "ok");
  render();
};   // POST /v1/invites
```

- Error verbatim: **`That is not an email address.`**
- Toast: `Invitation sent to <email>.` (tone `ok`). No user row is created — only an audit entry (`member.invite`).
- API comment: `POST /v1/invites`.

### C.2.6 Card "What each role can do"

```html
<!-- card("What each role can do", `<div class="bb">${kv(ROLE_WORDS)}</div>`) -->
```

Card title verbatim: **`What each role can do`**. Body is `kv(ROLE_WORDS)` — see C.2.1.

### C.2.7 Card "Team switches"

Card title verbatim: **`Team switches`**.

```html
<div class="bb stack">
  <div class="row sb">
    <span>
      <b style="color:var(--t1);font-weight:500">Plain-English assistant</b><br>
      <span class="lab">Monitor names and incident summaries leave us for an outside model.</span>
    </span>
    <!-- B(db.team.assistant ? "Switch off" : "Switch on", "toggle-assistant") -->
  </div>
  <div class="row sb">
    <span>
      <b style="color:var(--t1);font-weight:500">Sign out everywhere</b><br>
      <span class="lab">Every browser and device signed in as you is signed out at once.</span>
    </span>
    <!-- B("Sign out everywhere", "signout-all", { k: "btn-d" }) -->
  </div>
</div>
```

- Inline style on both `<b>` elements: `color:var(--t1);font-weight:500`. Move to a CSS Module class but keep both declarations.
- Row 1 copy verbatim: title **`Plain-English assistant`**, description **`Monitor names and incident summaries leave us for an outside model.`**, button label **`Switch off`** when `db.team.assistant` is truthy, **`Switch on`** otherwise.
- Row 2 copy verbatim: title **`Sign out everywhere`**, description **`Every browser and device signed in as you is signed out at once.`**, destructive button **`Sign out everywhere`**.

```js
ACT["toggle-assistant"] = () => {
  if (!need("owner")) return;
  db.team.assistant = !db.team.assistant;
  done("team.update", "assistant", "Assistant switched " + (db.team.assistant ? "on." : "off."));
};

ACT["signout-all"] = () => ask("Sign out of every browser and device? You go back to the homepage.",
                               "Sign out everywhere", ACT.signout);
```

- Toggle is **owner-only** (`need("owner")`), even though the rest of the Team tab is admin-gated.
- Toast verbatim: **`Assistant switched on.`** / **`Assistant switched off.`** Audit action `team.update`, object `assistant`.
- Sign-out confirm message verbatim: **`Sign out of every browser and device? You go back to the homepage.`**; confirm label verbatim **`Sign out everywhere`**; on confirm it delegates to the existing `ACT.signout` (defined outside this range).

---

## C.3 Tab: API keys — `setKeys()`

### C.3.1 One-time secret banner

Rendered **above** the cards, only when `ui.secret` is set:

```html
<p class="note">Copy this key now. It is not shown again.<span class="copy"><code>${ui.secret}</code><!-- B("Copy","copy",{x: ui.secret, i:"copy"}) --></span></p>
```

Copy verbatim: **`Copy this key now. It is not shown again.`** Button label **`Copy`** with `copy` icon, carrying the secret in `data-x`. (`ACT.copy` is defined outside this range — **browser-only**, clipboard API.)

Note `ui.secret` is inserted into `<code>` **unescaped**; it is machine-generated base-36 so it is safe.

### C.3.2 Card "API keys"

Card title verbatim: **`API keys`**. Rows: `db.keys`.

| Col | Header (verbatim) | Cell | Extra |
| --- | --- | --- | --- |
| 1 | `Name` | `<b>${esc(k.name)}</b>` | — |
| 2 | `May` | `k.scopes.join(", ")` | — |
| 3 | `Last used` | `k.used ? ago(k.used) : "Never"` | `c: "hide-s"` |
| 4 | `Created` | `dayS(k.created)` | `c: "hide-s"` |
| 5 | `` (blank) | `B("Revoke", "del-key", { id: k.id, k: "btn-d" })` | — |

- `Last used` fallback verbatim: **`Never`**. Note the column header is the single word **`May`** (as in "may do").
- Revoke is shown for **every** row with no permission check in the markup; the gate is in the handler path (`del-key` → `done` → audit). **UNCLEAR: the source does not gate the Revoke button on `can("admin")`, unlike other destructive buttons in these views.** Reproduce as written.

Empty state (object form), verbatim:

```js
{ t: "No API keys",
  d: "Everything in these pages is in the API. A key lets a script do it." }
```

(No `a` action key — the create form below is always present.)

### C.3.3 Card "Create a key"

Card title verbatim: **`Create a key`**.

```html
<div class="bb">
  <form class="row" data-form="key" novalidate>
    <input class="in q" name="kname" id="key-n" placeholder="What will use it" aria-label="Key name">
    <select class="in sel" name="scope" aria-label="What it may do">
      <!-- opt([["read","Read"],["write","Read and write"],["admin","Read, write and administer"]], "read") -->
    </select>
    <button class="btn btn-f btn-s" type="submit">Create key</button>
    <span class="errm" data-err="kname" style="flex:1 1 100%"></span>
  </form>
</div>
```

- Placeholder verbatim: **`What will use it`**. `aria-label`s verbatim: **`Key name`**, **`What it may do`**.
- Scope option labels verbatim: **`Read`** (`read`), **`Read and write`** (`write`), **`Read, write and administer`** (`admin`); default `read`.
- Submit label verbatim: **`Create key`**.

```js
FORMS.key = (v, f) => {
  if (!need("admin")) return;
  if (!v.kname.trim()) return fail(f, { kname: "Say what will use it." });
  const id = nid("key");
  db.keys.push({
    id, name: v.kname.trim(),
    scopes: v.scope === "admin" ? ["read", "write", "admin"]
          : v.scope === "write" ? ["read", "write"]
          : ["read"],
    created: now(), used: 0
  });
  ui.secret = "upk_" + [1, 2, 3, 4, 5].map((k) => hash(id + k + now()).toString(36)).join("");
  audit("api_key.create", id);
  render();
};   // POST /v1/api-keys
```

- Admin-gated. Error verbatim: **`Say what will use it.`**
- Scopes are **cumulative**: `admin` → `["read","write","admin"]`, `write` → `["read","write"]`, `read` → `["read"]`. This is what the "May" column prints, joined with `", "`.
- Secret format: literal prefix **`upk_`** + five base-36 `hash(id + k + now())` chunks concatenated with no separator.
- **No toast** on success — the one-time secret note is the feedback. Audit action `api_key.create`, object = the key id (not the name).
- API comment: `POST /v1/api-keys`.

```js
ACT["del-key"] = (el) => ask("Revoke this key? Anything using it stops working.", "Revoke key",
  () => { db.keys = db.keys.filter((k) => k.id !== el.dataset.id); done("api_key.delete", el.dataset.id, "Revoked."); });
```

Confirm message verbatim: **`Revoke this key? Anything using it stops working.`** Confirm label verbatim: **`Revoke key`**. Toast verbatim: **`Revoked.`** Audit action `api_key.delete`.

---

## C.4 Tab: Monitors as code — `setCode()`

### C.4.1 The sample file

Built with `JSON.stringify(obj, null, 2)` — two-space indent. Rendered output, verbatim:

```json
{
  "groups": [
    {
      "key": "shop",
      "name": "Shop"
    }
  ],
  "monitors": [
    {
      "key": "nightly-backup",
      "type": "cron",
      "name": "Nightly backup",
      "interval_s": 86400,
      "spec": {
        "grace_s": 1800
      }
    },
    {
      "key": "orders-api",
      "type": "http",
      "name": "Orders API",
      "target": "https://api.example.com/v1/orders",
      "interval_s": 60,
      "group": "shop",
      "policy": "Checkout"
    }
  ]
}
```

Key order matters (it is the object literal's order). Rendered as `<pre class="ev">${esc(file)}</pre>` inside `card("uptime.json", …)` — card title verbatim **`uptime.json`**.

### C.4.2 The CLI snippet

Source comment, verbatim and worth keeping in the port:

```
// Kept on one line, with \n for the line breaks, so an editor that re-indents this file cannot shift the commands.
```

Rendered text, verbatim (note the Unicode ellipsis `…` U+2026, and the column alignment created by multiple spaces):

```
export UPTIME_API_URL=https://app.example.net
export UPTIME_API_KEY=upk_…

uptime plan  -f uptime.json    # what would change
uptime apply -f uptime.json    # do it
```

Exact spacing: `uptime plan` has **two** spaces before `-f`; `uptime apply` has **one**. Both have **four** spaces before the `#` comment.

### C.4.3 Layout

```html
<div class="cols eq">
  <!-- card("uptime.json", `<div class="bb"><pre class="ev">…file…</pre></div>`) -->
  <div class="stack">
    <!-- card("Plan, then apply", …) -->
    <!-- card("How it behaves", …) -->
  </div>
</div>
```

Card "Plan, then apply" (title verbatim):

```html
<div class="bb stack">
  <pre class="ev">…cli…</pre>
  <div><!-- B("Try a dry run", "dry-run", { k: "btn-f" }) --></div>
  <!-- when ui.dry: -->
  <pre class="ev">  group    shop
${mon("m_58") ? " " : "+"} monitor  nightly-backup
+ monitor  orders-api

1 to create, nothing to change, nothing to delete.</pre>
</div>
```

Dry-run output details, exactly:

- Line 1: two leading spaces, then `group`, then **four** spaces, then `shop`.
- Line 2: a single marker char — **`" "`** (space) if `mon("m_58")` exists, otherwise **`"+"`** — then a space, `monitor`, **two** spaces, `nightly-backup`.
- Line 3: `+ monitor  orders-api` (`+`, space, `monitor`, two spaces, name).
- Line 4: blank.
- Line 5, verbatim: **`1 to create, nothing to change, nothing to delete.`**
  **UNCLEAR: this summary line is hardcoded to "1 to create" even when the marker logic implies two creations.** Reproduce verbatim; do not compute it.
- Button label verbatim: **`Try a dry run`** (filled).

```js
ACT["dry-run"] = () => { ui.dry = true; render(); };   // POST /v1/apply?dry_run=true
```

`ui.dry` is **write-once per session** — nothing in this range ever resets it. API comment: `POST /v1/apply?dry_run=true`.

Card "How it behaves" (title verbatim), body `kv([...])`, all five pairs verbatim and in order:

| Term | Description |
| --- | --- |
| `Identity` | `The key in the file` |
| `Dry run` | `Returns the plan, changes nothing` |
| `A failure` | `Stops the run and lists what was done` |
| `In these pages` | `Things made by a file are read-only` |
| `Bulk import` | `The same file, with many monitors` |

---

## C.5 Tab: Single sign-on — `setSSO()`

```js
const ok = plan().sso, c = db.sso || {};
```

### C.5.1 Upsell note (only when `!ok`)

```html
<p class="note">Single sign-on needs the business plan. You are on ${plan().name}. <a href="#/settings/plan">See the plans</a></p>
```

Verbatim: **`Single sign-on needs the business plan. You are on <plan name>. `** + link text **`See the plans`** → `#/settings/plan`. Note `plan().name` is inserted unescaped and there is **no trailing period after the link**.

### C.5.2 Card "OpenID Connect"

Card title verbatim: **`OpenID Connect`**.

```html
<div class="bb">
  <form class="f" data-form="sso" novalidate>
    <!-- fields, via fld() -->
    <p class="errm" data-err="_" role="alert"></p>
    <div class="fa">
      <button class="btn btn-f" type="submit"${ok ? "" : ` disabled style="opacity:.5"`}>Save connection</button>
    </div>
  </form>
</div>
```

Fields, in DOM order:

| # | `n` | Label (verbatim) | Type | Prefill `v` | Placeholder `ph` | Width |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `issuer` | `Issuer` | text | `c.issuer` | `https://login.example.com` | full |
| 2 | `client_id` | `Client id` | text | `c.client_id` | — | `half` |
| 3 | `client_secret` | `Client secret` | `password` | *(none — never echoed)* | `c.issuer ? "Leave empty to keep the stored one" : ""` | `half` |
| 4 | `domains` | `Email domains that may sign in` | text | `(c.domains \|\| []).join(", ")` | `example.com` | full |
| 5 | `enforced` | `Passwords` | `checks` | `c.enforced ? ["1"] : []` | — | full |

- Field 3's placeholder is conditional: when a connection already exists (`c.issuer` truthy) it reads verbatim **`Leave empty to keep the stored one`**; otherwise it is empty. The stored secret is **never** sent back to the form.
- Field 5 is a checkbox group with exactly one option, value `"1"`, label verbatim:
  **`Refuse passwords for this team: everyone signs in through the identity provider`**
- Form-level error slot: `<p class="errm" data-err="_" role="alert">` — `role="alert"` must be kept.
- Submit label verbatim: **`Save connection`**. When the plan lacks SSO the button gets `disabled` **and** inline `style="opacity:.5"`.

### C.5.3 `FORMS.sso`

```js
FORMS.sso = (v, f) => {
  if (!need("owner")) return;
  const e = {};
  if (!plan().sso)                    e._         = "Single sign-on needs the business plan.";
  if (!/^https:\/\//.test(v.issuer))  e.issuer    = "An https URL.";
  if (!v.client_id.trim())            e.client_id = "Required.";
  if (!v.domains.trim())              e.domains   = "At least one email domain.";
  if (Object.keys(e).length) return fail(f, e);
  db.sso = {
    issuer: v.issuer.trim().replace(/\/$/, ""),
    client_id: v.client_id.trim(),
    domains: v.domains.split(",").map((x) => x.trim()).filter(Boolean),
    enforced: v.enforced.length > 0
  };
  done("sso.update", db.sso.issuer, "Connection saved.");
};   // PUT /v1/sso-connections
```

- **Owner-only.**
- Error messages verbatim: form-level **`Single sign-on needs the business plan.`**; `issuer` → **`An https URL.`** (regex requires the literal `https://` prefix, case-sensitive, no trim before the test); `client_id` → **`Required.`**; `domains` → **`At least one email domain.`**
- All errors are collected and reported together.
- `issuer` is trimmed and one trailing `/` is stripped.
- `client_secret` is **never stored** by this handler — it is accepted and discarded.
- Toast verbatim: **`Connection saved.`** Audit action `sso.update`, object = the normalised issuer.
- API comment: `PUT /v1/sso-connections`.

---

## C.6 Tab: Audit log — `setAudit()`

```js
function setAudit() {
  const list = db.audit.filter((a) => ui.av === "all" || a.via === ui.av);
  return `<section class="box"><div class="bar-t">${seg("av", [["all","All"],["console","Console"],["api","API"],["code","Code"],["assistant","Assistant"]])}<span class="lab">Written in the same transaction as the change. Your plan keeps ${plan().audit > 365 ? "2 years" : plan().audit + " days"} searchable.</span></div>${table(…, list, "Nothing was changed through this door yet.")}</section>`;
}
```

### C.6.1 Filter (segmented control `seg("av", …)`)

| value | Label (verbatim) | Matches |
| --- | --- | --- |
| `all` | `All` | every row (short-circuits the filter) |
| `console` | `Console` | `a.via === "console"` |
| `api` | `API` | `a.via === "api"` |
| `code` | `Code` | `a.via === "code"` |
| `assistant` | `Assistant` | `a.via === "assistant"` — rows written while `ui.via === "assistant"` (see B.5) |

**UNCLEAR: the initial value of `ui.av` is set outside this line range** — it must be `"all"` for the default view to show everything.

### C.6.2 Retention note

```html
<span class="lab">Written in the same transaction as the change. Your plan keeps ${plan().audit > 365 ? "2 years" : plan().audit + " days"} searchable.</span>
```

Verbatim prefix: **`Written in the same transaction as the change. Your plan keeps `** then either the literal **`2 years`** (when `plan().audit > 365`) or `<plan().audit> days`, then **` searchable.`**

### C.6.3 Columns

Rows: the filtered `list`. Wrapper is `<section class="box">` with a `<div class="bar-t">` toolbar above the table (no `card()` here — the audit tab has no card title).

| Col | Header (verbatim) | Cell | Extra |
| --- | --- | --- | --- |
| 1 | `When` | `dt(a.at)` | — |
| 2 | `Who` | `<b>${esc(actorName(a.actor))}</b>` | — |
| 3 | `Through` | `chip(a.via)` | — |
| 4 | `Did` | `<span class="mono">${esc(a.action)}</span>` | — |
| 5 | `To` | `esc(a.object)` | — |
| 6 | `From` | `<span class="mono lab">${a.ip}</span>` | `c: "hide-s"` |

- The **Through** chip prints the raw `via` value (lowercase: `console`, `api`, `code`, `assistant`) — it is **not** capitalised, unlike the filter labels.
- `a.ip` is inserted **unescaped** (`${a.ip}`, no `esc`). Treat as a bug to not reproduce in React (React escapes by default anyway).
- Empty-table string verbatim: **`Nothing was changed through this door yet.`**
- Rows render in `db.audit` array order — there is **no explicit sort** here. **UNCLEAR: whether `db.audit` is maintained newest-first; `audit()` lives outside this range.**

Audit action strings written by handlers in this document (useful for fixtures): `report.create`, `report.delete`, `member.role`, `member.remove`, `member.invite`, `team.update`, `api_key.create`, `api_key.delete`, `sso.update`, `group.create`, `group.delete`.

---

## C.7 Tab: Plan and usage — `setPlan()`

```js
const p = plan();
const meter = (l, used, max) =>
  `<div><p class="row sb"><span>${l}</span><span class="mono">${used.toLocaleString()} of ${max.toLocaleString()}</span></p>` +
  `<div class="bar"><i style="--w:${max ? Math.min(100, (100 * used) / max) : 0}%"></i></div></div>`;
```

- Meter value text: `<used> of <max>`, both `toLocaleString()`-formatted (**hydration hazard** — pin the locale).
- The bar fill is driven by the **CSS custom property `--w`**, not by `width`. Value is `Math.min(100, 100*used/max)` with no rounding, suffixed `%`; `0%` when `max` is falsy.
- The `<i>` element is the fill; `.bar` is the track.

Card title: `"This month, on " + p.name` → e.g. **`This month, on Business`**.

Meters, in DOM order:

| # | Label (verbatim) | used | max |
| --- | --- | --- | --- |
| 1 | `Monitors` | `db.monitors.length` | `p.monitors` |
| 2 | `SMS, WhatsApp and calls` | `db.team.paid_sent` | `p.paid` |
| 3 | `Assistant tokens` | `db.team.tokens` | `1000000` (hardcoded, matches the Assistant footer) |

Footnote inside the card, verbatim (curly quotes U+201C/U+201D):

```html
<p class="lab">Beyond the paid allowance a delivery is skipped with the reason “quota”, and the other channels still go out.</p>
```

Then `planCards(db.team.plan)` is appended after the card.

```js
ACT["set-plan"] = (el) => {
  if (!need("owner")) return;
  db.team.plan = el.dataset.id;
  toast("Demo: the team is now on " + plan().name + ". Limits changed across the pages.", "ok");
  render();
};
```

- **Owner-only.** Toast verbatim: `Demo: the team is now on <plan name>. Limits changed across the pages.` (tone `ok`). The word **`Demo:`** is part of the copy.
- No audit entry is written for a plan change.

---

## C.8 Tab: Groups and tags — `setGroups()`

```js
const tags = {};
db.monitors.forEach((m) => m.tags.forEach((t) => (tags[t] = (tags[t] || 0) + 1)));
```

Tag counts are derived from monitors at render time; there is no tag collection in `db`. Order is **insertion order** of first appearance across `db.monitors`.

Layout:

```html
<div class="cols eq">
  <div class="stack">
    <!-- card("Groups", table(...)) -->
    <!-- card("Add a group", ...) -->
  </div>
  <!-- card("Tags", ...) -->
</div>
```

### C.8.1 Card "Groups"

Card title verbatim: **`Groups`**. Rows: `db.groups`.

| Col | Header (verbatim) | Cell | Align |
| --- | --- | --- | --- |
| 1 | `Group` | `<b>${esc(g.name)}</b>` | default |
| 2 | `Monitors` | `db.monitors.filter((m) => m.group === g.id).length` | `r: 1` |
| 3 | `` (blank) | `B("Delete", "del-group", { id: g.id, k: "btn-d" })` | default |

Empty state (object form), verbatim:

```js
{ t: "No groups yet",
  d: "A group is the unit for alert grouping, status page components and dashboards." }
```

(No permission gate on the Delete button here either.)

### C.8.2 Card "Add a group"

Card title verbatim: **`Add a group`**.

```html
<div class="bb">
  <form class="row" data-form="group" novalidate>
    <input class="in q" name="gname" id="grp-n" placeholder="Shop" aria-label="Group name">
    <button class="btn btn-f btn-s" type="submit">Add group</button>
    <span class="errm" data-err="gname" style="flex:1 1 100%"></span>
  </form>
</div>
```

Placeholder verbatim **`Shop`**; `aria-label` verbatim **`Group name`**; submit label verbatim **`Add group`**.

```js
FORMS.group = (v, f) => {
  const n = v.gname.trim();
  if (!n || n.length > 100) return fail(f, { gname: "1 to 100 characters." });
  if (db.groups.some((g) => g.name === n)) return fail(f, { gname: "That name is taken." });
  db.groups.push({ id: nid("g"), name: n, key: n.toLowerCase().replace(/\W+/g, "-") });
  done("group.create", n, "Group added.");
};   // POST /v1/groups
```

- Errors verbatim: **`1 to 100 characters.`** and **`That name is taken.`** (duplicate check is **case-sensitive, exact**).
- `key` is a slug: lowercase, every run of non-word characters replaced by a single `-` (no trimming of leading/trailing dashes — preserve this).
- Toast verbatim: **`Group added.`** Audit action `group.create`, object = the name.
- API comment: `POST /v1/groups`.

```js
ACT["del-group"] = (el) => ask("Delete this group? Its monitors stay and lose the group.", "Delete group", () => {
  db.monitors.forEach((m) => { if (m.group === el.dataset.id) m.group = ""; });
  db.groups = db.groups.filter((g) => g.id !== el.dataset.id);
  done("group.delete", el.dataset.id, "Group deleted.");
});
```

Confirm message verbatim: **`Delete this group? Its monitors stay and lose the group.`** Confirm label verbatim: **`Delete group`**. Toast verbatim: **`Group deleted.`** Monitors are **not** deleted — their `group` is set to `""`. Audit action `group.delete`, object = the group id.

### C.8.3 Card "Tags"

Card title verbatim: **`Tags`**.

```html
<div class="bb">
  <p class="row">
    <!-- for each [tag, count]: chip("#" + t + "  " + n)   ← TWO spaces between name and count -->
    <!-- when there are none: -->
    <span class="lab">No tags yet. Add them when you create or edit a monitor.</span>
  </p>
  <p class="note" style="margin-top:12px">A monitor has one group and many tags. Tags are for filters and maintenance scopes.</p>
</div>
```

- Chip text is `"#" + tag + "  " + count` — **two spaces**. Preserve them (use `white-space: pre-wrap` or a non-breaking construction; React will collapse them in normal HTML flow otherwise).
- Empty copy verbatim: **`No tags yet. Add them when you create or edit a monitor.`**
- Note copy verbatim: **`A monitor has one group and many tags. Tags are for filters and maintenance scopes.`**

---

# PART D — Cross-cutting notes for the React port

## D.1 Ancestor-state / global-state dependencies

| Dependency | Where it bites |
| --- | --- |
| `ui.days` (`seg("days", …)`) | Drives **every** number on Insights → Overview; also the lede sentence. |
| `ui.av` (`seg("av", …)`) | Audit-log filter. |
| `ui.chat` | Assistant transcript; index into it is the plan identity. |
| `ui.via` | Set to `"assistant"` around plan execution so audit rows record the source; reset to `"console"`. |
| `ui.secret` | API-key one-time secret; **cleared as a side effect of rendering any non-`keys` settings tab**. |
| `ui.dry` | Monitors-as-code dry-run output; never reset. |
| `db.team.assistant` | Gates the entire Assistant view (off → empty state). |
| `db.team.plan` → `plan()` | Gates SSO (`plan().sso`), monitor creation limits (`plan().monitors`, `plan().min`), audit retention copy (`plan().audit`), paid-delivery meter (`plan().paid`), and the Settings page lede. |
| `can("admin")` | Reports: Delete + New report. Team: role select, Remove, Invite card. |
| `can("owner")` / `need("owner")` | Assistant toggle, SSO save, plan change, and the owner-only guards in `INS.role` / `del-member`. |
| `need("member")` | Assistant plan confirmation. |
| `db.me` | "(you)" marker and the self-row role/remove suppression. |
| `r.a` (route arg) | Active tab for both Insights and Settings. |

## D.2 Browser-only — must live in client components

- `now()` (`Date.now`): every Insights window, the Assistant's incident/on-call answers, `created`/`used` timestamps, the API-key secret.
- `Intl.DateTimeFormat().resolvedOptions().timeZone` — `FORMS.report`.
- `toLocaleString()` — "Checks run" stat, Assistant token footer, both numbers in every plan meter.
- `$("#ask-q").focus()` after `say()`.
- Clipboard (`ACT.copy`) for the one-time API-key secret.
- Native `title` tooltips on the trends bars (no JS, but hover-only — consider an accessible alternative while keeping the attribute).
- All formatters that produce dates/times (`dt`, `dayS`, `ago`) are locale/timezone sensitive — render client-side or pass a fixed locale + tz.

## D.3 Raw-HTML insertion points (need `dangerouslySetInnerHTML` or restructuring)

1. Assistant bot turn body (`<p>${t.text}</p>`) — contains `<a href="#/incidents/{id}">`.
2. `c.method` in the plan list (always a literal verb).
3. `REGIONS[x.r]` in the map labels and the region table.
4. `ui.secret` inside `<code>`.
5. `a.ip` in the audit **From** column.
6. `plan().name` in the SSO upsell note.
7. `initials(u.name)` in the People table avatar.

Everything else goes through `esc()`.

## D.4 Inline styles to move into CSS Modules (keep every declaration)

- `padding:0 18px 16px` on the two Insights footnote `<p class="lab">` elements.
- `justify-content:flex-end` on the Reports row-action container.
- `left:<x>%;top:<y>%` on `.mk-l` map labels — **dynamic**, keep as inline style or CSS variables.
- `height:<n>%` on `.wbars > i` — dynamic.
- `--w:<n>%` on `.bar > i` — dynamic custom property.
- `margin-top:12px` on the Assistant footer, the preview-report footnote and the Tags note.
- `margin-top:8px` on the invite hint.
- `flex:1 1 100%` on the four inline `.errm` slots (`invite-member`, `key`, `group`, and the reports form's errors).
- `color:var(--t1);font-weight:500` on the two Team-switches `<b>` labels.
- `opacity:.5` on the disabled SSO submit.

## D.5 Form registry mapping

| `data-form` | Handler | Submit label | Fields | API comment |
| --- | --- | --- | --- | --- |
| `report` | `FORMS.report` | `Schedule report` | `cadence`, `at`, `to` | `POST /v1/reports` |
| `ask` | `FORMS.ask` | `Send` | `q` | `POST /v1/assistant/messages` |
| `invite-member` | `FORMS["invite-member"]` | `Send invite` | `email`, `role` | `POST /v1/invites` |
| `key` | `FORMS.key` | `Create key` | `kname`, `scope` | `POST /v1/api-keys` |
| `sso` | `FORMS.sso` | `Save connection` | `issuer`, `client_id`, `client_secret`, `domains`, `enforced` | `PUT /v1/sso-connections` |
| `group` | `FORMS.group` | `Add group` | `gname` | `POST /v1/groups` |

All six forms carry `novalidate` — validation is entirely in the handler.

## D.6 Action registry mapping

| `data-act` | Gate | Confirm? | API comment |
| --- | --- | --- | --- |
| `new-report` | `need("admin")` | opens the form dialog | — |
| `del-report` | none | **no** | — |
| `preview-report` | none | opens a wide dialog | — |
| `ask` | none | no | — |
| `plan-ok` | `need("member")` | the plan block *is* the confirm | `POST /v1/assistant/plans/{id}/confirm` |
| `plan-no` | none | no | — |
| `del-member` | `need("admin")` + owner guard | yes — `Remove member` | — |
| `toggle-assistant` | `need("owner")` | no | — |
| `signout-all` | none here | yes — `Sign out everywhere` | — |
| `del-key` | none in markup | yes — `Revoke key` | — |
| `dry-run` | none | no | `POST /v1/apply?dry_run=true` |
| `set-plan` | `need("owner")` | no | — |
| `del-group` | none in markup | yes — `Delete group` | — |
| `copy` | none | no | — |

`INS` (change) handlers: `role` → `INS.role` (`PATCH /v1/members/{id}`).

---

# PART E — Proposed React component trees

Conventions: `.tsx` + co-located `.module.css`; server components by default, `"use client"` marked. All view state (`ui.*`) lives in a client store (Zustand/Context) because every tab reads or writes it. Data (`db.*`) is passed down as props from a single loader so the derived numbers are computed once.

## E.1 Insights

```
app/(console)/insights/[[...slug]]/page.tsx            (server: resolves tab from slug)
└── <InsightsView route={{a}}>                         "use client" (reads ui.days)
    ├── <PageHead title="Insights" lede="Every chart reads a rollup, …" />
    ├── <Tabs name="insights" items={INSIGHTS_TABS} active={a} />
    └── tab switch
        ├── <InsightsOverview>
        │   ├── <Row justify="between">
        │   │   ├── <Segmented name="days" options={DAY_OPTIONS} />      // 7 / 30 / 90
        │   │   └── <Label>Compared with the {d} days before. …</Label>
        │   ├── <StatGrid>                                              // .stats
        │   │   └── <Stat label value sub /> × 4
        │   └── <Card title="Health by group">
        │       └── <DataTable columns={HEALTH_COLS} rows={groups}
        │                      empty="No monitors yet. …" />
        │           └── <StatusTag state="up|degraded|down" />          // "Now" cell
        ├── <InsightsTrends>
        │   ├── <Card title="Incidents a week, last 12 weeks">
        │   │   └── <WeekBars weeks={weeks} max={max} />                // role="img"
        │   │       ├── <i class={on} style={{height}} title=… /> × 12
        │   │       └── <AxisRow left="12 weeks ago" right="this week" />
        │   └── <Card title="Detect, acknowledge, recover">
        │       ├── <DataTable columns={DAR_COLS} rows={weeksDesc}
        │       │              empty="No critical incident in the last 12 weeks." />
        │       └── <Footnote>Times are medians: half the incidents were faster.</Footnote>
        ├── <InsightsMap>
        │   ├── <Card title="From where your sites are reached">
        │   │   └── <ProbeMap regions={rs}>                             // .map
        │   │       ├── <svg viewBox="0 0 720 330" role="img" aria-label="The three probe regions on a world map">
        │   │       │   ├── <path class="land" d={WORLD_LAND_PATH} />   // constants/worldMap.ts
        │   │       │   └── <RegionMarker cx cy tone /> × n             // mk-h r=11 + mk-d r=4.5
        │   │       └── <RegionLabel left top flipped name value /> × n // .mk-l[.lf]
        │   └── <Card title="Each region, last 10 minutes">
        │       ├── <DataTable columns={REGION_COLS} rows={rs} empty="" />
        │       └── <Footnote>A region that fails far more often …</Footnote>
        └── <InsightsReports>
            ├── <Card title="Scheduled reports">
            │   └── <DataTable columns={REPORT_COLS} rows={db.reports}
            │                  empty={<EmptyState t d a=<NewReportButton/> />} />
            │       └── row actions: <Button>Preview</Button> <Button danger>Delete</Button>
            └── {isAdmin && reports.length > 0 && <NewReportButton icon="plus" />}

dialogs (portal, mounted once at console layout level)
├── <NewReportDialog />        // form "report"
└── <ReportPreviewDialog />    // wide
```

Shared leaf modules: `constants/worldMap.ts` (`WORLD_LAND_PATH`, `PROBE_POS`), `lib/insights.ts` (`critIncidents`, `windowStats`, `weeklyTrends`, `regionStats`, `upperMedian`).

## E.2 Assistant

```
app/(console)/assistant/page.tsx
└── <AssistantView>                                    "use client" (ui.chat, focus, tokens)
    ├── if (!team.assistant)
    │   ├── <PageHead title="Assistant" />
    │   └── <Box><EmptyState
    │           t="The assistant is switched off for this team"
    │           d="An owner can switch it on in Settings."
    │           a={<Link className="btn btn-t btn-s" href="/settings">Open settings</Link>} /></Box>
    └── else
        ├── <PageHead title="Assistant" lede="Ask in plain words. …" />
        └── <Box><Bleed>                                            // .bb
            ├── <ChatLog id="chat" aria-live="polite">
            │   ├── empty → <SuggestionChips prompts={SUGG} onPick={say} />
            │   └── turns.map(turn =>
            │        turn.role === "me"
            │          ? <UserBubble text />                        // .bub.me, escaped
            │          : <BotBubble>                                // .bub.bot
            │              ├── <BotText html={turn.text} />         // anchors → <Link>
            │              └── turn.plan && <PlanCard index={i} plan={turn.plan}>
            │                   ├── <b>{plan.summary}</b>
            │                   ├── <ul class="plan">
            │                   │    └── <PlanCall method path why status? /> × n
            │                   │         status: "done" (.ok) | "refused" (.bad)
            │                   └── !plan.done && <ConfirmRow>
            │                        ├── <Button filled onClick={confirmPlan(i)}>Confirm and run</Button>
            │                        ├── <Button onClick={dismissPlan(i)}>Dismiss</Button>
            │                        └── <Label>Nothing changes until you confirm.</Label>
            ├── <AskForm onSubmit={say} />                          // .askf, input#ask-q, Send + send icon
            └── <Label>It acts with your own rights, … {tokens} of 1,000,000 tokens used this month.</Label>
```

Pure logic module `lib/assistant/answer.ts` exporting `answer(q, db): Reply` where
`Reply = { text: string | Token[] } & { plan?: { summary, calls: Call[], done?: boolean[] } }`
and `Call = { method, path, why, run: () => boolean | void }`. Keep `answer` pure and unit-testable; keep `run` as a closure that calls the real mutation layer, and wrap execution in the `via: "assistant"` audit scope.

## E.3 Settings

```
app/(console)/settings/[[...slug]]/page.tsx
└── <SettingsView route={{a}}>                         "use client"
    ├── useEffect(() => { if (a !== "keys") clearSecret(); }, [a])   // was a render side effect
    ├── <PageHead title="Settings" lede={`${team.name}, on the ${plan.name} plan.`} />
    ├── <Tabs name="settings" items={SETTINGS_TABS} active={a} />
    └── tab switch
        ├── <SettingsTeam>
        │   ├── <Card title="People">
        │   │   └── <DataTable columns={PEOPLE_COLS} rows={users} empty="">
        │   │        ├── <PersonCell initials name email isSelf />    // .nm / .who
        │   │        ├── <RoleCell>  <RoleSelect aria-label={`Role of ${name}`}/> | <Chip/>
        │   │        └── <Button danger>Remove</Button>
        │   ├── <Cols equal>
        │   │   ├── {isAdmin && <Card title="Invite someone"><InviteForm /><Hint>The link is valid for 7 days and works once.</Hint></Card>}
        │   │   └── <Card title="What each role can do"><KeyValue pairs={ROLE_WORDS} /></Card>
        │   └── <Card title="Team switches">
        │       ├── <SwitchRow title="Plain-English assistant" desc=… action=<Button>Switch on|off</Button> />
        │       └── <SwitchRow title="Sign out everywhere" desc=… action=<Button danger>Sign out everywhere</Button> />
        ├── <SettingsKeys>
        │   ├── {secret && <SecretNote secret />}                    // .note > .copy > <code> + Copy
        │   ├── <Card title="API keys"><DataTable columns={KEY_COLS} rows={keys} empty={<EmptyState …/>} /></Card>
        │   └── <Card title="Create a key"><CreateKeyForm /></Card>
        ├── <SettingsCode>
        │   └── <Cols equal>
        │       ├── <Card title="uptime.json"><Pre>{UPTIME_JSON_SAMPLE}</Pre></Card>
        │       └── <Stack>
        │           ├── <Card title="Plan, then apply">
        │           │    ├── <Pre>{CLI_SNIPPET}</Pre>
        │           │    ├── <Button filled onClick={dryRun}>Try a dry run</Button>
        │           │    └── {ui.dry && <Pre>{dryRunOutput}</Pre>}
        │           └── <Card title="How it behaves"><KeyValue pairs={CODE_BEHAVIOUR} /></Card>
        ├── <SettingsSSO>
        │   ├── {!plan.sso && <UpsellNote planName href="/settings/plan" />}
        │   └── <Card title="OpenID Connect"><SSOForm disabled={!plan.sso} prefill={db.sso} /></Card>
        ├── <SettingsAudit>
        │   └── <Box>
        │       ├── <Toolbar>                                        // .bar-t
        │       │    ├── <Segmented name="av" options={AUDIT_VIA_OPTIONS} />
        │       │    └── <Label>Written in the same transaction as the change. Your plan keeps {retention} searchable.</Label>
        │       └── <DataTable columns={AUDIT_COLS} rows={filtered}
        │                      empty="Nothing was changed through this door yet." />
        ├── <SettingsPlan>
        │   ├── <Card title={`This month, on ${plan.name}`}>
        │   │    ├── <Meter label="Monitors" used max />
        │   │    ├── <Meter label="SMS, WhatsApp and calls" used max />
        │   │    ├── <Meter label="Assistant tokens" used max={1_000_000} />
        │   │    └── <Label>Beyond the paid allowance a delivery is skipped with the reason “quota”, …</Label>
        │   └── <PlanCards current={team.plan} onPick={setPlan} />
        └── <SettingsGroups>
            └── <Cols equal>
                ├── <Stack>
                │   ├── <Card title="Groups"><DataTable columns={GROUP_COLS} rows={groups} empty={<EmptyState …/>} /></Card>
                │   └── <Card title="Add a group"><AddGroupForm /></Card>
                └── <Card title="Tags">
                    ├── <ChipRow>{tagEntries.map(([t,n]) => <Chip>{`#${t}  ${n}`}</Chip>)}</ChipRow>
                    │   or <Label>No tags yet. Add them when you create or edit a monitor.</Label>
                    └── <Note>A monitor has one group and many tags. Tags are for filters and maintenance scopes.</Note>
```

Shared across all three views (hoist to `components/console/`): `PageHead`, `Tabs`, `Card`, `Box`, `Bleed` (`.bb`), `Stack`, `Cols`, `Row`, `DataTable`, `EmptyState`, `Stat`/`StatGrid`, `Segmented`, `Button`, `Chip`, `StatusTag`, `Dot`, `KeyValue`, `Meter`, `Pre`, `Note`, `Hint`, `Label`, `Footnote`, `Dialog`, `ConfirmDialog`, `Toast`.
