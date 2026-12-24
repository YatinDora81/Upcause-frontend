# 31 — Home page behaviour, part 2

Source of truth: `temp/index.html`, inline page script, **lines 2830–2991** (script sections 5–9).
Shared helpers quoted from lines 2534–2556; markup references quoted from the lines noted inline.

Covers:

| § | Title (verbatim from the source comment) | Lines |
|---|---|---|
| 5 | `The night clock: counts down to the visitor's next 3:01 a.m., in their own local time` | 2830–2856 |
| 6 | `Menu, the phone bar, and the "Start monitoring" buttons` | 2858–2885 |
| 7 | `The two URL forms` | 2887–2907 |
| 8 | `Escalation policy: run the night yourself` | 2909–2961 |
| 9 | `The theme switch, the status page draft, and the plain-English plan` | 2963–2991 |

Section 10 (`swapLogo`) and 11 (halftone horizons) start at line 2993 and belong to the next spec.

---

## 0. Shared module scope (needed by every section below)

Declared once at the top of the same IIFE (lines 2534–2556) — reproduce faithfully:

```js
/* Your sign-up page. Both URL forms go there and add the address typed as ?url=... */
const SIGNUP_URL = "";

const $   = (sel, el = document) => el.querySelector(sel);
const all = (sel, el = document) => [...el.querySelectorAll(sel)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const two = (n) => String(n).padStart(2, "0");
const live = $("#live");
const say  = (text) => { live.textContent = text; };
const part = (fn) => { try { fn(); } catch (err) { if (window.console) console.error(err); } };   // one broken part cannot stop the others
```

Key consequences:

- **`SIGNUP_URL` is the empty string in the shipped file.** Every branch guarded by `if (SIGNUP_URL)` / `if (!SIGNUP_URL)` therefore takes the *disconnected* path today. Both paths must be implemented.
- `reduce` is read **once at script start** — it does **not** react to the media query changing later. (A React port may legitimately subscribe to changes, but note it as a deviation.)
- `say()` writes into `#live`, which is `<p class="sr" id="live" role="status"></p>` (line 1264) — a single, page-wide, polite live region shared by §8 and §9.
- `part()` is a try/catch wrapper: **each section is independently fault-isolated**. In React this maps to one component/hook per section (optionally under an error boundary), never one giant effect.
- Browser-only APIs used in this range: `matchMedia`, `localStorage`, `Date`, `toLocaleTimeString`, `toLocaleString`, `setInterval`, `requestAnimationFrame` / `cancelAnimationFrame`, `performance.now`, `IntersectionObserver`, `window.location`. **Everything in this file must live in client components.**

---

## 1. Section 5 — The night clock

### 1.1 Markup contract (lines 2483–2489, do not change)

```html
<p class="end-now">It’s <b id="now-time">late</b> where you are. Your next 3:01 a.m. is in</p>
<p class="sr" id="clock-sr"></p>
<div class="clock" id="clock" aria-hidden="true">
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>hours</small></span><b>:</b>
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>minutes</small></span><b>:</b>
  <span class="cg"><i><span>0</span></i><i><span>0</span></i><small>seconds</small></span>
</div>
```

- `all("#clock i span")` must return **exactly 6 spans in document order**: H₁ H₂ M₁ M₂ S₁ S₂.
- The whole visual clock is `aria-hidden="true"`; the accessible text lives in `#clock-sr`.
- Server-rendered initial digits are all `0`; `#now-time` server-renders the literal word `late`. Note the curly apostrophe in `It’s` (U+2019).

### 1.2 Code (lines 2831–2856), verbatim logic

```js
part(() => {
  const tiles = all("#clock i span"), nowEl = $("#now-time"), clockSr = $("#clock-sr");
  let ready = false;
  const draw = () => {
    const now = new Date(), next = new Date(now);
    next.setHours(3, 1, 0, 0);
    if (next <= now) next.setDate(next.getDate() + 1);
    const at301 = now.getHours() === 3 && now.getMinutes() === 1;   // during that minute the clock rests at zero
    const left = at301 ? 0 : Math.max(0, Math.floor((next - now) / 1000));
    const h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60, s = left % 60;
    const digits = two(h) + two(m) + two(s);
    tiles.forEach((tile, i) => {
      if (tile.textContent === digits[i]) return;
      tile.textContent = digits[i];
      if (ready && !reduce) { tile.classList.remove("tick"); void tile.offsetWidth; tile.classList.add("tick"); }
    });
    const label = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    if (nowEl.textContent !== label) {
      nowEl.textContent = label;
      clockSr.textContent = h + " hours and " + m + " minutes until your next 3:01 a.m.";
    }
    ready = true;
  };
  draw();
  setInterval(draw, 500);
});
```

### 1.3 Rules, literally

1. **Target** = today at `03:01:00.000` **local**; if that instant is already `<= now`, roll to tomorrow (`setDate(getDate() + 1)` — DST-aware via the Date object, which is why `setHours`/`setDate` are used rather than arithmetic).
2. **The 3:01 a.m. minute special case:** while the local clock reads `03:01:xx`, `left` is forced to `0`, so the display rests at `00:00:00` for that whole minute instead of jumping to `23:59:59`.
3. `h` can reach `23`; the hours pair is never more than two digits.
4. **Digit diffing:** a span is only written when its character actually changes. This is what makes the `tick` animation fire per-digit rather than on all six every tick.
5. **Tick animation:** `classList.remove("tick")` → `void tile.offsetWidth` (forced reflow to restart the CSS animation) → `classList.add("tick")`. Suppressed on the **first** `draw()` (`ready === false`) and whenever `reduce` is true. The `.tick` class is never removed afterwards except by the next change.
6. **`#now-time`** shows the visitor's current wall clock via `toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })` — `[]` means "the browser's default locale", so the output is locale-dependent (`"11:42 PM"` in en-US, `"23:42"` in en-GB). Do not hard-code a format.
7. **`#clock-sr` is written only when the minute label changes** (it is nested inside the `nowEl.textContent !== label` guard), i.e. roughly once a minute — not twice a second. Exact template:
   `` `${h} hours and ${m} minutes until your next 3:01 a.m.` `` — note the lowercase `a.m.` with periods, and that the numbers are unpadded integers (`0 hours and 7 minutes`, not `00`).
