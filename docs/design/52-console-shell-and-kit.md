# 52 — Console shell, router, UI kit, event system

Source of truth: `temp/index-3.html`, script sections **5** (small UI builders, lines 676–719), **6** (shell, router, command palette, demo, lines 721–784), **7** (plans + one-tap acknowledge, lines 786–790) and **16** (events and start, lines 1307–1338).

Everything in this document is a **string-template** implementation. The original app renders by assigning `root.innerHTML`. The Next.js rebuild must reproduce the *same DOM, same class names, same attributes, same copy* with React components. Class names are load-bearing: the CSS (documented in the 1x/2x spec files) selects on them.

Helpers referenced here but **defined in other sections** (do not re-invent them, import them):
`esc()` (HTML-escape), `cap()` (capitalise), `$`/`$$` (querySelector / querySelectorAll→Array), `initials()`, `me()`, `mon(id)`, `plan()`, `can(role)`, `db` (in-memory store), `ui` (view-state object), `audit()`, `live()`, `tick()`, `seed()`, `param()`, `breakMonitors()`, `fixAll()`, `acknowledge()`, `causeWords()`, `hostOf()`, `monitorForm()`, `every()`, `pendingYes` (module-level let), `HOME_URL`, `NAV`, `LABEL`, `TYPES`, `LIGHT`, `PLANS`, `PRICE`, `PLAN_ROWS`.

Constant values needed to read this document (from lines 360–407):

```js
const HOME_URL = "index.html";                         // your homepage file. "Sign out" goes there.
const PRICE = { free: "$0", pro: "", business: "" };   // shown on the Plans page. Leave "" until a price is set.
const LABEL = { monitors: "Monitors", incidents: "Incidents", maintenance: "Maintenance", "on-call": "On-call",
  integrations: "Integrations", "status-pages": "Status pages", insights: "Insights", assistant: "Assistant", settings: "Settings" };
const NAV = [
  ["Monitoring", [["monitors", "pulse"], ["incidents", "bell"], ["maintenance", "clock"]]],
  ["Response",   [["on-call", "users"], ["integrations", "plug"]]],
  ["Share",      [["status-pages", "page"], ["insights", "chart"]]],
  ["Workspace",  [["assistant", "spark"], ["settings", "gear"]]]
];
const LIGHT = ["http", "keyword", "tcp", "icmp", "ssl", "dns"];
```

---

## 1. Section 5 — the small UI builders (the component library)

### 1.1 `ic` — icon

```js
const ic = (n, c = "") => `<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
```

- `n` — icon name; resolves to a `<symbol id="i-{n}">` in the inline SVG sprite that lives at the top of `<body>`.
- `c` — extra class (used for `t-sun` / `t-moon` on the theme button).
- Always `aria-hidden="true"`. Never has a title.
- Note: with no `c` the class attribute is literally `class="ic "` (trailing space). Harmless; React may emit `class="ic"`.

**React**

```ts
interface IconProps { name: string; className?: string }   // <svg className={cx("ic", className)} aria-hidden><use href={`#i-${name}`} /></svg>
```
The sprite must be rendered once in the root layout (server component is fine, it is static markup) so `href="#i-…"` resolves.

### 1.2 `TONE` — the status→tone map

```js
const TONE = { up: "ok", resolved: "ok", live: "ok", verified: "ok", active: "ok",
               down: "bad", open: "bad", critical: "bad",
               degraded: "warn", suspect: "warn", acknowledged: "warn", warning: "warn" };
```
Unknown status → `""` (no tone class).

```ts
type Status = "up"|"resolved"|"live"|"verified"|"active"|"down"|"open"|"critical"|"degraded"|"suspect"|"acknowledged"|"warning";
type Tone = "ok"|"bad"|"warn"|"";
```

### 1.3 `tag` — pill with a leading dot

```js
const tag = (s, text) => `<span class="tag ${TONE[s] || ""}"><i></i>${esc(text || cap(s))}</span>`;
```
- Empty `<i></i>` is the coloured dot drawn in CSS.
- Label defaults to `cap(s)`.

```ts
interface TagProps { status: Status | string; text?: string }
```

### 1.4 `dot` — bare status dot

```js
const dot = (s) => `<span class="dot ${TONE[s] || ""}" role="img" aria-label="${cap(s)}"></span>`;
```
- `role="img"` + `aria-label` = capitalised status. **The aria-label is not escaped in the original**; status values are internal so it is safe, but React escapes anyway.

```ts
interface DotProps { status: Status | string }
```

### 1.5 `chip`

```js
const chip = (t, i) => `<span class="chip">${i ? ic(i) : ""}${esc(t)}</span>`;
```

```ts
interface ChipProps { label: string; icon?: string }
```

### 1.6 `B` — button

```js
const B = (label, act, o = {}) =>
  `<button class="btn ${o.k || "btn-t"} btn-s" type="button" data-act="${act}" data-id="${esc(o.id || "")}" data-x="${esc(o.x || "")}">${o.i ? ic(o.i) : ""}${esc(label)}</button>`;
```
- `o.k` — kind class, default `btn-t` (tertiary/ghost). Other kinds seen: `btn-f` (filled/primary), `btn-d` (danger).
- `o.i` — icon name. `o.id`, `o.x` — payload attributes read by the action handler.
- Always carries `btn-s` (small) and `type="button"`. `data-id` and `data-x` are **always present**, empty string when unused.

```ts
interface ButtonProps {
  label: string;
  kind?: "btn-t" | "btn-f" | "btn-d";     // default "btn-t"
  size?: "btn-s";                          // builder always emits btn-s
  icon?: string;
  onClick: () => void;                     // replaces data-act/data-id/data-x
}
```
In React the `data-act`/`data-id`/`data-x` triple collapses into an `onClick` closure. Keep `type="button"`.

### 1.7 `opt` — `<option>` list

```js
const opt = (items, cur) => items.map(([v, l]) =>
  `<option value="${esc(v)}"${String(v) === String(cur) ? " selected" : ""}>${esc(l)}</option>`).join("");
```
Selection compares **stringified** values. In React use `value={String(cur)}` on a controlled `<select>`, never `selected` on options.

### 1.8 `kv` — definition list

```js
const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
```
- **`k` and `v` are NOT escaped** — callers pass HTML (e.g. `tag(...)`, `<a>`) into `v`. In React, allow `ReactNode` for both.

```ts
interface KvProps { rows: Array<[key: ReactNode, value: ReactNode]> }
```

### 1.9 `card` — titled box

```js
const card = (title, body, action = "") =>
  `<section class="box"><header class="bh"><h2>${title}</h2>${action}</header>${body}</section>`;
```
- `title`, `body`, `action` are all raw HTML (unescaped).
- The `<header class="bh">` is always emitted even when `action` is empty.

```ts
interface CardProps { title: ReactNode; action?: ReactNode; children: ReactNode }
```

### 1.10 `emptyState`

```js
const emptyState = (e) => (typeof e === "string"
  ? `<p class="empty">${e}</p>`
  : `<div class="empty"><b>${e.t}</b><p>${e.d}</p>${e.a || ""}</div>`);