8. **Cadence:** `draw()` once immediately, then `setInterval(draw, 500)` — 2 Hz, deliberately faster than 1 Hz so the seconds digit never visibly lags. The interval is **never cleared** in the original.

### 1.4 Timings

| Thing | Value |
|---|---|
| Poll interval | `500 ms` |
| Seconds resolution | 1 s (floored) |
| `#clock-sr` update frequency | once per change of the locale minute label |
| Tick animation | defined in CSS as `.tick` (see the CSS spec); JS only toggles the class |

### 1.5 Accessibility

- `#clock` is `aria-hidden="true"` → the six digits are never announced.
- `#clock-sr` has class `sr` (visually hidden) and **no `role` / `aria-live`** → it is *not* announced on change; it is static text a screen-reader user encounters while reading. **Do not add `aria-live` to it** — that would announce every minute.
- `#now-time` is a plain `<b>` inside a sentence; also not a live region.

### 1.6 Hydration hazard (critical)

`new Date()` and `toLocaleTimeString` depend on the visitor's clock, timezone and locale. The server must emit the static markup above (`0` digits, the word `late`, empty `#clock-sr`) and the client must only start writing **after mount**. Never compute the initial digits during render.

---

## 2. Section 6 — Menu, phone bar (dock), and "Start monitoring" buttons

Three independent `part()` blocks.

### 2.1 Block A — the `<details class="menu">` disclosure (lines 2859–2864)

```js
const menu = $(".menu");
menu.addEventListener("click", (e) => { if (e.target.closest("a")) menu.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) menu.open = false; });
document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
```

Markup: `<details class="menu">` at line 1309; its panel contains anchors, including
`<div class="menu-foot"><a class="btn btn-t" href="/login">Log in</a><a class="btn btn-f" href="#top" data-go>Start monitoring</a></div>` (line 1313).

State machine — a single boolean, owned by the native `open` property:

| From | Trigger | To |
|---|---|---|
| closed | user activates `<summary>` (native) | open |
| open | user activates `<summary>` (native) | closed |
| open | `click` **inside** `.menu` whose `e.target.closest("a")` is truthy | closed |
| open | `keydown` with `e.key === "Escape"` **anywhere on document** | closed |
| open | `click` on document where `!menu.contains(e.target)` | closed |

Notes:
- Both document listeners are **bubble phase, not capture**, and attached to `document`.
- The outside-click close relies on the click reaching `document`; a handler that calls `stopPropagation` would defeat it.
- The in-menu anchor close fires for *any* `<a>` in the panel, including `/login` and `#top`.
- No focus is returned to the `<summary>` on Escape in the original. **UNCLEAR whether intentional; preserve as-is unless the design team says otherwise.**
- No `aria-expanded` is managed by JS — `<details>` handles it natively.

### 2.2 Block B — the sticky phone dock (lines 2865–2874)

```js
const dock = $("#dock");
if (!("IntersectionObserver" in window)) return;
const inView = new Set();
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) inView.add(e.target); else inView.delete(e.target); });
  dock.classList.toggle("on", inView.size === 0);
});
[$("#top .join"), $("#tonight"), $(".foot")].forEach((el) => { if (el) io.observe(el); });
```

- Dock markup (line 2528): `<div class="dock" id="dock"><a class="btn btn-f" href="#top" data-go>Start monitoring</a></div>`.
- Observed sentinels, in this order: **`#top .join`** (the hero form, line 1342), **`#tonight`** (the closing section, line 2480), **`.foot`** (the footer, line 2509). Each is resolved with `querySelector` → first match only; a `null` is skipped silently.
- **No `IntersectionObserver` options** → root = viewport, `rootMargin: "0px"`, `threshold: 0`. So "in view" means "at least one pixel intersects".
- The dock shows (`.on`) **only when none of the three sentinels is intersecting** — i.e. the visitor is in the middle of the page, away from both CTAs and the footer.
- Progressive enhancement: with no `IntersectionObserver`, the block returns early and `.on` is never added → the dock stays in its CSS default (hidden). Same for a JS failure.
- The observer is never disconnected in the original; in React it must be disconnected on unmount.

### 2.3 Block C — every `[data-go]` "Start monitoring" button (lines 2875–2885)

```js
all("[data-go]").forEach((a) => {
  if (SIGNUP_URL) { a.href = SIGNUP_URL; return; }
  a.addEventListener("click", (e) => {
    e.preventDefault();
    const field = $("#url-top");
    field.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    field.focus({ preventScroll: true });
  });
});
```

`[data-go]` elements in the markup (all are `<a ... href="#top">`):

| Line | Element |
|---|---|
| 1308 | `<a class="btn btn-f btn-s nav-cta" href="#top" data-go>Start monitoring</a>` |
| 1313 | `<a class="btn btn-f" href="#top" data-go>Start monitoring</a>` (inside `.menu-foot`) |
| 2518 | `<a href="#top" data-go>Start monitoring</a>` (inside `<nav class="foot-col" aria-label="Account">`) |
| 2528 | `<a class="btn btn-f" href="#top" data-go>Start monitoring</a>` (inside `#dock`) |

Two modes:

- **`SIGNUP_URL` truthy** → the `href` is rewritten to `SIGNUP_URL` and **no click listener is attached**. The link navigates normally. No `?url=` parameter is appended for these links (unlike the forms in §7).
- **`SIGNUP_URL` falsy (shipped state)** → `preventDefault()`, then scroll `#url-top` into view (`block: "center"`, `behavior: "smooth"` unless `reduce`, in which case `"auto"`), then `focus({ preventScroll: true })`.

Order matters: scroll first, focus second with `preventScroll` so the browser's own focus scroll does not fight the smooth scroll.