```
Two shapes: a bare string (rendered as `<p class="empty">`), or `{t, d, a}` — title, description, action HTML. Nothing escaped.

```ts
type EmptyStateProps = { text: ReactNode } | { title: ReactNode; description: ReactNode; action?: ReactNode };
```

### 1.11 `table`

```js
const table = (cols, rows, empty, go) => {
  const cl = (c) => { const k = [c.r && "num", c.c].filter(Boolean).join(" "); return k ? ` class="${k}"` : ""; };
  return rows.length
    ? `<div class="scroll"><table class="tbl"><thead><tr>${cols.map((c) => `<th${cl(c)}>${c.h}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${go ? ` class="go" tabindex="0" data-act="go" data-to="${go(r)}"` : ""}>${cols.map((c) => `<td${cl(c)}>${c.f(r, i)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : emptyState(empty);
};
```
- Column descriptor: `{ h: headerHTML, f: (row, index) => cellHTML, r?: true /* right-align → class "num" */, c?: "extraClass" }`.
- The class string is `"num extraClass"`, in that order, omitted entirely when both are absent. Applied to **both** `<th>` and `<td>`.
- When `go` is supplied every `<tr>` becomes `class="go" tabindex="0" data-act="go" data-to="{hash}"` — a keyboard-and-mouse-navigable row. Enter on such a row is handled in section 16.
- Wrapper `<div class="scroll">` only exists when there are rows; the empty state replaces the whole table.

```ts
interface Column<R> { header: ReactNode; cell: (row: R, i: number) => ReactNode; numeric?: boolean; className?: string }
interface TableProps<R> { columns: Column<R>[]; rows: R[]; empty: EmptyStateProps; href?: (row: R) => string }
```
In React render the clickable row as a `<tr>` with `onClick`, `onKeyDown` (Enter), `tabIndex={0}` and `className="go"` and use `router.push(href(row))`. Keep `tabindex="0"` — it is the only keyboard affordance.

### 1.12 `tabs`

```js
const tabs = (base, items, cur) => `<nav class="tabs" aria-label="Sections">${items.map(([k, l]) =>
  `<a href="#/${base}${k ? "/" + k : ""}"${(cur || "") === k ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;
```
- `base` — route segment, e.g. `"settings"`. `items` — `[key, label][]`; the first key is `""` = the default tab, which links to `#/{base}` with no trailing segment.
- Active tab marked with **`aria-current="page"`** (styling hook — see CSS spec).
- Known uses (sub-routes):
  - `tabs("on-call", [["", "Schedules"], ["policies", "Escalation policies"], ["contacts", "My contacts"]], r.a)`
  - `tabs("insights", [["", "Overview"], ["trends", "Trends"], ["map", "World map"], ["reports", "Reports"]], r.a)`
  - `tabs("settings", [["", "Team"], ["keys", "API keys"], ["code", "Monitors as code"], ["sso", "Single sign-on"], ["audit", "Audit log"], ["plan", "Plan and usage"], ["groups", "Groups and tags"]], r.a)`

```ts
interface TabsProps { base: string; items: Array<[key: string, label: string]>; current?: string }
```
React: `<Link>` + `usePathname()` to compute `aria-current`. Keep `aria-label="Sections"`.

### 1.13 `head` — page header

```js
const head = (title, sub = "", actions = "") =>
  `<header class="ph"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="row">${actions}</div></header>`;
```
- `.row` wrapper is always present even with no actions. `sub` block only when truthy. Nothing escaped (callers pass `esc(...)` themselves where needed).

```ts
interface PageHeadProps { title: ReactNode; sub?: ReactNode; actions?: ReactNode }
```

### 1.14 `stat` — tile

```js
const stat = (label, value, note = "", tone = "") =>
  `<div class="stat tile"><span class="lab">${label}</span><b class="${tone}">${value}</b><small>${note}</small></div>`;
```
`<b class="">` is emitted even with no tone.

```ts
interface StatProps { label: ReactNode; value: ReactNode; note?: ReactNode; tone?: Tone }
```

### 1.15 `seg` — segmented control bound to `ui[key]`

```js
const seg = (key, items) => `<div class="seg" role="group">${items.map(([k, l]) =>
  `<button type="button" data-act="set" data-x="${key}" data-id="${k}" aria-pressed="${String(ui[key]) === String(k)}">${l}</button>`).join("")}</div>`;
```
- Reads global view-state `ui[key]`; the `set` action writes it and re-renders (`ACT.set`).
- `aria-pressed` is always written as `"true"`/`"false"` (string compare).
- `role="group"` on the wrapper (not `radiogroup`).

```ts
interface SegProps<T extends string> { value: T; options: Array<[value: T, label: string]>; onChange: (v: T) => void }
```
React: replace the global `ui` object with component state / `useSearchParams` / a small zustand-style store. Keep `aria-pressed`.

### 1.16 `fld` — one form field

```js
const fld = (f) => {
  const id = "f-" + f.n, v = f.v == null ? "" : f.v, ph = f.ph ? ` placeholder="${esc(f.ph)}"` : "";
  const c = f.t === "select" ? `<select class="in" id="${id}" name="${f.n}">${opt(f.o, v)}</select>`
    : f.t === "textarea" ? `<textarea class="in" id="${id}" name="${f.n}" rows="${f.rows || 4}"${ph}>${esc(v)}</textarea>`
    : f.t === "checks" ? `<div class="checks">${f.o.map(([k, l]) => `<label class="ck"><input type="checkbox" name="${f.n}" value="${esc(k)}"${v.includes(k) ? " checked" : ""}>${esc(l)}</label>`).join("")}</div>`
    : `<input class="in" id="${id}" name="${f.n}" type="${f.t || "text"}" value="${esc(v)}"${ph}${f.attrs || ""}>`;
  return `<div class="fd ${f.w || ""}"${f.show ? ` data-show="${f.show}"` : ""}>${f.t === "checks" ? `<span class="lbl">${esc(f.l)}</span>` : `<label for="${id}">${esc(f.l)}</label>`}${c}${f.h ? `<span class="hint">${f.h}</span>` : ""}<span class="errm" data-err="${f.n}"></span></div>`;
};
```
Field descriptor:

| key | meaning |
| --- | --- |
| `n` | name; the DOM id is always `"f-" + n` |
| `l` | label text (escaped) |
| `t` | `"select"` \| `"textarea"` \| `"checks"` \| any `<input>` type; default `"text"` |
| `v` | value (`null`/`undefined` → `""`); for `checks` it is an array and `v.includes(k)` sets `checked` |
| `o` | options `[value, label][]` for `select` and `checks` |
| `ph` | placeholder (input + textarea only) |
| `rows` | textarea rows, default `4` |
| `attrs` | raw extra attributes string appended to `<input>` (e.g. ` min="1"`) |
| `w` | extra width class on the `.fd` wrapper |
| `h` | hint HTML (**not escaped**) |
| `show` | conditional-visibility expression `"{otherFieldName}={v1,v2}"`, consumed by `applyShow` |

Every field emits a trailing `<span class="errm" data-err="{name}"></span>` slot, empty until `fail()` fills it.
`checks` uses a `<span class="lbl">` instead of a `<label for>` (no single control to point at).

```ts
type FieldSpec =
  | { kind: "input"; name: string; label: string; type?: string; value?: string; placeholder?: string; attrs?: Record<string, unknown>; width?: string; hint?: ReactNode; showWhen?: { field: string; in: string[] } }
  | { kind: "select"; name: string; label: string; value?: string; options: [string, string][]; … }
  | { kind: "textarea"; name: string; label: string; value?: string; rows?: number; … }
  | { kind: "checks"; name: string; label: string; value?: string[]; options: [string, string][]; … };
```

### 1.17 `form`

```js
const form = (name, fields, submit, extra = "") =>
  `<form class="f" data-form="${name}" novalidate>${fields.map(fld).join("")}${extra}<p class="errm" data-err="_" role="alert"></p><div class="fa"><button class="btn btn-f" type="submit">${esc(submit)}</button><button class="btn btn-t" type="button" data-act="close">Cancel</button></div></form>`;
```
- `novalidate` — all validation is hand-rolled.
- Form-level error slot is `data-err="_"` with `role="alert"`.
- Footer `.fa` always has primary submit + literal **"Cancel"** tertiary button wired to `data-act="close"` (closes the dialog).
- `data-form="{name}"` is the dispatch key into the `FORMS` registry (section 16).

```ts
interface FormProps { name: string; fields: FieldSpec[]; submitLabel: string; extra?: ReactNode; onSubmit: (values: Record<string, string|string[]>) => void; onCancel: () => void }
```

### 1.18 `vals` — FormData → object

```js
const vals = (f) => {
  const o = {};
  new FormData(f).forEach((v, k) => { o[k] = k in o ? [].concat(o[k], v) : v; });
  $$("input[type=checkbox]", f).forEach((c) => { if (c.name) o[c.name] = o[c.name] === undefined ? [] : [].concat(o[c.name]); });
  return o;
};
```
Repeated names collapse to arrays; **checkbox groups are always normalised to an array** (empty array when nothing is ticked, single-element array when one box is ticked). Preserve this exactly — downstream code calls `.includes()` on them.

### 1.19 `fail` — render validation errors

```js
const fail = (f, errs) => {
  $$("[data-err]", f).forEach((e) => (e.textContent = errs[e.dataset.err] || ""));
  $$(".in", f).forEach((i) => i.setAttribute("aria-invalid", String(!!errs[i.name])));
  const k = Object.keys(errs).find((x) => x !== "_"), el = k && f.elements[k];
  if (el && el.focus) el.focus();
  return false;
};
```
- Clears every slot then fills the ones present in `errs`; `errs._` is the form-level message.
- Sets `aria-invalid="true"/"false"` on **every** `.in` control.
- Focuses the first errored field that is not `_`. Returns `false` so callers can `return fail(...)`.

React: keep an `errors: Record<string,string>` state, render `aria-invalid={!!errors[name]}`, and focus the first errored field in an effect (`useRef` map).

### 1.20 `applyShow` — conditional fields

```js
const applyShow = (f) => $$("[data-show]", f).forEach((el) => {
  const [k, list] = el.dataset.show.split("="), c = f.elements[k];
  el.hidden = !!c && !list.split(",").includes(c.value);
});
```
- Grammar: `data-show="fieldName=valueA,valueB"` → the wrapper is `hidden` unless the named control's current value is in the list. If the named control does not exist, the field stays visible.
- Uses the **`hidden` attribute** (an ancestor-state style hook: `.fd[hidden]`).
- Called on dialog open (`openDlg`) and on every `change` event inside any form (section 16).

React: derive visibility from form state; render `hidden` (or simply do not render — but prefer `hidden` so the CSS keeps working and so the value stays in the submitted payload exactly as today).

### 1.21 Dialog — `openDlg` / `closeDlg` / `ask`

```js
const root = $("#root"), dlg = $("#dlg");
function openDlg(title, body, wide, keep) {
  dlg.className = wide ? "wide" : "";
  dlg.innerHTML = `<div class="dh"><h2 id="dlg-t">${title}</h2><button class="x" type="button" data-act="close" aria-label="Close">${ic("x")}</button></div><div class="db">${body}</div>`;
  if (!dlg.open) dlg.showModal();
  $$("form", dlg).forEach(applyShow);
  const f = $("[autofocus]", dlg) || $("input:not([type=hidden]):not([readonly]),select,textarea", dlg);
  if (f && !keep) f.focus();
}
const closeDlg = () => { if (dlg.open) dlg.close(); };
```
- Single global `<dialog id="dlg">` reused for every modal; `wide` toggles `class="wide"` (and clears it otherwise).
- Header `<h2 id="dlg-t">` — the id is the `aria-labelledby` target declared on the `<dialog>` element in the static HTML (see the document-skeleton spec). Close button is `.x` with `aria-label="Close"` and the `x` icon.
- Body wrapper `.db`.
- Uses the **native `<dialog>` modal API** (`showModal()` / `close()`): backdrop, top layer, focus trap and Esc-to-close come from the platform. Browser-only.
- Autofocus: an explicit `[autofocus]` element wins, else the first enabled input/select/textarea. `keep === true` suppresses focusing (used when the caller wants to preserve the current focus).

```js
const ask = (text, okLabel, fn) => {
  pendingYes = fn;
  openDlg("Are you sure?", `<p class="lede2">${text}</p><div class="fa"><button class="btn btn-d" type="button" data-act="yes">${esc(okLabel)}</button><button class="btn btn-t" type="button" data-act="close" autofocus>Cancel</button></div>`);
};
```
- Confirm dialog. Title is literally **"Are you sure?"**; the destructive button is `btn-d`; **Cancel carries `autofocus`** so the safe choice is focused. The callback is stashed in module-level `pendingYes` and fired by `ACT.yes`.

**React**: one `<Dialog>` component driven by a dialog store (`{ title, node, wide } | null`), rendering a real `<dialog>` with `showModal()` in an effect. `ask()` becomes `confirm({ text, okLabel }) => Promise<boolean>` or a `<ConfirmDialog>` with `onConfirm`. Client component.

### 1.22 `toast`

```js
const toast = (text, tone = "") => {
  const t = document.createElement("div");
  t.className = "toast " + tone;
  t.innerHTML = `<i></i><span>${esc(text)}</span>`;
  $("#toasts").appendChild(t);
  setTimeout(() => t.remove(), 5200);
};
```
- Appends into the static `#toasts` live region. Tone `"ok"` is the only one used in this section; `""` is the neutral tone. Auto-removes after **5200 ms**.
- Browser-only (`setTimeout`, DOM append). React: a toast store + `<Toaster>` client component, 5200 ms timer, same `<i></i><span>` inner structure and `toast {tone}` classes.

### 1.23 Navigation / completion helpers

```js
const go = (h) => { closeDlg(); if (location.hash === h) render(); else location.hash = h; };
const done = (action, object, msg) => { audit(action, object); closeDlg(); toast(msg, "ok"); render(); };
```
- `go` closes the dialog first, and **re-renders in place when the hash is unchanged** (because `hashchange` would not fire).
- `done` writes an audit entry, closes, toasts `"ok"`, re-renders. In React: `router.push()` / `router.refresh()`, plus the audit + toast calls.

### 1.24 Brand marks

```js
const MARK = '<span class="mark" aria-hidden="true"><svg class="mark-u" viewBox="10 4 28 42"><path d="M15 24v8a9 9 0 0 0 18 0v-8"/></svg><svg class="mark-hat" viewBox="10 4 28 42"><path d="M17 14.5 24 8.5l7 6"/></svg></span>';
const BRAND = `<a class="brand" href="${HOME_URL}">${MARK}<span class="word" translate="no">Upcause</span></a>`;
const THEME_B = `<button class="theme" type="button" data-act="theme" aria-label="Switch between the dark and the light theme">${ic("sun", "t-sun")}${ic("moon", "t-moon")}</button>`;
```
- The mark is two SVGs — a "u" cup (`.mark-u`) and a detached hat (`.mark-hat`) that animates separately. Both use `viewBox="10 4 28 42"`. Exact paths above must be copied character-for-character.
- Wordmark: literal **"Upcause"**, `translate="no"`.
- Brand link points at `HOME_URL` (`"index.html"`) — in Next.js this is the marketing homepage, i.e. `/`.
- Theme button renders **both** icons; CSS shows one per `html[data-theme]`. aria-label verbatim: **"Switch between the dark and the light theme"**.

---

## 2. `shell(r, inner)` — the console frame

```js
function shell(r, inner) {
  const open = db.incidents.filter((i) => !i.resolved).length, u = me(),
        leaf = r.page === "monitors" && r.a ? (mon(r.a) || {}).name : r.page === "incidents" ? r.a : "";
  return `<div class="app"><aside class="side" id="side"><div class="side-h">${BRAND}</div>
    <div class="teamc"><b>${esc(db.team.name)}</b>${chip(plan().name)}</div>
    <nav aria-label="Main">${NAV.map(([h, items]) => `<p class="nav-h">${h}</p>` + items.map(([k, icon]) => `<a class="nl" href="#/${k}"${r.page === k ? ' aria-current="page"' : ""}>${ic(icon)}${LABEL[k]}${k === "incidents" && open ? `<span class="cnt" aria-label="${open} open">${open}</span>` : ""}</a>`).join("")).join("")}</nav>
    <div class="side-foot"><span class="livep"><span class="dot ok"></span>Live. Sample data.</span>
      <div class="mec"><span class="who">${initials(u.name)}</span><div><b>${esc(u.name)}</b><span>${cap(u.role)}</span></div><button class="iconb" type="button" data-act="signout" aria-label="Sign out and go back to the homepage">${ic("out")}</button></div></div>
  </aside><div class="scrim" data-act="menu"></div>
  <div class="main"><header class="top"><button class="iconb menu-b" type="button" data-act="menu" aria-label="Open the menu">${ic("menu")}</button>
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/${r.page}">${LABEL[r.page] || "Not found"}</a>${leaf ? `<span>/</span><b>${esc(leaf)}</b>` : ""}</nav>
    <button class="kbtn" type="button" data-act="palette" aria-label="Search or jump to a page">${ic("search")}<span>Search or jump to…</span><kbd>Ctrl K</kbd></button>
    ${B("Demo", "demo", { i: "play" })}${THEME_B}</header>
    <main class="page" id="main">${inner}</main></div></div>`;
}
```

### DOM order (exact)

```
div.app
├─ aside.side#side
│   ├─ div.side-h            → BRAND
│   ├─ div.teamc             → <b>{team.name}</b> + chip(plan().name)
│   ├─ nav[aria-label="Main"]
│   │   └─ for each NAV group: <p class="nav-h">{groupTitle}</p> then <a class="nl" href="#/{key}">
│   │        icon + LABEL[key] + (incidents only, when open>0) <span class="cnt" aria-label="{n} open">{n}</span>
│   └─ div.side-foot
│       ├─ span.livep → <span class="dot ok"></span> + "Live. Sample data."
│       └─ div.mec   → <span class="who">{initials}</span>
│                       <div><b>{user.name}</b><span>{cap(user.role)}</span></div>
│                       <button class="iconb" data-act="signout" aria-label="Sign out and go back to the homepage">{ic("out")}</button>
├─ div.scrim[data-act="menu"]
└─ div.main
    ├─ header.top
    │   ├─ button.iconb.menu-b[data-act="menu"][aria-label="Open the menu"] {ic("menu")}
    │   ├─ nav.crumbs[aria-label="Breadcrumb"] → <a href="#/{page}">{LABEL[page] || "Not found"}</a> [+ <span>/</span><b>{leaf}</b>]
    │   ├─ button.kbtn[data-act="palette"][aria-label="Search or jump to a page"] → {ic("search")}<span>Search or jump to…</span><kbd>Ctrl K</kbd>
    │   ├─ B("Demo", "demo", {i:"play"})   → <button class="btn btn-t btn-s" data-act="demo">…Demo</button>
    │   └─ THEME_B
    └─ main.page#main → {inner}
```

### Notes

- **Open-incident badge**: `db.incidents.filter(i => !i.resolved).length`. Rendered only on the `incidents` nav link and only when non-zero. `aria-label="{n} open"` (e.g. `aria-label="3 open"`), visible text is the number alone.
- **Breadcrumb leaf**: monitors → `mon(r.a).name` (falls back to `undefined` → falsy → no leaf if the monitor is missing, because `(mon(r.a) || {}).name`); incidents → the raw incident id `r.a`; everything else → no leaf. The crumb root label falls back to the literal **"Not found"** for unknown pages.
- **Sidebar open/closed** is a class on `#side`: `.side.open` toggled by `ACT.menu`, also removed on Escape. The `.scrim` overlay carries the same `data-act="menu"` so a tap outside closes it. This is the mobile drawer; on desktop CSS ignores `.open`.
- Copy strings, verbatim: `"Live. Sample data."`, `"Search or jump to…"` (with a real ellipsis character), `"Ctrl K"` (inside `<kbd>`, no plus sign), `"Demo"`, `"Open the menu"`, `"Sign out and go back to the homepage"`, `"Switch between the dark and the light theme"`.
- `<main class="page" id="main">` — the `#main` id is the skip-link target (see skeleton spec). `bare()` reuses the same id.
- The nav group headings are **not escaped**, nav labels come from `LABEL` (trusted constants).

**React decomposition**

```
app/(console)/layout.tsx      → div.app, <Sidebar/>, div.scrim, div.main > <TopBar/> > <main id="main" className="page">{children}</main>
components/Sidebar.tsx        → client (needs the open/close state + aria-current via usePathname)
components/TopBar.tsx         → client (menu toggle, palette, demo, theme)
components/ThemeButton.tsx    → client (localStorage + <meta name="theme-color">)
```
`open` count and `me()`/`plan()`/`db.team` come from the demo store (client-side, see the data-layer spec), so the sidebar is a client component.

---

## 3. `bare(inner, wide)` — the frame for pages outside the console

```js
const bare = (inner, wide) =>
  `<div class="bare"><header class="bare-top">${BRAND}${THEME_B}</header><main class="bare-in${wide ? " wide" : ""}" id="main">${inner}</main></div>`;
```
- No sidebar, no breadcrumb, no palette button, no Demo button. Brand + theme toggle only.
- `wide` adds `wide` to the `<main>` class (`class="bare-in wide"`).
- Used by `VIEWS.plans` (wide = `true`) and `VIEWS.ack` (wide omitted → falsy).
- Next.js: a second route group layout, `app/(bare)/layout.tsx`, with a `wide` variant — pass it per route (plans wide, ack not). Simplest: the layout renders `div.bare > header.bare-top` and each page renders its own `<main class="bare-in [wide]" id="main">`, or the layout reads a segment config.

---

## 4. The router

### 4.1 Grammar

```js
const PUBLIC = ["plans", "status", "ack"];
const GONE = ["login", "signup", "invite"];   // the sign-in pages moved to the homepage. An old link to one lands on the console.
const route = () => {
  const [page = "", a = "", b = ""] = location.hash.replace(/^#\/?/, "").split("?")[0].split("/")
    .map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  return { page: !page || GONE.includes(page) ? "monitors" : page, a, b };
};
```

- Strip a leading `#` and one optional `/`.
- Drop anything after a `?` inside the hash.
- Split on `/` into **three** slots: `page`, `a`, `b`. Each is `decodeURIComponent`-ed with a try/catch fallback to the raw segment (malformed `%` sequences must not throw).
- Empty page **or** a `GONE` page → `"monitors"`. So `#/login`, `#/signup`, `#/invite`, `#`, `#/` and a bare URL all land on Monitors.
- **`b` is parsed but never read anywhere in the app** (grep for `r.b` returns nothing). Keep the parse for fidelity; no route depends on it. UNCLEAR: whether a third segment was planned.
- `PUBLIC` pages render through `bare()` (no shell); everything else renders inside `shell()`.
- Unknown pages fall through to `VIEWS.missing`, which is rendered **inside the console shell** (because `missing` is not in `PUBLIC`), with the breadcrumb reading "Not found".

### 4.2 `render()`

```js
const VIEWS = {}, ACT = {}, FORMS = {}, INS = {};
function render() {
  const r = route();
  const a = document.activeElement, fid = a && a.id && root.contains(a) ? a.id : "";
  let pos = null; try { pos = fid ? a.selectionStart : null; } catch (e) {}
  const html = (VIEWS[r.page] || VIEWS.missing)(r);
  root.innerHTML = PUBLIC.includes(r.page) ? html : shell(r, html);
  document.title = (LABEL[r.page] || cap(r.page)) + " · Upcause";
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); try { if (pos != null) el.setSelectionRange(pos, pos); } catch (e) {} } }
  live();
  if (ui.first && r.page === "monitors") { const u = ui.first; ui.first = ""; openDlg("Your first monitor", monitorForm(null, { target: u, name: hostOf(u) }), true); const f = $("form", dlg); if (f.requestSubmit) f.requestSubmit(); }
}
```

**The focus-restoration trick.** Because the whole `#root` is replaced on every render, focus and caret position would be lost on each keystroke-driven re-render (filters, `INS.*` inputs). So:
1. Before the swap: remember `document.activeElement.id`, but only if it has an id **and** lives inside `#root`.
2. Remember `selectionStart` inside a try/catch (throws on inputs that do not support selection, e.g. `type="number"`/`email` in some browsers).
3. After the swap: find the element by the same id, `focus()` it, and restore the caret with `setSelectionRange(pos, pos)` (again inside try/catch).

In React this hack is unnecessary — controlled inputs keep their identity across renders. **Do not port it.** Instead: give the filter inputs stable keys so React never remounts them; if a route change replaces the input, that is acceptable (same as today).

**`document.title`** = `` `${LABEL[page] || cap(page)} · Upcause` `` — note the middle dot `·` surrounded by regular spaces. Examples: `Monitors · Upcause`, `On-call · Upcause`, `Plans · Upcause`, `Ack · Upcause`, `Status · Upcause`, and for an unknown page `#/wat` → `Wat · Upcause`.
In Next.js use the per-route `metadata.title` with a root `title.template` of `"%s · Upcause"` and `LABEL[key]` as the per-segment title. The catch-all 404 page must still title itself from the capitalised segment, which needs `generateMetadata`.

**`live()`** is called after every render — it re-binds the ticking/live-updating pieces (sparklines, relative times). Client-only.

**The `?url=` first-run hook** — `ui.first` is set once at startup from `param("url")` (section 16). On the first render of the Monitors page it opens the "Your first monitor" dialog pre-filled with `{ target: url, name: hostOf(url) }` and **immediately calls `form.requestSubmit()`**, so the monitor is created without the user clicking. `ui.first` is cleared first so it fires once. Browser-only (reads the page query string, uses `requestSubmit`).

### 4.3 `VIEWS.missing`

```js
VIEWS.missing = () => emptyState({
  t: "Nothing lives at this address",
  d: "It may have been deleted, or the link is wrong.",
  a: `<a class="btn btn-t btn-s" href="#/monitors">Back to monitors</a>`
});
```
Copy verbatim. The action is an **anchor** styled as a button, not a `<button>`.

### 4.4 Route table → Next.js App Router

Console routes live under a `(console)` group (shell layout); public routes under a `(bare)` group (bare layout).

| Hash route | `route()` result | View | Frame | Next.js path |
| --- | --- | --- | --- | --- |
| `#`, `#/`, `""` (no hash) | `{page:"monitors"}` | `VIEWS.monitors` | shell | `/monitors` (make `/` redirect, or make `/monitors` the console index) |
| `#/monitors` | `{page:"monitors", a:""}` | monitors list | shell | `app/(console)/monitors/page.tsx` |
| `#/monitors/{id}` | `{page:"monitors", a:id}` | monitor detail | shell | `app/(console)/monitors/[id]/page.tsx` |
| `#/incidents` | `{page:"incidents"}` | incidents list | shell | `app/(console)/incidents/page.tsx` |
| `#/incidents/{id}` | `{page:"incidents", a:id}` | incident detail | shell | `app/(console)/incidents/[id]/page.tsx` |
| `#/maintenance` | `{page:"maintenance"}` | maintenance | shell | `app/(console)/maintenance/page.tsx` |
| `#/on-call` | `{page:"on-call", a:""}` | Schedules tab | shell | `app/(console)/on-call/page.tsx` |
| `#/on-call/policies` | `a:"policies"` | Escalation policies tab | shell | `app/(console)/on-call/policies/page.tsx` |
| `#/on-call/contacts` | `a:"contacts"` | My contacts tab | shell | `app/(console)/on-call/contacts/page.tsx` |
| `#/integrations` | `{page:"integrations"}` | integrations | shell | `app/(console)/integrations/page.tsx` |
| `#/status-pages` | `{page:"status-pages"}` | status-page admin list | shell | `app/(console)/status-pages/page.tsx` |
| `#/insights` | `a:""` | Overview tab | shell | `app/(console)/insights/page.tsx` |
| `#/insights/trends` | `a:"trends"` | Trends tab | shell | `app/(console)/insights/trends/page.tsx` |
| `#/insights/map` | `a:"map"` | World map tab | shell | `app/(console)/insights/map/page.tsx` |
| `#/insights/reports` | `a:"reports"` | Reports tab | shell | `app/(console)/insights/reports/page.tsx` |
| `#/assistant` | `{page:"assistant"}` | assistant | shell | `app/(console)/assistant/page.tsx` |
| `#/settings` | `a:""` | Team tab | shell | `app/(console)/settings/page.tsx` |
| `#/settings/keys` | `a:"keys"` | API keys | shell | `app/(console)/settings/keys/page.tsx` |
| `#/settings/code` | `a:"code"` | Monitors as code | shell | `app/(console)/settings/code/page.tsx` |
| `#/settings/sso` | `a:"sso"` | Single sign-on | shell | `app/(console)/settings/sso/page.tsx` |
| `#/settings/audit` | `a:"audit"` | Audit log | shell | `app/(console)/settings/audit/page.tsx` |
| `#/settings/plan` | `a:"plan"` | Plan and usage | shell | `app/(console)/settings/plan/page.tsx` |
| `#/settings/groups` | `a:"groups"` | Groups and tags | shell | `app/(console)/settings/groups/page.tsx` |
| `#/plans` | `{page:"plans"}` | `VIEWS.plans` | **bare, wide** | `app/(bare)/plans/page.tsx` |
| `#/status/{slug}` | `{page:"status", a:slug}` | `VIEWS.status` (public status page) | **bare** | `app/(bare)/status/[slug]/page.tsx` |
| `#/ack/{incidentId}` | `{page:"ack", a:id}` | `VIEWS.ack` | **bare** | `app/(bare)/ack/[id]/page.tsx` |
| `#/login`, `#/signup`, `#/invite` (+ any sub-segments) | `{page:"monitors"}` | monitors | shell | `redirect("/monitors")` — `app/login/page.tsx` etc., or a `next.config` redirect. Keep all three. |
| anything else, e.g. `#/wat` | `{page:"wat"}` | `VIEWS.missing` | **shell** | `app/(console)/[...rest]/page.tsx` rendering the missing empty-state **inside the console layout**, title `Wat · Upcause` |

Notes for the port:
- `ui.secret` is cleared whenever the settings route is not `keys` (`VIEWS.settings` line 1305) — in Next.js that becomes a cleanup effect on leaving `/settings/keys`.
- `#/status/{slug}` has no slug-less form; `#/status` alone renders `VIEWS.status` with `r.a === ""`, which finds no page (behaviour defined in the status-page spec).
- `?query` inside the hash is stripped by the router, so no route carries search params today. Filters live in the `ui` object, **not** in the URL. If you move them to `useSearchParams`, that is a deliberate improvement — flag it, do not do it silently.

### 4.5 Registry-based actions

```js
ACT.go      = (el) => go(el.dataset.to);
ACT.set     = (el) => { ui[el.dataset.x] = el.dataset.id; render(); };
INS.set     = (el) => { ui[el.dataset.x] = el.value; render(); };
ACT.close   = closeDlg;
ACT.yes     = () => { const fn = pendingYes; pendingYes = null; closeDlg(); if (fn) fn(); };
ACT.menu    = () => { const s = $("#side"); if (s) s.classList.toggle("open"); };
ACT.theme   = () => { const d = document.documentElement, n = d.getAttribute("data-theme") === "light" ? "dark" : "light", m = $('meta[name="theme-color"]'); d.setAttribute("data-theme", n); if (m) m.content = n === "light" ? "#f5f5f4" : "#0a0a0a"; try { localStorage.setItem("upcause-theme", n); } catch (e) {} };
ACT.signout = () => { location.href = HOME_URL; };   // POST /v1/logout, then back to the homepage, where people log in
ACT.copy    = (el) => { try { navigator.clipboard.writeText(el.dataset.x); toast("Copied.", "ok"); } catch (e) { toast("Copy it by hand: your browser blocked the clipboard."); } };
```

- **`ACT.theme`** — browser-only. Toggle rule, exactly: if `html[data-theme]` is currently the string `"light"` the next value is `"dark"`; **in every other case (including the attribute being absent or any other value) the next value is `"light"`**. It then sets `<meta name="theme-color">` to `#f5f5f4` for light / `#0a0a0a` for dark, and persists the new value to `localStorage["upcause-theme"]` inside a try/catch (private mode / blocked storage). Must pair with the no-flash inline script in `<head>` that sets the attribute before first paint (documented in the skeleton spec).
- **`ACT.signout`** — a hard navigation to `HOME_URL`. The comment records the intended real behaviour: `POST /v1/logout`, then back to the homepage.
- **`ACT.copy`** — `navigator.clipboard.writeText(el.dataset.x)`. Note the `try/catch` does **not** actually catch a rejected promise (writeText is async); the fallback toast only fires when `navigator.clipboard` is missing. Copy strings verbatim: success `"Copied."`, failure `"Copy it by hand: your browser blocked the clipboard."` (failure toast has **no** tone).
- **`ui[...] = …; render()`** is the whole state system. React equivalent: a store (Context + `useReducer`, or zustand) with the same key names so the `seg`/filter components keep working.

---

## 5. The command palette

```js
ACT.palette = () => {
  openDlg("Jump to", `<input class="in" id="pal-q" placeholder="A page, a monitor or an incident" autocomplete="off" aria-label="Search" data-in="pal"><ul class="pal" id="pal-l"></ul><p class="hint">Arrow keys to move, Enter to open, Esc to close.</p>`);
  palList("");
};
function palList(q) {
  const all = [
    ...NAV.flatMap(([, items]) => items.map(([k, i]) => ({ l: LABEL[k], s: "Page", to: "#/" + k, i }))),
    { l: "New monitor", s: "Action", act: "new-monitor", i: "plus" },
    { l: "Switch theme", s: "Action", act: "theme", i: "sun" },
    ...db.monitors.map((m) => ({ l: m.name, s: TYPES[m.type][1] + " monitor", to: "#/monitors/" + m.id, i: "pulse" })),
    ...db.incidents.slice(0, 8).map((i) => ({ l: i.id + ", " + i.name, s: "Incident", to: "#/incidents/" + i.id, i: "bell" }))
  ];
  const list = all.filter((x) => (x.l + " " + x.s).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 9);
  $("#pal-l").innerHTML = list.map((x, i) =>
    `<li><button type="button" class="pal-i${i ? "" : " on"}" data-pal data-act="${x.act || "go"}" data-to="${x.to || ""}">${ic(x.i)}<span>${esc(x.l)}</span><small>${esc(x.s)}</small></button></li>`
  ).join("") || `<li class="hint">Nothing matches. Try a monitor's name.</li>`;
}
INS.pal = (el) => palList(el.value);
```

### Data sources, in this exact order
1. **Pages** — every `NAV` entry flattened across groups (9 items), subtitle `"Page"`, target `#/{key}`, icon = the nav icon.
2. **Actions** — exactly two, hard-coded: `{ "New monitor", "Action", act:"new-monitor", icon:"plus" }` and `{ "Switch theme", "Action", act:"theme", icon:"sun" }`.
3. **Monitors** — all of `db.monitors`, subtitle `` `${TYPES[m.type][1]} monitor` `` (e.g. "HTTP monitor", "Keyword monitor", "Heartbeat monitor"), target `#/monitors/{id}`, icon `pulse`.
4. **Incidents** — the **first 8** of `db.incidents`, label `` `${i.id}, ${i.name}` `` (comma + space), subtitle `"Incident"`, target `#/incidents/{id}`, icon `bell`.

### Filtering
- Haystack is `` `${label} ${subtitle}` ``, lowercased; needle is `q.trim().toLowerCase()`; plain `includes` substring match (no fuzzy matching, no ranking — source order is preserved).
- Results capped at **9**.
- Empty result → a single `<li class="hint">Nothing matches. Try a monitor's name.</li>`.

### Markup / a11y
- Input: `class="in" id="pal-q" placeholder="A page, a monitor or an incident" autocomplete="off" aria-label="Search" data-in="pal"`.
- List: `<ul class="pal" id="pal-l">`; each item `<li><button type="button" class="pal-i" data-pal data-act="go|{act}" data-to="{hash}">icon <span>{label}</span> <small>{subtitle}</small></button></li>`.
- **The first item carries the extra class `on`** — that is the "highlighted" state (no `aria-selected`, no combobox roles). UNCLEAR: no `role="listbox"`/`option` or `aria-activedescendant`; the port could add them, but the CSS keys off `.pal-i.on`.
- Hint line, verbatim: **"Arrow keys to move, Enter to open, Esc to close."**
- Dialog title: **"Jump to"**.
- `data-pal` (valueless attribute) makes the global click handler close the dialog *before* running the action (section 16) — so `Switch theme` and `New monitor` run with the palette already dismissed.

### Keyboard (handled in section 16)
- **Ctrl+K or ⌘+K anywhere** → `preventDefault()` then `ACT.palette()`. Works even when the palette is already open (it re-opens / resets it).
- Inside `#pal-q`: `ArrowDown` / `ArrowUp` / `Enter` are `preventDefault()`-ed. Arrows move the `on` class with wrap-around (`(i + d + len) % len`); `Enter` clicks the currently-`on` item (or the first, via `Math.max(i, 0)`); nothing happens if the list is empty.
- `Escape` closes the dialog natively (`<dialog>`) and also removes `.open` from `#side`.
- Typing re-runs `palList` through the `input` event (`INS.pal`), which **resets the highlight to the first item** because the list is re-rendered.

### React
A `<CommandPalette>` client component: controlled `query` state, `useMemo` over the same four sources in the same order, `activeIndex` state reset to 0 on every query change, `onKeyDown` on the input for Arrow/Enter, a global `useEffect` keydown listener for Ctrl/⌘+K. Items as `<button>`s; navigation via `router.push`. Keep the `.pal`, `.pal-i`, `.on` class names.

---

## 6. "Demo: break something"

```js
ACT.demo = () => {
  const ups = db.monitors.filter((m) => m.status === "up" && !m.paused && LIGHT.includes(m.type)),
        one = ups.find((m) => m.id === "m_44") || ups[0],
        g = db.groups.find((x) => ups.filter((m) => m.group === x.id).length > 1),
        slow = ups.find((m) => m.id === "m_42") || ups.find((m) => m.type === "http");
  const row = (t, d, act, id) => `<button class="demo-i" type="button" data-act="${act}" data-id="${id}"><b>${t}</b><span>${d}</span></button>`;
  openDlg("Demo: break something", `<p class="lede2">These pages run on sample data in your browser. Break something and watch it react: suspect, confirmed, one alert, escalation, recovery.</p><div class="demo-l">
    ${one ? row("Take " + esc(one.name) + " down", "One failed check, confirmed by the other regions, then one incident.", "demo-down", one.id) : ""}
    ${g ? row("Take the whole " + esc(g.name) + " group down", "Several monitors fail together and share one alert.", "demo-group", g.id) : ""}
    ${slow ? row("Make " + esc(slow.name) + " slow", "A warning, not an outage. It follows the warning route and nobody is phoned.", "demo-slow", slow.id) : ""}
    ${row("Fix everything", "Open incidents resolve, and whoever was told gets a recovery notice.", "demo-fix", "")}</div>${one ? "" : `<p class="note" style="margin-top:12px">Nothing is up yet. Add a monitor first.</p>`}`);
};
ACT["demo-down"]  = (el) => breakMonitors([el.dataset.id], "http_502", "critical");
ACT["demo-group"] = (el) => breakMonitors(db.monitors.filter((m) => m.group === el.dataset.id).map((m) => m.id), "timeout", "critical");
ACT["demo-slow"]  = (el) => breakMonitors([el.dataset.id], "slow", "warning");
ACT["demo-fix"]   = fixAll;
```

### Candidate selection
- `ups` = monitors that are `status === "up"`, **not** paused, and whose type is in `LIGHT` (`http, keyword, tcp, icmp, ssl, dns`).
- `one` — prefers the seeded monitor `"m_44"`, else the first `up` monitor.
- `g` — the first group with **more than one** `up` monitor in it.
- `slow` — prefers `"m_42"`, else the first `up` monitor of type `http`.
- Each of the three rows is omitted when its candidate is missing. **"Fix everything" is always shown.**
- When `one` is missing, a trailing note appears: `<p class="note" style="margin-top:12px">Nothing is up yet. Add a monitor first.</p>` — note the **inline style**; keep it or move it to a modifier class.

### Copy, verbatim
- Dialog title: **"Demo: break something"**
- Lede: **"These pages run on sample data in your browser. Break something and watch it react: suspect, confirmed, one alert, escalation, recovery."**
- Row 1: title `` `Take ${monitor.name} down` ``, description **"One failed check, confirmed by the other regions, then one incident."**
- Row 2: title `` `Take the whole ${group.name} group down` ``, description **"Several monitors fail together and share one alert."**
- Row 3: title `` `Make ${monitor.name} slow` ``, description **"A warning, not an outage. It follows the warning route and nobody is phoned."**
- Row 4: title **"Fix everything"**, description **"Open incidents resolve, and whoever was told gets a recovery notice."**

### Markup
`<div class="demo-l">` containing `<button class="demo-i" type="button"><b>{title}</b><span>{description}</span></button>`. Note the row titles embed `esc(name)` into a string that is then interpolated raw — correct, because `esc` already ran.

### Actions
| Button | Monitors affected | cause | severity |
| --- | --- | --- | --- |
| Take X down | `[one.id]` | `"http_502"` | `"critical"` |
| Take the whole G group down | **all** `db.monitors` with `group === g.id` (not just the `up` ones) | `"timeout"` | `"critical"` |
| Make X slow | `[slow.id]` | `"slow"` | `"warning"` |
| Fix everything | `fixAll()` (no args) | — | — |

`breakMonitors` and `fixAll` are defined in the simulation section — do not re-implement, just call them.

**React**: `<DemoDialog>` client component; candidate selection is a pure function over the store; each row is a `<button className="demo-i">` with an `onClick` calling the store action.

---

## 7. Section 7 — plans and one-tap acknowledge (included because they use `bare()`)

```js
const planCards = (cur) => `<div class="plans">${Object.entries(PLANS).map(([k, p]) =>
  `<section class="pcard box${k === cur ? " cur" : ""}"><div><h2>${p.name}</h2>${PRICE[k] ? `<p class="price">${esc(PRICE[k])}<span class="lab"> a month</span></p>` : ""}</div>${kv(PLAN_ROWS.map(([l, fn]) => [l, fn(p)]))}${cur ? (k === cur ? tag("up", "Your plan") : B("Switch to " + p.name + " (demo)", "set-plan", { id: k })) : `<a class="btn ${k === "free" ? "btn-f" : "btn-t"}" href="${HOME_URL}">${k === "free" ? "Start free" : "Start free, upgrade later"}</a>`}</section>`).join("")}</div>`;
```
- `cur` = the current plan key, or `""` on the public page.
- Card gets `cur` class when it is the current plan; shows `tag("up", "Your plan")`. Other cards show `B("Switch to {Name} (demo)", "set-plan", {id:k})`.
- With `cur === ""` (public Plans page) each card instead shows an anchor to `HOME_URL`: **"Start free"** (filled, free plan) or **"Start free, upgrade later"** (tertiary).
- Price block only rendered when `PRICE[k]` is non-empty; suffix is `<span class="lab"> a month</span>` — **the leading space inside the span is intentional**.
- Rows come from `PLAN_ROWS` through `kv()`.

```js
VIEWS.plans = () => bare(`<h1>Three plans. The same checks on all of them.</h1><p class="lede">Every plan confirms a failure from more than one region before anyone is told. The plans differ in how much and how fast.</p>${planCards("")}<p class="micro">You sign up and log in on the <a href="${HOME_URL}">homepage</a>. Or <a href="#/monitors">open the console</a>.</p>`, true);
```
Copy verbatim, including the `<p class="micro">` sentence with its two links. `bare(..., true)` → wide.

```js
VIEWS.ack = (r) => { const inc = db.incidents.find((i) => i.id === r.a); return bare(
  !inc ? `<h1>This link is not valid any more.</h1>`
  : inc.acked || inc.resolved ? `<h1>Acknowledged.</h1><p class="lede">Nobody else will be told about this alert.</p>`
  : `<h1>Acknowledge this alert?</h1><p class="lede">${esc(inc.name)} ${esc(causeWords(inc.cause))}. Nobody else will be told about it.</p><div><button class="btn btn-f" type="button" data-act="ack" data-id="${inc.id}" data-x="link">Acknowledge</button></div><p class="micro">Opening this page changes nothing, because mail scanners open links too. Only the button acknowledges.</p>`); };
ACT.ack = (el) => { const inc = db.incidents.find((i) => i.id === el.dataset.id); if (!inc || inc.resolved || inc.acked) return; acknowledge(inc, el.dataset.x || "console"); toast("Acknowledged. The escalation stopped.", "ok"); render(); };
```
Three states — **unknown/expired**, **already acknowledged or resolved**, **actionable**. The design rationale is in the copy and must be preserved: a GET must never acknowledge, only the button does (`data-x="link"` records the source channel; elsewhere in the app the same action defaults to `"console"`). Toast on success: **"Acknowledged. The escalation stopped."** (tone `ok`).

In Next.js: `app/(bare)/ack/[id]/page.tsx` — the page itself must have **no side effects** (no server action on render, no `POST` on load). The Acknowledge button is a client interaction.

---

## 8. Section 16 — the global event system

```js
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const fn = ACT[el.dataset.act]; if (!fn) return;
  if (el.hasAttribute("data-pal")) closeDlg();
  fn(el, e);
});
document.addEventListener("submit", (e) => {
  const f = e.target.closest("form[data-form]"); if (!f) return;
  e.preventDefault();
  const fn = FORMS[f.dataset.form]; if (fn) fn(vals(f), f);
});
const onInput = (e) => {
  const el = e.target.closest && e.target.closest("[data-in]"), pick = el && (el.tagName === "SELECT" || el.type === "checkbox");
  if (el && (e.type === "change") === !!pick && INS[el.dataset.in]) INS[el.dataset.in](el);
  const f = e.target.closest && e.target.closest("form"); if (f && e.type === "change") applyShow(f);
};
document.addEventListener("input", onInput);
document.addEventListener("change", onInput);
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); ACT.palette(); return; }
  if (e.key === "Escape") { const s = $("#side"); if (s) s.classList.remove("open"); }
  if (e.key === "Enter" && e.target.matches && e.target.matches('tr[data-act="go"]')) return ACT.go(e.target);
  if (e.target.id === "pal-q" && ["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) {
    e.preventDefault();
    const items = $$(".pal-i", dlg), i = items.findIndex((x) => x.classList.contains("on"));
    if (!items.length) return;
    if (e.key === "Enter") return items[Math.max(i, 0)].click();
    const n = (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items.forEach((x, k) => x.classList.toggle("on", k === n));
  }
});
dlg.addEventListener("click", (e) => { if (e.target === dlg) closeDlg(); });
addEventListener("hashchange", () => { closeDlg(); scrollTo(0, 0); render(); });
seed();
ui.first = param("url");   // opened as …?url=https://… : start with the "first monitor" dialog for that address
render();
setInterval(tick, 1000);
```

### The three dispatch channels

| Attribute | Registry | Event | Handler signature |
| --- | --- | --- | --- |
| `data-act="name"` | `ACT` | `click` (delegated on `document`, via `closest`) | `(el, event) => void` |
| `data-form="name"` | `FORMS` | `submit` (delegated, always `preventDefault`) | `(values, formEl) => void` |
| `data-in="name"` | `INS` | `input` for text controls, `change` for `<select>` and checkboxes | `(el) => void` |

Details that matter:
- **`closest`** means the attribute can sit on an ancestor of the real click target (icons inside buttons still work).
- **Unknown action names are silently ignored** (`if (!fn) return`) — no console warning.
- **`data-pal`**: any clicked element carrying this valueless attribute closes the dialog *before* its action runs.
- **The `input`/`change` split** is the clever bit: `pick = el.tagName === "SELECT" || el.type === "checkbox"`. The handler runs only when `(e.type === "change") === !!pick` — i.e. pickers respond to `change`, everything else responds to `input`. This prevents double-firing (both events fire for selects/checkboxes in modern browsers).
- **`applyShow` on every `change` inside any `<form>`** (whether or not the control has `data-in`) — that is how conditional fields appear and disappear.
- **Keyboard**:
  - `Ctrl+K` / `⌘+K` — global, `preventDefault`, opens the palette, then `return` (nothing else runs).
  - `Escape` — closes the mobile sidebar (`#side.open` removed). The dialog's own Esc is handled natively by `<dialog>`.
  - `Enter` on a `tr[data-act="go"]` — triggers `ACT.go`. This is what makes table rows keyboard-navigable (`tabindex="0"` comes from `table()`).
  - Palette arrows/Enter as described in §5.
- **`dlg` backdrop click** — `e.target === dlg` (the click landed on the dialog element itself, i.e. the backdrop area) → close. Content clicks bubble from children so they are not `=== dlg`.
- **`hashchange`** — close dialog, `scrollTo(0, 0)`, re-render. Note `go()` re-renders manually when the hash is unchanged.
- **Boot order**: `seed()` → `ui.first = param("url")` → `render()` → `setInterval(tick, 1000)`.
- **`setInterval(tick, 1000)`** — the whole simulation clock. Browser-only; must live in a client component with cleanup on unmount, and must not run during SSR.

### React equivalent

Delete the delegation layer entirely — it exists only because the app re-creates DOM with `innerHTML`.

| Original | React |
| --- | --- |
| `data-act` + `ACT` registry | `onClick` props / store actions on each component |
| `data-pal` closes-then-acts | the palette item's `onClick` calls `closeDialog()` then the action |
| `data-form` + `FORMS` + `vals()` | `<form onSubmit>` with controlled state (or `react-hook-form`); keep `noValidate` and the `vals()` checkbox-to-array normalisation when building the payload |
| `data-in` + `INS` + the input/change split | `onChange` on controlled inputs — React normalises `onChange` to fire on every keystroke, so the split is unnecessary |
| `applyShow` / `data-show` | conditional `hidden` derived from form state |
| global `keydown` for Ctrl+K | one `useEffect` keydown listener in the console layout (client) |
| `Enter` on `tr[data-act="go"]` | `onKeyDown` on the row component |
| `hashchange` → render | App Router navigation; `scrollTo(0,0)` is Next's default scroll restoration |
| `setInterval(tick, 1000)` | `useEffect` + `setInterval` + `clearInterval` in a top-level client provider |
| `param("url")` first-run dialog | `useSearchParams()` inside a `<Suspense>` boundary, in a client effect |

### Browser-only inventory for this spec

Everything below must live in a **client component** (`"use client"`), and nothing below may run during SSR/prerender:

- `localStorage` — `ACT.theme` writes `upcause-theme`.
- `document.documentElement.setAttribute("data-theme", …)` and `<meta name="theme-color">` mutation.
- `<dialog>.showModal()` / `.close()` and the backdrop click test.
- `navigator.clipboard.writeText` (`ACT.copy`).
- `document.activeElement`, `selectionStart`, `setSelectionRange` (focus restoration — not ported).
- `location.hash`, `location.href`, `hashchange`, `scrollTo`.
- `setTimeout` (toast 5200 ms), `setInterval(tick, 1000)`.
- `form.requestSubmit()` (the `?url=` first-monitor auto-submit).
- `param("url")` — reads the document query string.
- Global `document` listeners for click/submit/input/change/keydown.

### Hydration / ancestor-state selectors to preserve

| Selector depends on | Set by | Notes |
| --- | --- | --- |
| `html[data-theme="light"|"dark"]` | the no-flash head script + `ACT.theme` | must be set before first paint; React must not fight it — read it in an effect, never render theme-dependent markup on the server |
| `.side.open` | `ACT.menu`, cleared on `Escape` | mobile drawer |
| `a.nl[aria-current="page"]`, `.tabs a[aria-current="page"]` | `shell()` / `tabs()` | derive from `usePathname()` |
| `.seg button[aria-pressed="true"]` | `seg()` | derive from state |
| `.fd[hidden]` | `applyShow()` | conditional fields |
| `.in[aria-invalid="true"]` | `fail()` | validation |
| `.pal-i.on` | palette keyboard nav | highlighted result |
| `dialog#dlg[open]`, `dialog#dlg.wide` | `openDlg` | native dialog state + wide variant |
| `#root`, `#main`, `#toasts`, `#side`, `#dlg`, `#pal-q`, `#pal-l`, `f-{name}`, `dlg-t` | static skeleton / builders | `#main` is the skip-link target; keep the ids |

UNCLEAR: the brief mentions an `html[data-hero]` hook and a `.js` class — neither appears in lines 676–791 or 1307–1340. If they exist they are set in the `<head>` script or the marketing sections; check the skeleton spec.