No-JS fallback: `href="#top"` jumps to the hero section.

---

## 3. Section 7 — The two URL forms

### 3.1 Markup contract

Hero form (lines 1342–1348):

```html
<form class="join rise" style="--i:2" data-start novalidate>
  <div class="join-row">
    <input id="url-top" name="url" type="text" inputmode="url" autocomplete="url" autocapitalize="none"
           spellcheck="false" placeholder="your-site.com" aria-label="Website or API address" aria-describedby="msg-top">
    <button class="btn btn-f" type="submit">Start monitoring</button>
  </div>
  <p class="join-msg" id="msg-top" role="status"></p>
</form>
```

Closing-section form (lines 2492–2499):

```html
<form class="join" data-start novalidate>
  <label class="sr" for="url-end">Website or API address</label>
  <div class="join-row">
    <input id="url-end" name="url" type="text" inputmode="url" autocomplete="url" autocapitalize="none"
           spellcheck="false" placeholder="your-site.com" aria-describedby="msg-end">
    <button class="btn btn-f" type="submit">Start monitoring</button>
  </div>
  <p class="join-msg" id="msg-end" role="status"></p>
</form>
```

Differences to preserve exactly: the hero input is labelled with `aria-label="Website or API address"`; the end input uses a visually hidden `<label class="sr" for="url-end">Website or API address</label>`. Both use `type="text"` (**not** `type="url"`) plus `novalidate` on the form, so the browser never shows its own bubble.

### 3.2 Code (lines 2888–2907)

```js
all("form[data-start]").forEach((form) => {
  const input = $('input[name="url"]', form), msg = $(".join-msg", form);
  const tell = (text, bad) => { msg.textContent = text; msg.classList.toggle("err", !!bad); };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let value = input.value.trim();
    if (value && !/^https?:\/\//i.test(value)) value = "https://" + value;
    let target = null;
    try { target = new URL(value); } catch (err) { target = null; }
    if (!target || !/^[^\s.]+(\.[^\s.]+)+$/.test(target.hostname)) {
      tell("That does not look like an address. Try something like your-site.com.", true);
      input.focus();
      return;
    }
    if (!SIGNUP_URL) { tell("This form is not connected yet. Set SIGNUP_URL in the page script to your sign-up page.", true); return; }
    window.location.href = SIGNUP_URL + (SIGNUP_URL.includes("?") ? "&" : "?") + "url=" + encodeURIComponent(target.href);
  });
});
```

### 3.3 Validation rules, exactly

1. `value = input.value.trim()` — leading/trailing whitespace stripped; the input's own value is **not** rewritten.
2. **Scheme prefixing:** if `value` is non-empty **and** does not match `/^https?:\/\//i`, prepend the literal `"https://"`. Case-insensitive, so `HTTP://x.com` and `HtTpS://x.com` are left alone. An empty string is *not* prefixed (so it stays `""`).
3. `new URL(value)` inside try/catch; on throw, `target = null`. (`new URL("")` throws → empty submit is an error.)
4. **Hostname test:** `/^[^\s.]+(\.[^\s.]+)+$/.test(target.hostname)`
   - at least one dot,
   - no empty label (nothing before the first dot, between dots, or after the last dot),
   - no whitespace in any label.
   - Accepts: `your-site.com`, `api.example.co.uk`, `1.2.3.4`, `xn--80ak6aa92e.com`.
   - Rejects: `localhost`, `example` (no dot), `example.` (trailing dot), `.com`, `a..b`.
   - Note `URL` already lowercases and punycodes the hostname, and strips any port/path/credentials from `hostname`.
   - **IPv6** literals such as `http://[::1]/` yield `hostname === "[::1]"` → no dot → rejected. Consistent with the original; keep it.
5. If either check fails → `tell(<error>, true)` + `input.focus()` + return.
6. Otherwise, if `SIGNUP_URL` is falsy → `tell(<not-connected>, true)` and return. **Focus is NOT moved in this branch** (deliberate asymmetry — preserve it).
7. Otherwise navigate: `SIGNUP_URL + (SIGNUP_URL.includes("?") ? "&" : "?") + "url=" + encodeURIComponent(target.href)`. Note `target.href` is the **normalised** URL (scheme added, trailing slash added for a bare host, lowercased host).

### 3.4 Every message string (verbatim — there are only two, both errors)

| Case | String | `err` class |
|---|---|---|
| Not a parseable/host-shaped address (includes the empty submit) | `That does not look like an address. Try something like your-site.com.` | added |
| Valid address but `SIGNUP_URL` is empty | `This form is not connected yet. Set SIGNUP_URL in the page script to your sign-up page.` | added |

**There is no success message.** Success is a full-page navigation. `tell(text, false)` exists in the helper signature but is never called in this section — the message is never cleared by this code path. (It *is* cleared by the auth-dialog script below.)

CSS hooks: `.join-msg{min-height:20px;margin-top:8px;font-size:13.5px;color:var(--t3);text-align:center}` and `.join-msg.err{color:var(--down)}` (lines 160–161). The `min-height:20px` reserves space so the layout does not jump when a message appears.

### 3.5 Interaction with the later auth-dialog script (lines 3740–3752) — IMPORTANT

A *separate* IIFE near the end of the document adds a **capture-phase** `submit` listener on `document`, gated by a flag `SIGNUP_ON_START`:

```js
if (SIGNUP_ON_START) document.addEventListener("submit", (e) => {
  const form = e.target;
  if (!form.matches || !form.matches("form[data-start]")) return;
  const field = one('input[name="url"]', form), msg = one(".join-msg", form);
  let value = field ? field.value.trim() : "", target = null;
  if (value && !/^https?:\/\//i.test(value)) value = "https://" + value;
  try { target = new URL(value); } catch (err) { target = null; }
  if (!target || !/^[^\s.]+(\.[^\s.]+)+$/.test(target.hostname)) return;   /* not an address yet: the page's own form explains why */
  e.preventDefault();
  e.stopPropagation();
  if (msg) { msg.textContent = ""; msg.classList.remove("err"); }
  open("signup", { url: target.href, host: target.hostname });
}, true);
```

Behaviour contract: **when the address is valid, the capture listener wins and the §7 handler never runs** (`stopPropagation` on capture), the message is cleared, and the signup dialog opens with `{ url, host }`. When the address is invalid, it returns without preventing anything, so the §7 handler runs and prints the error. The duplicated validation must stay byte-identical between the two. Full details belong to the auth-dialog spec; recorded here so the React port keeps a **single** validation function shared by both.

---

## 4. Section 8 — Escalation policy simulator ("run the night yourself")

Source comment (lines 2909–2911), verbatim:

> `One real second plays one minute. The alert goes out at 03:01:36, 29 s into the outage:`
> `$97 at the start, $1,097 when step 2 rings, $2,097 when step 3 does.`

### 4.1 DOM contract

Container `#sim` (line 2038, `<div class="box body" id="sim">`) holding `<ol class="flow">` (lines 2040–2061) with, in document order:

| Index | Element | Server-rendered class | Server-rendered `.nd-r` text |
|---|---|---|---|
| node 0 | `<li class="nd tile done">` "On-call engineer", `Step 1` / `03:01:36` | `nd tile done` | `Told. No answer.` |
| wire 0 | `<li class="wire" aria-hidden="true" style="--p:1"><span>5 min</span><i></i></li>` | — | — |
| node 1 | `<li class="nd tile hit">` "Next on call", `Step 2` / `03:06:36` | `nd tile hit` | `Acknowledged at 03:07:19.` |
| wire 1 | `<li class="wire" aria-hidden="true" style="--p:.143"><span>5 min</span><i></i></li>` | — | — |
| node 2 | `<li class="nd tile off">` "The whole team", `Step 3` / `03:11:36` | `nd tile off` | `Never ran.` |

Bar (lines 2062–2066):

```html
<div class="sim-bar">
  <p class="sim-n"><span class="lab">Clock</span><b id="sim-clock">03:07:19</b></p>
  <p class="sim-n"><span class="lab">Cost so far</span><b class="bad" id="sim-cost">$1,240</b></p>
  <p class="sim-v" id="sim-v">That night: five quiet minutes, so the next person on call was rung. Acknowledged at 03:07:19, rolled back at 03:07:38.</p>
  <p class="sim-btns">
    <button class="btn btn-f btn-s" type="button" id="sim-run"><svg class="ic solid" aria-hidden="true"><use href="#i-play"/></svg><span id="sim-run-l">Run it yourself</span></button>
    <button class="btn btn-f btn-s" type="button" id="sim-ack" hidden><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>Acknowledge</button>
  </p>
</div>
```

Selectors used: `all(".nd", sim)` → 3 nodes, `all(".wire", sim)` → 2 wires, `all(".nd-r", sim)` → 3 result lines (index-aligned with the nodes).

### 4.2 Constants and pure helpers (lines 2917–2922)

```js
const SENT = 3 * 3600 + 96, STEP = 300, END = 2 * STEP, SPEED = 60;
const WAITING = ["Waiting for an answer…", "Ringing…", "Calling everyone…"];
const SILENT  = ["Told. No answer.", "Rang. No answer.", ""];
const clock = (s) => { s = Math.floor(s); return two(Math.floor(s / 3600)) + ":" + two(Math.floor(s / 60) % 60) + ":" + two(s % 60); };
const dur   = (s) => (s >= 60 ? Math.floor(s / 60) + " min " : "") + (s % 60) + " s";
const usd   = (t) => "$" + Math.round((29 + t) * 12000 / 3600).toLocaleString("en-US");
```

| Name | Value | Meaning |
|---|---|---|
| `SENT` | `10896` s = **03:01:36** | when the alert went out |
| `STEP` | `300` simulated seconds = 5 min | one escalation step |
| `END` | `600` simulated seconds = 10 min | whole policy elapsed |
| `SPEED` | `60` | simulated seconds per real second → **1 real s = 1 simulated min** |
| outage offset | `29` (literal inside `usd`) | the alert fires 29 s after the outage started |
| cost rate | `12000 / 3600` $/s = **$12,000 per hour** | |

`WAITING` and `SILENT` use the **single-character ellipsis `…` (U+2026)**, not three dots. `SILENT[2]` is the **empty string** (step 3 never becomes a "past" step, so its silent copy is never shown).

`usd` checkpoints: `usd(0) === "$97"`, `usd(300) === "$1,097"`, `usd(600) === "$2,097"` — matches the header comment. Thousands separator comes from `toLocaleString("en-US")`, pinned to en-US so it is locale-stable.

`clock` checkpoints: `clock(SENT) === "03:01:36"`, `clock(SENT + 300) === "03:06:36"`, `clock(SENT + 600) === "03:11:36"`.

`dur` examples: `dur(45) === "45 s"`, `dur(60) === "1 min 0 s"`, `dur(90) === "1 min 30 s"`.

### 4.3 Mutable state

```js
let raf = 0, t0 = 0, t = 0, step = -1;
```

- `t` — simulated seconds since the alert, clamped to `[0, END]`.
- `step` — index of the node currently ringing: `-1` (not started) | `0` | `1` | `2`.
- `raf` — the rAF handle; `0` means "not running". Doubles as the "is a run in progress" flag.
- `t0` — `performance.now()` at the start of the run.

### 4.4 Render functions (verbatim)

```js
const readout = () => {
  clockEl.textContent = clock(SENT + t);
  costEl.textContent  = usd(t);
  wires.forEach((w, i) => w.style.setProperty("--p", Math.min(1, Math.max(0, (t - i * STEP) / STEP)).toFixed(3)));
};

const paint = (cur, ended) => nodes.forEach((n, i) => {
  if (i < cur)       { n.className = "nd tile done";  lines[i].textContent = SILENT[i]; }
  else if (i > cur)  { n.className = "nd tile " + (ended ? "off" : "idle"); lines[i].textContent = ended ? "Never ran." : "Not reached yet."; }
  else if (ended)    { n.className = "nd tile hit";   lines[i].textContent = "Acknowledged at " + clock(SENT + t) + "."; }
  else               { n.className = "nd tile ringing"; lines[i].textContent = WAITING[i]; }
});

const finish = (text) => {
  cancelAnimationFrame(raf); raf = 0;
  verdict.textContent = text; say(text);
  ack.hidden = true; run.hidden = false; runLabel.textContent = "Run it again";
};
```

Notes:

- `paint` assigns `n.className` wholesale — **any other class on the `<li>` is destroyed.** The node classes are exactly `nd tile done | nd tile off | nd tile idle | nd tile hit | nd tile ringing`.
- `--p` is a **string with 3 decimals** (`toFixed(3)`), set as an inline custom property on each `.wire`. Wire *i* fills linearly from `0.000` to `1.000` while `t` moves from `i*STEP` to `(i+1)*STEP`.
- `finish` always re-labels the run button to `Run it again` (so the initial `Run it yourself` only ever shows before the first run).

### 4.5 The frame loop and the two buttons

```js
const frame = (now) => {
  t = Math.min(END, Math.max(0, (now - t0) / 1000 * SPEED));
  const s = t >= END ? 2 : Math.floor(t / STEP);
  if (s !== step) { step = s; paint(step, false); }
  readout();
  if (t >= END) { finish("Ten minutes of silence, so the whole team is being called. " + usd(t) + " so far, and still climbing."); return; }
  raf = requestAnimationFrame(frame);
};

run.addEventListener("click", () => {
  t = 0; step = -1; t0 = performance.now();
  verdict.textContent = "The alert is out. Press Acknowledge when you would have woken up.";
  run.hidden = true; ack.hidden = false; ack.focus();
  raf = requestAnimationFrame(frame);
});

ack.addEventListener("click", () => {
  if (!raf || step < 0) return;
  paint(step, true); readout();
  finish(step === 0
    ? "Acknowledged " + dur(Math.floor(t)) + " after the alert. Steps 2 and 3 never run, and nobody else is woken. " + usd(t) + " so far."
    : "On-call slept through it, so the next person was rung and acknowledged at " + clock(SENT + t) + ". Step 3 never runs. " + usd(t) + " so far.");
});
```

- `t` is derived from **elapsed wall time**, not accumulated per frame → frame drops do not slow the run, and a backgrounded tab resumes at the correct `t`.
- `paint` is called **only when `step` changes**, so the per-frame cost is just `readout()`.
- `run`'s click does **not** paint; the first `requestAnimationFrame` callback does (`step` goes `-1 → 0`).
- `ack`'s guard `if (!raf || step < 0) return;` makes a click after the run has finished a no-op.

### 4.6 State machine

```
IDLE (server markup: done / hit / off, run visible "Run it yourself", ack hidden)
  └─ click #sim-run ──► RUNNING(step 0)   t=0, t0=now, verdict = "The alert is out. …", run hidden, ack shown+focused
       ├─ t reaches 300  ──► RUNNING(step 1)
       ├─ t reaches 600  ──► ENDED_TIMEOUT  (paint(2,false) then finish(timeout verdict))
       └─ click #sim-ack ──► ENDED_ACK(step) (paint(step,true), readout, finish(ack verdict))
ENDED_* : run visible "Run it again", ack hidden
  └─ click #sim-run ──► RUNNING(step 0)  (full reset; wires reset via readout)
```

### 4.7 Timeline (real seconds, SPEED = 60)

| Real t | Sim t | Sim clock | Cost | Node states | Wire `--p` |
|---|---|---|---|---|---|
| 0.000 s | 0 | `03:01:36` | `$97` | 0 ringing `Waiting for an answer…`, 1 idle `Not reached yet.`, 2 idle `Not reached yet.` | w0 `0.000`, w1 `0.000` |
| 2.5 s | 150 | `03:04:06` | `$597` | unchanged | w0 `0.500`, w1 `0.000` |
| 5.0 s | 300 | `03:06:36` | `$1,097` | 0 done `Told. No answer.`, 1 ringing `Ringing…`, 2 idle `Not reached yet.` | w0 `1.000`, w1 `0.000` |
| 7.5 s | 450 | `03:09:06` | `$1,597` | unchanged | w0 `1.000`, w1 `0.500` |
| 10.0 s | 600 | `03:11:36` | `$2,097` | 0 done, 1 done `Rang. No answer.`, 2 **ringing** `Calling everyone…` | w0 `1.000`, w1 `1.000` |

At the timeout, `paint(2, false)` runs *before* `finish`, so **node 2 is left in the `ringing` state after the run ends** (not `hit`, not `off`) and shows `Calling everyone…`. This is intentional: the team is still being called. Cost reads `$2,097` and the verdict says it is "still climbing".

Total run length: `END / SPEED = 10 real seconds`; each step is `5 real seconds`.

### 4.8 Every verdict / line string (verbatim)

Verdict (`#sim-v`, also passed to `say()` except for the start line):

| When | String |
|---|---|
| run starts | `The alert is out. Press Acknowledge when you would have woken up.` *(set directly, **not** announced via `say`)* |
| timeout at 10 min | `Ten minutes of silence, so the whole team is being called. $2,097 so far, and still climbing.` *(the `$…` is `usd(t)` with `t === 600`)* |
| ack while step 0 | `Acknowledged ` + `dur(Math.floor(t))` + ` after the alert. Steps 2 and 3 never run, and nobody else is woken. ` + `usd(t)` + ` so far.` — e.g. `Acknowledged 2 min 30 s after the alert. Steps 2 and 3 never run, and nobody else is woken. $597 so far.` |
| ack while step 1 (or 2) | `On-call slept through it, so the next person was rung and acknowledged at ` + `clock(SENT + t)` + `. Step 3 never runs. ` + `usd(t)` + ` so far.` — e.g. `On-call slept through it, so the next person was rung and acknowledged at 03:09:06. Step 3 never runs. $1,597 so far.` |

Node result lines (`.nd-r`):

| State | String |
|---|---|
| ringing, index 0 | `Waiting for an answer…` |
| ringing, index 1 | `Ringing…` |
| ringing, index 2 | `Calling everyone…` |
| done, index 0 | `Told. No answer.` |
| done, index 1 | `Rang. No answer.` |
| done, index 2 | `` (empty — unreachable in practice) |
| not reached, run in progress | `Not reached yet.` |
| not reached, run ended | `Never ran.` |
| acknowledged (the current node) | `Acknowledged ` + `clock(SENT + t)` + `.` → e.g. `Acknowledged at 03:04:06.` — **note the template is `"Acknowledged at " + clock(...) + "."`** |

Button label (`#sim-run-l`): `Run it yourself` initially → `Run it again` after any `finish`.

### 4.9 Accessibility

- `#sim-run` and `#sim-ack` are `type="button"`; visibility is toggled with the **`hidden` property** (not a class).
- `ack.focus()` is called on run start, so keyboard users land on Acknowledge immediately.
- **Known quirk:** `finish()` sets `ack.hidden = true` while `#sim-ack` may still hold focus → focus falls back to `<body>` and the keyboard position is lost. The original never restores it. *Recommended (flagged as a deviation from the source): call `run.focus()` inside `finish()` when `document.activeElement === ack`.* Do not change it silently.
- `say(text)` pushes each terminal verdict into `#live` (`role="status"`, polite). The start verdict is deliberately **not** announced.
- `#sim-v` itself has no `role`/`aria-live`, so the announcement is not duplicated.
- `.wire` list items are `aria-hidden="true"`; the `--p` animation is decorative.
- **UNCLEAR:** nothing here consults `reduce`; the 10-second animation plays identically with `prefers-reduced-motion: reduce`. It is user-initiated, which is the usual justification, but confirm with the designer.

---

## 5. Section 9 — Theme switch, status-page draft, plain-English plan

Three independent `part()` blocks.

### 5.1 Block A — the theme switch (lines 2964–2978)

```js
const root = document.documentElement, btn = $("#theme"), meta = $('meta[name="theme-color"]');
const paint = () => {
  const light = root.getAttribute("data-theme") === "light";
  btn.setAttribute("aria-label", light ? "Switch to the dark theme" : "Switch to the light theme");
  if (meta) meta.setAttribute("content", light ? "#f5f5f4" : "#0a0a0a");
};
btn.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
  root.setAttribute("data-theme", next);
  paint();
  try { localStorage.setItem("upcause-theme", next); } catch (err) { /* private mode: the choice lasts for this visit only */ }
});
paint();
```

Button markup (line 1306):

```html
<button class="theme" id="theme" type="button" aria-label="Switch to the light theme">
  <svg class="ic t-sun" aria-hidden="true"><use href="#i-sun"/></svg>
  <svg class="ic t-moon" aria-hidden="true"><use href="#i-moon"/></svg>
</button>
```

Head (lines 26, 32):

```html
<html lang="en" data-theme="dark" data-hero="pixel">
<meta name="theme-color" content="#0a0a0a">
```

**The blocking bootstrap script, head, lines 38–47 — must be inlined before first paint:**

```html
<script>
(function () {
  var THEME = "dark";   /* what a first-time visitor gets: "dark", "light", or "auto" to follow their device */
  var root = document.documentElement, t = THEME;
  try { var saved = localStorage.getItem("upcause-theme"); if (saved === "dark" || saved === "light") t = saved; } catch (e) {}
  if (t === "auto") t = window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  root.setAttribute("data-theme", t);
  root.setAttribute("data-hero", "pixel");   /* this page ships the pixel hero only */
  root.classList.add("js");
})();
</script>
```

| Fact | Value |
|---|---|
| **localStorage key** | `upcause-theme` |
| Accepted stored values | `"dark"` \| `"light"` (anything else is ignored and the default is used) |
| Default for a first-time visitor | `"dark"` (the `THEME` constant; supports `"auto"` → `prefers-color-scheme: light`) |
| Attribute written | `document.documentElement[data-theme]` = `"dark"` \| `"light"` |
| **meta theme-color (light)** | `#f5f5f4` |
| **meta theme-color (dark)** | `#0a0a0a` |
| aria-label when **light** is active | `Switch to the dark theme` |
| aria-label when **dark** is active | `Switch to the light theme` |
| Also set by the bootstrap | `data-hero="pixel"` on `<html>`, class `js` on `<html>` |

Toggle logic detail: `next` is `"dark"` **only** when the current value is exactly `"light"`; any other value (including a missing attribute) flips to `"light"`. So a page with no `data-theme` behaves as dark.

`localStorage.setItem` is wrapped in try/catch for Safari private mode / disabled storage — the choice then lasts only for the visit. **The write only happens on an explicit click; the bootstrap never writes.**

The icon swap is pure CSS, not JS (line 180): `html[data-theme="light"] .t-sun, html:not([data-theme="light"]) .t-moon { display:none }` — i.e. in light mode the moon shows, in dark mode the sun shows.

No `aria-pressed` is used; the state is carried entirely by the `aria-label` wording. Keep it that way (a toggle button with a *changing* label should not also carry `aria-pressed`).

Ancestor-state selectors that depend on this attribute: everything matching `html[data-theme="light"] …` (dozens of rules — see the CSS specs), plus `html.js` and `html[data-hero="pixel"]`.

### 5.2 Block B — the status-page draft (lines 2979–2985)

```js
$("#sp-post").addEventListener("click", () => {
  $("#sp").classList.add("posted");
  $("#sp-draft").classList.add("done");
  say("The update is posted on the status page.");
});
```

- Trigger: `<button class="btn btn-f btn-s" type="button" id="sp-post">Approve and post</button>` (line 2321), inside `<p class="acts draft-go">` alongside a decorative `<span class="btn btn-t btn-s fake" aria-hidden="true">Edit</span>`.
- Targets: `#sp` (line 2311, `<div class="sp tile" id="sp">`) gains `posted`; `#sp-draft` (line 2318, `<div class="draft" id="sp-draft">`) gains `done`.
- Announcement (verbatim): `The update is posted on the status page.`
- **One-way** — `classList.add` only. Repeated clicks are idempotent for the classes but **re-announce** each time (`live.textContent` is reassigned to the same string; note some screen readers will not re-announce an identical value). The button is never disabled or hidden by JS; if it disappears, it is CSS reacting to `.done` / `.posted`.

### 5.3 Block C — the plain-English plan (lines 2986–2991)

```js
$("#plan-ok").addEventListener("click", () => {
  $("#plan").classList.add("done");
  say("Monitor created. Tested from Singapore first: 200 in 184 ms.");
});
```

- Trigger: `<button class="btn btn-f btn-s" type="button" id="plan-ok">Confirm</button>` (line 2373), inside `<p class="acts plan-go">` next to `<span class="btn btn-t btn-s fake" aria-hidden="true">Edit plan</span>`.
- Target: `#plan` (line 2368, `<div class="chat" id="plan">`) gains `done`.
- Announcement (verbatim): `Monitor created. Tested from Singapore first: 200 in 184 ms.`
- One-way, same notes as Block B.

---

## 6. DOM ids and selectors touched by this range

| id / selector | Section | What the script does |
|---|---|---|
| `#clock i span` (×6) | 5 | writes a digit, toggles `.tick` |
| `#now-time` | 5 | writes the locale time label |
| `#clock-sr` | 5 | writes the screen-reader countdown sentence |
| `.menu` (`<details>`) | 6 | reads/writes `.open` |
| `#dock` | 6 | toggles class `on` |
| `#top .join`, `#tonight`, `.foot` | 6 | IntersectionObserver targets (read-only) |
| `[data-go]` (×4) | 6 | rewrites `href` **or** binds a scroll-and-focus click |
| `#url-top` | 6, 7 | scroll target + focus target; also a form field |
| `form[data-start]` (×2) | 7 | `submit` listener |
| `input[name="url"]` (scoped) | 7 | reads `.value`, calls `.focus()` |
| `.join-msg` (`#msg-top`, `#msg-end`) | 7 | writes `textContent`, toggles `.err` |
| `#sim` | 8 | scope root |
| `.nd` (×3), `.nd-r` (×3), `.wire` (×2) inside `#sim` | 8 | rewrites `className`, `textContent`, `--p` |
| `#sim-clock`, `#sim-cost`, `#sim-v` | 8 | writes `textContent` |
| `#sim-run`, `#sim-run-l`, `#sim-ack` | 8 | toggles `hidden`, writes label, `focus()` |
| `#theme` | 9 | click handler, writes `aria-label` |
| `meta[name="theme-color"]` | 9 | writes `content` |
| `document.documentElement` | 9 | writes `data-theme` |
| `#sp`, `#sp-draft`, `#sp-post` | 9 | adds `posted` / `done`, click handler |
| `#plan`, `#plan-ok` | 9 | adds `done`, click handler |
| `#live` | 8, 9 | shared `role="status"` live region via `say()` |

## 7. Event inventory

| Target | Event | Phase | Section |
|---|---|---|---|
| `.menu` | `click` | bubble | 6 |
| `document` | `keydown` (Escape) | bubble | 6 |
| `document` | `click` (outside close) | bubble | 6 |
| each `[data-go]` | `click` | bubble | 6 (only when `SIGNUP_URL` is falsy) |
| each `form[data-start]` | `submit` | bubble | 7 |
| `document` | `submit` | **capture** | auth script (3740), pre-empts §7 |
| `#sim-run` | `click` | bubble | 8 |
| `#sim-ack` | `click` | bubble | 8 |
| `#theme` | `click` | bubble | 9 |
| `#sp-post` | `click` | bubble | 9 |
| `#plan-ok` | `click` | bubble | 9 |
| — | `setInterval` 500 ms | — | 5 |
| — | `requestAnimationFrame` loop | — | 8 |
| — | `IntersectionObserver` | — | 6 |

None of these are removed in the original; **every one needs a cleanup in the React port.**

## 8. Accessibility summary

- Single shared polite live region `#live` (`<p class="sr" id="live" role="status">`), written by `say()` in §8 and §9 only.
- Per-form status regions `#msg-top` / `#msg-end` carry `role="status"` in the markup and are wired to their inputs via `aria-describedby`. Error text appears there, so the error announces itself without moving focus first — but focus **is** moved back to the input (invalid-address branch only).
- `#clock-sr` is visually hidden and **deliberately not a live region**.
- `#clock` is `aria-hidden="true"`; all `.wire` list items are `aria-hidden="true"`; the decorative `Edit` / `Edit plan` chips are `aria-hidden="true"`.
- Focus moves in exactly three places: §6 `#url-top` (after a `[data-go]` click), §7 the offending input, §8 `#sim-ack` on run start. Plus the unresolved focus-loss quirk in §8 `finish()`.
- The theme button communicates state through its `aria-label` only.
- `prefers-reduced-motion` affects §5 (no `.tick`) and §6 (`scrollIntoView` behaviour `auto` instead of `smooth`). It does **not** affect §8.

---

## 9. React 19 / Next.js 16 porting plan

### 9.1 Component split

| Component | File (suggested) | `"use client"` | Notes |
|---|---|---|---|
| `ThemeBootScript` | rendered in `app/layout.tsx` `<head>` | no (raw inline `<script dangerouslySetInnerHTML>`) | Must be the **blocking, pre-hydration** copy of the lines 38–47 script. Do not use `next/script` with `afterInteractive` — that reintroduces a flash. Set `data-theme`, `data-hero="pixel"` and `class="js"` on `<html>` here. |
| `ThemeToggle` | `components/ThemeToggle.tsx` | yes | §9 Block A |
| `NightClock` | `components/NightClock.tsx` | yes | §5 |
| `NavMenu` | `components/NavMenu.tsx` | yes | §6 Block A — keep the native `<details>` |
| `PhoneDock` | `components/PhoneDock.tsx` | yes | §6 Block B |
| `StartMonitoringLink` | `components/StartMonitoringLink.tsx` | yes | §6 Block C — one component used in all 4 `[data-go]` slots |
| `UrlStartForm` | `components/UrlStartForm.tsx` | yes | §7 — props: `inputId`, `msgId`, label mode (`aria-label` vs visible `<label class="sr">`) |
| `EscalationSim` | `components/EscalationSim.tsx` | yes | §8 |
| `StatusPageDraft` | `components/StatusPageDraft.tsx` | yes | §9 Block B |
| `PlanChat` | `components/PlanChat.tsx` | yes | §9 Block C |
| `LiveRegion` + `useAnnounce()` | `components/LiveRegion.tsx` | yes | the single `#live` node; expose `announce(text)` via context so `EscalationSim`, `StatusPageDraft` and `PlanChat` share it |

Shared module `lib/startUrl.ts`: export `normaliseStartUrl(raw): { ok: true; url: URL } | { ok: false }` implementing §3.3 exactly, plus the two message constants. Both `UrlStartForm` and the signup dialog must import it — never duplicate the regex.

Shared `lib/config.ts`: `export const SIGNUP_URL = "";` (ideally `process.env.NEXT_PUBLIC_SIGNUP_URL ?? ""`).

Shared `lib/usePrefersReducedMotion.ts`: read once on mount to match the original's snapshot semantics (or subscribe and document the deviation).

### 9.2 Per-component guidance

**NightClock.** Render the static markup (six `0`s, `late`, empty `#clock-sr`) on the server. In a `useEffect`, run `draw()` once then `setInterval(draw, 500)`; clear it on unmount. Keep the imperative DOM writes via refs — do **not** drive six digits through React state at 2 Hz, and do not re-render on every tick. Keep the `tile.textContent === digit` short-circuit and the `void tile.offsetWidth` reflow; React cannot express "restart this animation" declaratively. Guard the first pass with a `ready` ref so the first paint does not animate.

**NavMenu.** Keep `<details className={styles.menu}>` with a ref; set `ref.current.open = false` from the three handlers. Attach the two `document` listeners in a `useEffect` with cleanup. React's synthetic events are delegated at the root container, so the outside-click handler must be a real `document.addEventListener` (bubble phase) as in the original.

**PhoneDock.** `useEffect` creating the `IntersectionObserver` with **no options**, observing the three refs (hoist them via context or `document.querySelector` fallbacks — but prefer refs). Keep the `Set` of intersecting targets, and drive a single boolean state `on`. `observer.disconnect()` on cleanup. Feature-detect `"IntersectionObserver" in window` and bail out (leaving `on === false`).

**StartMonitoringLink.** `href={SIGNUP_URL || "#top"}`; attach `onClick` only when `!SIGNUP_URL`. Get `#url-top` via a shared ref/context rather than `document.querySelector` if practical; a `document.getElementById("url-top")` lookup inside the handler is acceptable and matches the original.

**UrlStartForm.** `onSubmit` with `e.preventDefault()`, uncontrolled input + ref (matches the original and avoids per-keystroke renders). Message in local state `{ text: string; err: boolean }`, rendered into `<p className={cx(styles.joinMsg, err && styles.err)} id={msgId} role="status">`. Keep `min-height: 20px` on the message so the layout never shifts. Navigation uses `window.location.href = …` (a full document navigation, deliberately **not** `router.push`, because the sign-up page may be a different app).

**EscalationSim.** The run loop must stay imperative: refs for `rafRef`, `t0Ref`, `tRef`, `stepRef`, and refs to the three `<li>`s, the three `.nd-r`s, the two wires, clock, cost. Drive `className`, `textContent` and `style.setProperty("--p", …)` directly inside the rAF callback. Only `runHidden` / `ackHidden` / `runLabel` / `verdict` need to be React state (they change at most a few times per run) — but note that `paint` overwrites `className` wholesale, so CSS Modules class names must be composed into the exact same five strings (`${nd} ${tile} ${done}` etc.) via a helper. `cancelAnimationFrame(rafRef.current)` in the effect cleanup. Keep `toLocaleString("en-US")` pinned.

**ThemeToggle.** On mount, read `document.documentElement.getAttribute("data-theme")` into state (never read `localStorage` during render). The `aria-label` and the `meta[name="theme-color"]` content derive from that state. Update the meta tag imperatively (`document.querySelector('meta[name="theme-color"]')!.setAttribute("content", …)`) — Next's metadata API cannot flip it at runtime. Wrap the `localStorage.setItem("upcause-theme", next)` in try/catch. Because the bootstrap script has already set the attribute before hydration, render the button with a **stable** server label (`Switch to the light theme`, matching line 1306) and correct it in a `useEffect` to avoid a hydration mismatch; alternatively suppress hydration warning on that one attribute. Document whichever you choose.

**StatusPageDraft / PlanChat.** Trivial one-way booleans: `const [posted, setPosted] = useState(false)` driving the `posted` / `done` classes, plus `announce(<string>)` in the click handler. Announce on **every** click to match the original (re-assigning the same text).

### 9.3 Non-negotiables

1. No `localStorage`, `Date`, `matchMedia`, `performance.now`, `IntersectionObserver` or `requestAnimationFrame` access during render or on the server.
2. The theme bootstrap must be a render-blocking inline script in `<head>`, before any stylesheet-dependent paint.
3. Every listener, interval, rAF and observer gets a cleanup.
4. All copy strings in this document are final; copy them character-for-character including the `…` (U+2026), `’` (U+2019) and the `a.m.` punctuation.
5. The validation regexes `/^https?:\/\//i` and `/^[^\s.]+(\.[^\s.]+)+$/` must be shared with the signup-dialog code path.
