# Home behaviour — part 1 (script sections 1–4)

Source of truth: `temp/index.html`, lines **2541–2828** (inline `<script>`, non-module, runs after the markup).
Everything below is transcribed literally from that range. Where the behaviour depends on markup that is
outside the range, it is marked `UNCLEAR:`.

---

## 0. Shared module-scope helpers (lines 2541–2566)

These are defined once, above section 1, and used by every section in this document.

```js
const ICONS = "https://api.iconify.design/logos/";
const LOGOS = {
  slack:    ICONS + "slack-icon.svg",
  discord:  ICONS + "discord-icon.svg",
  whatsapp: ICONS + "whatsapp-icon.svg",
  telegram: ICONS + "telegram.svg",
  gmail:    ICONS + "google-gmail.svg"
};

const $   = (sel, el = document) => el.querySelector(sel);
const all = (sel, el = document) => [...el.querySelectorAll(sel)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const two  = (n) => String(n).padStart(2, "0");
const live = $("#live");
const say  = (text) => { live.textContent = text; };
const part = (fn) => { try { fn(); } catch (err) { if (window.console) console.error(err); } };
```

Resolved logo URLs (verbatim):

| key | URL |
| --- | --- |
| `slack` | `https://api.iconify.design/logos/slack-icon.svg` |
| `discord` | `https://api.iconify.design/logos/discord-icon.svg` |
| `whatsapp` | `https://api.iconify.design/logos/whatsapp-icon.svg` |
| `telegram` | `https://api.iconify.design/logos/telegram.svg` |
| `gmail` | `https://api.iconify.design/logos/google-gmail.svg` |

Notes:

* `reduce` is evaluated **once at script-evaluation time** — it is a snapshot, not a live listener.
  It is read by sections 1, 2, 3 and 4 (heal buttons). Browser-only: `matchMedia`.
* `live` is `#live` — an aria-live region defined in the markup (UNCLEAR: exact attributes are outside
  this range; markup docs `20-/21-home-markup-*.md` own it). `say(text)` replaces its `textContent`.
* `part(fn)` is a crash-isolation wrapper: "one broken part cannot stop the others" (comment at line 2556).
  Every one of the five blocks below is wrapped in `part(...)`, so a throw in one leaves the others alive.
* `two` is declared here but **not used** anywhere in lines 2541–2828 (it is used by section 5, the night
  clock, which is outside this document).

### `swapLogo(glyph)` (lines 2557–2566)

```js
/* Swap one glyph for its real logo, but only once the file has really loaded */
const swapLogo = (glyph) => {
  const src = LOGOS[glyph.getAttribute("data-logo")];
  if (!src) return;
  const img = new Image();
  img.className = "ic logo";
  img.alt = "";
  img.onload = () => { if (glyph.parentNode) glyph.replaceWith(img); };
  img.src = src;
};
```

* Progressive enhancement: the inline SVG/glyph stays unless the remote icon actually decodes.
* The replacement `<img>` always gets `class="ic logo"` and `alt=""`.
* The `glyph.parentNode` guard means: if the glyph is not in a document/fragment when `onload` fires,
  nothing is swapped. Section 2 calls `swapLogo` on a **detached clone** before appending it, so there is
  a real (pre-existing) race where a warm-cache icon can fail to swap. Preserve the ordering if you want
  identical behaviour; see the porting plan for the safe fix.
* Browser-only: `new Image()`, network fetch.

---

## 1. The demo incident (lines 2568–2695)

Header comment, verbatim:

```
/* ===== 1. The demo incident =====
   Fixed numbers so the page tells one story: 29 s when the alert goes out ($97),
   6 min 12 s when you open it ($1,240), 6 min 31 s when the rollback lands ($1,303). */
```

### 1.1 DOM handles

| const | selector | scope |
| --- | --- | --- |
| `stage` | `#demo` | document |
| `app` | `#app` | document |
| `toggle` | `#toggle` | document |
| `steps` | `.step` (all) | inside `#demo` |
| `statusEl` | `#status` | document |
| `tally` | `#tally` | document |
| `logT` | `#log-t` | document |
| `logX` | `#log-x` | document |
| `rv.sgp / rv.fra / rv.iad` | `[data-r="sgp"] .rv`, `[data-r="fra"] .rv`, `[data-r="iad"] .rv` | inside `#app` |
| (click target) | `#fix` | document |
| `slots` | every `[data-bind]` | inside `#app`, grouped by `el.dataset.bind` |

`REGIONS = ["sgp", "fra", "iad"]` — order is load-bearing (Singapore, Frankfurt, Virginia).

### 1.2 Data literals (verbatim)

```js
const AT = [0, 0, 7, 24, 372, 391, 391];      // seconds since the first failed check, at steps 0 to 6
const SENT_AT = 29;
const DWELL = [2000, 1900, 2200, 2500, 2400];
const TALLY = ["3 of 3 passing", "1 of 3 failing, asking the others", "3 of 3 failing", "3 of 3 failing", "3 of 3 failing", "3 of 3 passing", "3 of 3 passing"];
const LOG = [
  ["03:00:37", "Check passed from Virginia. 200 in 203 ms."],
  ["03:01:07", "Check failed from Singapore. Asking two more regions."],
  ["03:01:14", "Confirmed by Frankfurt and Virginia. Incident opened."],
  ["03:01:31", "Evidence saved. Likely cause found."],
  ["03:06:36", "No answer for 5 minutes. Escalated to you."],
  ["03:07:38", "Rolled back to #481. All regions pass."],
  ["03:07:40", "Postmortem drafted. Ready to edit."]
];
const LOG_SENT = ["03:01:36", "Alert sent to on-call: cause, impact, cost so far."];
const RATE = 12000 / 3600;        // $12,000 an hour, so $200 a minute
```

`RATE` = 3.3333… USD per second.

### 1.3 Mutable state

```js
let step = 4, elapsed = AT[4], raf = 0, seq = [], playing = false, seen = false;
```

* `step` — current step index 0…6 (the visible step chips are 1…6; step 0 is the "all passing" pre-roll).
* `elapsed` — seconds, **fractional during tweens**.
* `raf` — current `requestAnimationFrame` id.
* `seq` — array of pending `setTimeout` ids (the whole playing timeline).
* `playing` — drives the toggle button label and the `.paused` class.
* `seen` — one-shot latch for the IntersectionObserver autoplay.

### 1.4 Formatting + binding helpers

```js
const put  = (key, text) => (slots[key] || []).forEach((el) => { if (el.textContent !== text) el.textContent = text; });
const span = (s) => { s = Math.floor(s); const m = Math.floor(s / 60); return (m ? m + " min " : "") + (s % 60) + " s"; };
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const paint = () => { put("cost", money(elapsed * RATE)); put("age", span(elapsed)); };
const pick  = (wrap, kind) => [...wrap.children].forEach((el) => el.classList.toggle("on", el.classList.contains(kind)));
const log   = (row) => { logT.textContent = row[0]; logX.textContent = row[1]; };
const later = (ms, fn) => { seq.push(setTimeout(fn, ms)); };
```

* Only two bind keys exist in this section: **`cost`** and **`age`**. Any number of `[data-bind="cost"]`
  / `[data-bind="age"]` elements inside `#app` are updated together.
* `put` is write-guarded (`if (el.textContent !== text)`) — relevant because `paint()` runs every rAF frame.
* `span(0)` → `"0 s"`; `span(7)` → `"7 s"`; `span(372)` → `"6 min 12 s"`; `span(391)` → `"6 min 31 s"`.
* `money` is **locale-pinned to `en-US`** with exactly 2 decimals: `money(372*RATE)` → `"$1,240.00"`,
  `money(391*RATE)` → `"$1,303.33"`, `money(29*RATE)` → `"$96.67"`.
  Note the header comment says "$97" at 29 s while the rendered value is `$96.67`; the channel copy in
  section 2 also says `$97`. Reproduce both as-is — this is intentional rounding in prose, not a bug to fix.
* `pick(wrap, kind)` toggles the class `on` on each **direct child** of `wrap`, true only for the child
  that carries the class `kind`. Used for `#status` (kinds `susp` / `dn` / `up`) and each region's `.rv`
  (kinds `bad` / `wait` / `ok`).
  UNCLEAR: the exact child markup of `#status` and `.rv` lives in the markup spec; this section only
  requires that each wrapper has one child per kind.

### 1.5 `tweenTo(target, ms)` — the cost/age counter

```js
function tweenTo(target, ms) {
  cancelAnimationFrame(raf);
  if (reduce || !ms) { elapsed = target; paint(); return; }
  const from = elapsed, t0 = performance.now();
  const frame = (now) => {
    const p = Math.min(1, Math.max(0, (now - t0) / ms)), eased = 1 - Math.pow(1 - p, 3);
    elapsed = from + (target - from) * eased;
    paint();
    if (p < 1) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}
```

* Easing: **ease-out cubic**, `1 - (1 - p)³`, computed in JS (not CSS).
* Reduced motion, or `ms` falsy → snap instantly.
* Browser-only: `requestAnimationFrame`, `cancelAnimationFrame`, `performance.now`.

### 1.6 `mark(n, ms)` — the step rail

```js
function mark(n, ms) {
  stage.style.setProperty("--dur", (ms || 1) + "ms");
  steps.forEach((b, i) => {
    const k = i + 1;
    b.classList.remove("now");
    b.classList.toggle("past", k < n);
    if (k === n) { void b.offsetWidth; b.classList.add("now"); b.setAttribute("aria-current", "step"); }
    else b.removeAttribute("aria-current");
  });
}
```

* Writes the CSS custom property **`--dur`** on `#demo` (inline style), value `"<ms>ms"`, defaulting to
  `"1ms"` when `ms` is `0`/`undefined`. The CSS progress animation on `.step.now` reads it.
* `void b.offsetWidth` is a **forced synchronous reflow** between `remove("now")` and `add("now")` so the
  CSS animation restarts. This must be preserved (in React: remove class, force layout read, add class —
  or restart via the Web Animations API / `animation` re-trigger).
* `.past` on every step strictly before `n`; `.now` + `aria-current="step"` on step `n` only; `aria-current`
  removed from all others. With `n === 0` no step is `now` and none is `past`.
* The step buttons are indexed 1…6 by DOM order (`i + 1`).

### 1.7 `show(n, ms)` — one frame of the story

```js
function show(n, ms) {
  step = n;
  mark(n, ms);
  for (let i = 1; i <= 6; i++) app.classList.toggle("s" + i, n >= i);
  const down = n >= 2 && n <= 4;
  stage.classList.toggle("is-down", down);
  pick(statusEl, n === 1 ? "susp" : down ? "dn" : "up");
  const r = n === 1 ? ["bad", "wait", "wait"] : down ? ["bad", "bad", "bad"] : ["ok", "ok", "ok"];
  REGIONS.forEach((c, i) => pick(rv[c], r[i]));
  tally.textContent = TALLY[n];
  tally.className = "lab " + (n === 1 ? "warn" : down ? "bad" : "ok");
  log(LOG[n]);
}
```

Resulting table (ancestor-state classes the CSS keys off):

| n | `#app` classes | `#demo` `.is-down` | `#status` `.on` child | sgp / fra / iad `.rv` `.on` child | `#tally` text | `#tally` class | `#log-t` / `#log-x` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | — (all s1–s6 off) | no | `up` | ok / ok / ok | `3 of 3 passing` | `lab ok` | `03:00:37` / `Check passed from Virginia. 200 in 203 ms.` |
| 1 | `s1` | no | `susp` | bad / wait / wait | `1 of 3 failing, asking the others` | `lab warn` | `03:01:07` / `Check failed from Singapore. Asking two more regions.` |
| 2 | `s1 s2` | **yes** | `dn` | bad / bad / bad | `3 of 3 failing` | `lab bad` | `03:01:14` / `Confirmed by Frankfurt and Virginia. Incident opened.` |
| 3 | `s1 s2 s3` | **yes** | `dn` | bad / bad / bad | `3 of 3 failing` | `lab bad` | `03:01:31` / `Evidence saved. Likely cause found.` |
| 4 | `s1…s4` | **yes** | `dn` | bad / bad / bad | `3 of 3 failing` | `lab bad` | `03:06:36` / `No answer for 5 minutes. Escalated to you.` |
| 5 | `s1…s5` | no | `up` | ok / ok / ok | `3 of 3 passing` | `lab ok` | `03:07:38` / `Rolled back to #481. All regions pass.` |
| 6 | `s1…s6` | no | `up` | ok / ok / ok | `3 of 3 passing` | `lab ok` | `03:07:40` / `Postmortem drafted. Ready to edit.` |

`#tally`'s class is **replaced wholesale** (`className = "lab …"`), so it must carry no other classes.

### 1.8 `setPlaying(v)` / `halt()` / `jump(n)`

```js
function setPlaying(v) {
  playing = v;
  stage.classList.toggle("paused", !v);
  toggle.textContent = v ? "Pause demo" : "Replay from 03:01";
}
function halt() {
  seq.forEach(clearTimeout); seq = [];
  cancelAnimationFrame(raf);
  app.classList.remove("fixing", "sent");
}
function jump(n) { halt(); setPlaying(false); elapsed = AT[n]; show(n); paint(); }
```

* Button copy, verbatim, both states: **`Pause demo`** (playing) and **`Replay from 03:01`** (paused).
* `#demo` gets the class **`paused`** whenever not playing.
* `jump(n)` calls `show(n)` with no `ms`, so `--dur` becomes `1ms` (effectively instant step animation).

### 1.9 `play()` — the autoplay timeline

```js
/* Play the night once, from 03:01 to the moment it escalates to you. Then wait. */
```

Cumulative absolute offsets from the call to `play()` (all `setTimeout`, ids collected into `seq`):

| t (ms) | action |
| --- | --- |
| 0 (sync) | `halt(); setPlaying(true); elapsed = 0; show(0); paint();` → `--dur:1ms`, cost `$0.00`, age `0 s` |
| 2000 | `show(1, 1900)` → `--dur:1900ms` |
| 3900 | `show(2, 2200)` and `tweenTo(7, 500)` |
| 6100 | `show(3, 2500)` and `tweenTo(24, 500)` |
| 8600 | `app.classList.add("sent"); show(4, 3700); log(LOG_SENT); tweenTo(29, 400);` — note `3700 = DWELL[4] + 1300` and `LOG_SENT` **overrides** `LOG[4]` written by `show(4, …)` |
| 11000 | `app.classList.remove("sent"); log(LOG[4]); tweenTo(372, 1200);` |
| 12300 | `setPlaying(false); say("The alert has escalated to you. Press Roll back.");` |

Live-region copy, verbatim: `The alert has escalated to you. Press Roll back.`

The `sent` class on `#app` is therefore on for **2400 ms** (8600→11000) and is the CSS hook for the
"alert sent" flourish. At t=12300 the demo rests on step 4 (`$1,240.00`, `6 min 12 s`) with the toggle
reading `Replay from 03:01`.

### 1.10 `fix()` — the rollback

```js
/* The rollback: regions recover one at a time, then the incident closes at 6 min 31 s */
function fix() {
  if (step !== 4 || app.classList.contains("fixing") || app.classList.contains("sent")) return;
  halt(); setPlaying(true);
  elapsed = AT[4]; paint();
  app.classList.add("fixing");
  mark(5, 1700);
  REGIONS.forEach((c, i) => later(reduce ? 0 : 450 + i * 380, () => pick(rv[c], "ok")));
  tweenTo(AT[5], 1500);
  later(reduce ? 50 : 1700, () => {
    app.classList.remove("fixing");
    elapsed = AT[5]; show(5, 2600); paint();
    say("Rolled back to 481. All three regions pass. The incident closed after 6 minutes 31 seconds.");
  });
  later(reduce ? 900 : 4300, () => { show(6); setPlaying(false); });
}
```

* **Guard**: only runs from step 4, and only when `#app` has neither `fixing` nor `sent`.
* Region recovery staggering (normal motion): sgp at **450 ms**, fra at **830 ms**, iad at **1210 ms**.
  Reduced motion: all three at **0 ms**.
* Cost tween: `372 → 391` over **1500 ms** (ease-out cubic), i.e. `$1,240.00 → $1,303.33`,
  age `6 min 12 s → 6 min 31 s`.
* Step rail jumps to step 5 immediately with `--dur: 1700ms`; at 1700 ms (50 ms reduced) `show(5, 2600)`
  re-marks it with `--dur: 2600ms`; at 4300 ms (900 ms reduced) `show(6)` lands (`--dur: 1ms`) and
  `setPlaying(false)` restores the `Replay from 03:01` label.
* Live-region copy, verbatim:
  `Rolled back to 481. All three regions pass. The incident closed after 6 minutes 31 seconds.`

### 1.11 Events + bootstrap

```js
toggle.addEventListener("click", () => { if (playing) jump(step); else play(); });
steps.forEach((b, i) => b.addEventListener("click", () => jump(i + 1)));
$("#fix").addEventListener("click", fix);
jump(4);                    // open on the moment that matters
app.classList.add("go");
if (!reduce && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    if (seen || !entries[entries.length - 1].isIntersecting) return;
    seen = true; io.disconnect(); play();
  }, { threshold: 0.5 });
  io.observe(app);
}
```

* `#toggle` acts as **pause** while playing (freezes on the current step via `jump(step)`) and as
  **replay** otherwise.
* Each `.step` is a clickable button that scrubs to that step (1-indexed).
* `#fix` is the "Roll back" button. UNCLEAR: its label text lives in the markup, not here.
* No keyboard handlers beyond native button `click` (so Enter/Space work for free — keep them as
  real `<button>`s).
* `jump(4)` is the **initial state**: step 4, `6 min 12 s`, `$1,240.00`, `#demo.paused`,
  toggle = `Replay from 03:01`.
* `app.classList.add("go")` is a one-way "JS is alive, animations may run" flag on `#app`.
* IntersectionObserver: `threshold: 0.5` on `#app`, uses the **last** entry, fires once
  (`seen` latch + `disconnect()`), then `play()`. Skipped entirely under reduced motion or when IO is
  unsupported. Browser-only.

---

## 2. Channels — the same alert in each of the nine channels (lines 2697–2764)

Header comment, verbatim:

```
/* ===== 2. Channels: the same alert, the way each of the nine channels carries it =====
   Each entry in CH is one channel, in the same order as the nine buttons.
     k      which layout draws it (see VIEW): mail, thread, bubble, notif, call or code
     via    the words on the pill between the incident and the alert
     late   set when it goes out after five quiet minutes (step 2 of the policy)
     off    set when the sample escalation policy does not use it
   Everything else went out at 03:01:36, as in the escalation section below. */
```

### 2.1 Shared rows literal

```js
const ROWS = [["Confirmed", "3 of 3 regions"], ["Why", "502s began 3 minutes after deploy #482"], ["Cost", "$97 so far, rising by $200 a minute"]];
```

`ROWS.slice(1)` (used by Slack) = `[["Why", "502s began 3 minutes after deploy #482"], ["Cost", "$97 so far, rising by $200 a minute"]]`.

### 2.2 `CH` — the nine channel payloads, verbatim, in button order

**0 — Email** (`k: "mail"`)
```js
{ k: "mail", via: "Send an email", where: "Inbox", when: "3:01 AM",
  h: "In the inbox you already check.",
  pts: ["Gmail, Outlook or any address", "The whole write-up in one email", "Roll back straight from the email"],
  t: "checkout-api is down: 502s after deploy #482",
  rows: ROWS,
  acts: ["Roll back #482", "Open the incident"] }
```

**1 — Slack** (`k: "thread"`)
```js
{ k: "thread", via: "Post to Slack", where: "#incidents", when: "3:01 AM",
  h: "Where your team is already talking.",
  pts: ["Posts to the channel you choose", "Roll back from the thread", "Acknowledge from the thread"],
  t: "checkout-api is down, confirmed by 3 of 3 regions.",
  rows: ROWS.slice(1),
  acts: ["Roll back #482", "Acknowledge"] }
```

**2 — Discord** (`k: "thread"`)
```js
{ k: "thread", via: "Post to Discord", where: "#on-call", when: "3:01 AM",
  h: "In your server, with your name on it.",
  pts: ["Posts to any channel in your server", "Mentions whoever is on call", "Shows the suggested fix"],
  t: "@on-call checkout-api is down",
  rows: [["Regions", "3 of 3 failing"], ["Cost so far", "$97"], ["Fix", "Roll back #482"]],
  acts: [] }
```

**3 — Push** (`k: "notif"`)
```js
{ k: "notif", via: "Send a push", where: "Lock screen", when: "now",
  h: "On the lock screen, before you unlock.",
  pts: ["The alert from the two phones above", "Roll back without unlocking", "Acknowledge without unlocking"],
  t: "checkout-api is down",
  lines: ["Confirmed by 3 of 3 regions", "Why: 502s began after deploy #482", "Impact: checkout and orders", "Cost: $97 so far, $200 a minute"],
  acts: ["Roll back #482", "Acknowledge"] }
```

**4 — WhatsApp** (`k: "bubble"`)
```js
{ k: "bubble", via: "Send a WhatsApp", where: "Upcause, business account", when: "3:01 AM",
  h: "For people who mute everything else.",
  pts: ["A plain message to your number", "Acknowledge with one tap", "Open the incident with one tap"],
  t: "checkout-api is down",
  rows: ROWS,
  acts: ["Acknowledge", "Open the incident"] }
```

**5 — Telegram** (`k: "bubble"`, `off: true`)
```js
{ k: "bubble", via: "Message on Telegram", where: "Upcause bot", when: "3:01 AM",
  h: "A bot in the chat you choose.",
  pts: ["A group or a direct chat", "Acknowledge with one tap", "Open the incident with one tap"],
  t: "checkout-api is down",
  rows: ROWS,
  acts: ["Acknowledge", "Open the incident"],
  off: true }
```

**6 — SMS** (`k: "bubble"`, `late`)
```js
{ k: "bubble", via: "Send a text", where: "Text message", when: "3:06 AM",
  h: "A plain text to any phone.",
  pts: ["Goes out with the phone call", "No app to install", "Links to the incident"],
  t: "Upcause: checkout-api is down. 502s began after deploy #482. It has cost $1,097 so far. Open the incident: example.net/inc_7",
  rows: [],
  acts: [],
  late: "Sent 03:06:36" }
```

**7 — Phone call** (`k: "call"`, `late`)
```js
{ k: "call", via: "Place a call", where: "Incoming call", when: "+1 555 0142",
  h: "And if nobody answers, it rings.",
  pts: ["After five quiet minutes", "Reads the alert out loud", "A text goes with it"],
  t: "“checkout-api is down. It has cost $1,097 so far. Press 1 to acknowledge.”",
  late: "Rings 03:06:36" }
```
(The `t` string uses **curly quotes** `“ ”` — U+201C / U+201D. It has no `rows` and no `acts` keys at all.)

**8 — Webhook** (`k: "code"`, `off: true`)
```js
{ k: "code", via: "Call a webhook", where: "Your endpoint", when: "POST",
  h: "And to anything that reads JSON.",
  pts: ["A POST to the URL you choose", "The same facts, as JSON", "For your own tools and scripts"],
  t: '{\n  "event": "incident.opened",\n  "incident": "inc_7",\n  "monitor": "checkout-api",\n  "confirmed_by": ["sgp", "fra", "iad"],\n  "likely_cause": "deploy #482",\n  "cost_so_far_usd": 97,\n  "suggested_fix": "roll back #482"\n}',
  off: true }
```
Rendered inside `<pre>`, so the JSON reads exactly:
```
{
  "event": "incident.opened",
  "incident": "inc_7",
  "monitor": "checkout-api",
  "confirmed_by": ["sgp", "fra", "iad"],
  "likely_cause": "deploy #482",
  "cost_so_far_usd": 97,
  "suggested_fix": "roll back #482"
}
```
(No `rows`, no `acts`.)

### 2.3 Templates (lines 2717–2730)

Comment, verbatim: `/* The six layouts. Every piece of text in them comes from CH above, so it is safe to build them as HTML. */`

```js
const U = '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="u" d="M15 24v8a9 9 0 0 0 18 0v-8"/><path class="hat" d="M17 14.5 24 8.5l7 6"/></svg>';
const AVA = '<span class="ava">' + U + "</span>";
const dl = (r) => (r && r.length ? '<dl class="rows">' + r.map((x) => "<div><dt>" + x[0] + "</dt><dd>" + x[1] + "</dd></div>").join("") + "</dl>" : "");
const btns = (a) => (a && a.length ? '<p class="acts">' + a.map((x, i) => '<span class="btn btn-s fake ' + (i ? "btn-t" : "btn-f") + '">' + x + "</span>").join("") + "</p>" : "");
const card = (c, inner) => '<div class="pvc tile"><p class="pv-bar"><span class="pv-ico"></span><b>' + c.where + '</b><span class="lab">' + c.when + "</span></p>" + inner + "</div>";
```

* `btns`: **first** action gets `btn-f`, every later one gets `btn-t`; all get `btn btn-s fake`.
  They are `<span>`s, not buttons — decorative, non-interactive, not focusable.
* `dl` and `btns` return `""` for missing/empty arrays (so call/webhook render neither).
* `card` always emits an empty `<span class="pv-ico"></span>` which `show()` later fills with a cloned icon.

The six layouts:

```js
const VIEW = {
  mail: (c) => card(c, '<div class="pv-b"><p class="thr-h">' + AVA + '<b>Upcause</b><span class="lab">to on-call</span></p><p class="msg-t">' + c.t + "</p>" + dl(c.rows) + btns(c.acts) + "</div>"),

  thread: (c) => card(c, '<div class="pv-b thr">' + AVA + '<div><p class="thr-h"><b>Upcause</b><span class="chip">APP</span></p><p class="thr-t">' + c.t + "</p>" + dl(c.rows) + btns(c.acts) + "</div></div>"),

  bubble: (c) => card(c, '<div class="pv-b"><div class="bub bot"><p class="thr-t">' + c.t + "</p>" + dl(c.rows) + "<time>" + c.when + "</time></div>" + btns(c.acts) + "</div>"),

  notif: (c) => '<div class="pv-dev"><p class="lab">' + c.where + '</p><div class="nt"><span class="nt-ic us">' + U + '</span><div><p class="nt-h">' + c.t + "<span>" + c.when + '</span></p><p class="nt-b">' + c.lines.map((x) => "<span>" + x + "</span>").join("") + '</p></div></div><div class="pacts">' + c.acts.map((x) => "<span>" + x + "</span>").join("") + "</div></div>",

  call: (c) => '<div class="pv-dev call"><span class="ring"><svg class="ic" aria-hidden="true"><use href="#i-phone"/></svg></span><b>Upcause</b><span class="lab">' + c.where + ", " + c.when + '</span><p class="call-t">' + c.t + '</p><span class="key">1</span><span class="lab">Press 1 to acknowledge</span></div>',

  code: (c) => card(c, "<pre>" + c.t + "</pre>")
};
```

Hard-coded copy inside the layouts (not from `CH`):
* `mail`: `Upcause`, `to on-call`
* `thread`: `Upcause`, `APP`
* `call`: `Upcause`, `Press 1 to acknowledge`, and the literal key glyph `1`. The call layout composes its
  label as `c.where + ", " + c.when` → `Incoming call, +1 555 0142`.
* `call` references the sprite symbol `#i-phone` via `<use href="#i-phone"/>` (UNCLEAR: the sprite lives in
  the markup spec).
* `notif` and `call` do **not** use `card()`; they render `.pv-dev` directly (no `.pvc.tile`, no `.pv-bar`,
  no `.pv-ico` — so no icon clone is injected for `notif`/`call`).

### 2.4 DOM handles

```js
const tabs = all(".ch-b"), pv = $("#ch-pv"), st = $("#ch-st"), via = $("#ch-via"),
      ico = $("#ch-ico"), head = $("#ch-h"), pts = $("#ch-pts");
```

`tabs` is document-wide `.ch-b`; there must be exactly nine, in the same order as `CH`.

### 2.5 `iconOf(n)` — icon cloning

```js
/* A copy of the icon on a channel button: the real logo if it has loaded, the plain glyph if not */
const iconOf = (n) => {
  const i = $(".ch-i", tabs[n]).firstElementChild.cloneNode(true);
  if (i.hasAttribute("data-logo")) swapLogo(i);
  return i;
};
```

Deep-clones the first element child of `.ch-i` inside tab `n`. If that clone carries `data-logo`
(`slack` / `discord` / `whatsapp` / `telegram` / `gmail`), it kicks off the remote swap.
**Known race** (preserve or fix deliberately): `swapLogo` is called while the clone is still detached, so
a cached image whose `onload` fires before the clone is appended will never replace the glyph.

### 2.6 Status pill state machine (`#ch-st`)

```js
let timer = 0;
const status = (c) => {
  st.className = "tag" + (c.off ? "" : c.late ? " warn" : " ok");
  st.innerHTML = c.off ? "Add it to any step" : "<i></i>" + (c.late || "Delivered 03:01:36");
};
```

| channel | `#ch-st` class | `#ch-st` content |
| --- | --- | --- |
| normal (0,1,2,3,4) | `tag ok` | `<i></i>Delivered 03:01:36` |
| `late` (6 SMS) | `tag warn` | `<i></i>Sent 03:06:36` |
| `late` (7 call) | `tag warn` | `<i></i>Rings 03:06:36` |
| `off` (5 Telegram, 8 Webhook) | `tag` | `Add it to any step` (no `<i>`) |
| transient | `tag` | `<span class="spin"></span>Sending…` |

Transient copy, verbatim: `Sending…` (U+2026 ellipsis). Delay: **600 ms**, one shared `timer`, cleared on
every `show()`. The transient state is **skipped** when `reduce` is true or the channel is `off`.

### 2.7 `show(n)`

```js
const show = (n) => {
  const c = CH[n];
  tabs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
  clearTimeout(timer);
  if (reduce || c.off) status(c);
  else {
    st.className = "tag";
    st.innerHTML = '<span class="spin"></span>Sending…';
    timer = setTimeout(() => status(c), 600);
  }
  via.textContent = c.via;
  ico.textContent = "";
  ico.appendChild(iconOf(n));
  head.textContent = c.h;
  pts.innerHTML = c.pts.map((p) => '<li class="chip">' + p + "</li>").join("");
  pv.innerHTML = VIEW[c.k](c);
  all(".pv-ico", pv).forEach((slot) => slot.appendChild(iconOf(n)));
  if (!reduce && pv.animate) pv.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 350, easing: "cubic-bezier(.23,1,.32,1)" });
  say(c.via + ". " + c.h);
};
tabs.forEach((b, i) => b.addEventListener("click", () => show(i)));
```

* Tabs use **`aria-pressed="true"/"false"`** (toggle-button pattern, *not* `role="tab"`/`aria-selected`).
* `#ch-via` ← `c.via`; `#ch-ico` emptied then given one cloned icon; `#ch-h` ← `c.h`;
  `#ch-pts` ← `<li class="chip">…</li>` per point; `#ch-pv` ← the rendered layout.
* Entrance animation (Web Animations API, not CSS): keyframes
  `opacity 0 → 1`, `transform: translateY(8px) → none`, **duration 350 ms**,
  **easing `cubic-bezier(.23,1,.32,1)`**; guarded by `!reduce && pv.animate`.
* Live region text: `c.via + ". " + c.h`, e.g. `Send an email. In the inbox you already check.`
* **There is no initial `show(…)` call.** The first channel's panel markup must already be in the HTML
  (server-rendered), and the initial `aria-pressed` state must be set there too.
  UNCLEAR: which tab is pre-selected in the markup — check `20-/21-home-markup-*.md`. Nothing re-renders
  until the user clicks a tab. No keyboard handling beyond native button activation; no arrow-key roving.

---

## 3. Low-noise alerts: three regions vote (lines 2766–2795)

Header comment, verbatim: `/* ===== 3. Low-noise alerts: three regions vote ===== */`

### 3.1 Data literals, verbatim

```js
const CASES = [
  { confirm: false, rows: [["ok", "200, 184 ms"], ["idle", "not asked"], ["idle", "not asked"]],
    verdict: "Up. One passing check is enough, so nobody else is asked." },
  { confirm: true,  rows: [["bad", "timeout"], ["bad", "timeout"], ["bad", "timeout"]],
    verdict: "3 of 3 regions failed. An incident opens and on-call is paged." },
  { confirm: true,  rows: [["bad", "timeout"], ["ok", "200, 171 ms"], ["ok", "200, 203 ms"]],
    verdict: "1 of 3 failed, so nobody is paged. Singapore sits out until its own test checks pass." }
];
```

Row index 0/1/2 maps to the three regions in DOM order (UNCLEAR: the region labels live in the markup, but
the verdict copy names **Singapore** as row 0, consistent with section 1's `["sgp","fra","iad"]`).

### 3.2 DOM handles

```js
const vote = $("#vote");
const segs = all(".seg button", vote), resEls = all(".res", vote), lines = all(".bl path", vote), verdict = $(".verdict", vote);
let run = 0;
```

* `segs` — the three case buttons inside `#vote .seg`.
* `resEls` — three `.res` result cells.
* `lines` — three `<path>` elements inside `.bl` (the connecting SVG lines).
* `verdict` — `.verdict` inside `#vote`.

### 3.3 `setRow`

```js
const setRow = (i, tone, text) => {
  resEls[i].className = "res " + tone;
  resEls[i].textContent = text;
  lines[i].setAttribute("class", tone);
};
```

Tones used: **`ok`**, **`bad`**, **`wait`**, **`idle`**.
`className` is replaced wholesale on `.res`; the SVG path's class is set with `setAttribute("class", …)`
(required for SVG elements — note the path's class is replaced by the bare tone, with no base class).

### 3.4 `showCase(n, animate)` — state machine

```js
const showCase = (n, animate) => {
  const c = CASES[n], mine = ++run;
  const settle = (i) => setRow(i, c.rows[i][0], c.rows[i][1]);
  const at = (ms, fn) => setTimeout(() => { if (mine === run) fn(); }, ms);
  segs.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
  if (!animate || reduce) { [0, 1, 2].forEach(settle); verdict.textContent = c.verdict; return; }
  verdict.textContent = "";
  setRow(0, "wait", "checking"); setRow(1, "idle", "waiting"); setRow(2, "idle", "waiting");
  at(650, () => {
    settle(0);
    if (!c.confirm) { settle(1); settle(2); return; }
    setRow(1, "wait", "checking"); setRow(2, "wait", "checking");
  });
  if (c.confirm) { at(1350, () => settle(1)); at(1700, () => settle(2)); }
  at(c.confirm ? 2000 : 950, () => { verdict.textContent = c.verdict; });
};
segs.forEach((b, i) => b.addEventListener("click", () => showCase(i, true)));
showCase(2, false);
```

Cancellation: a monotonically increasing `run` counter; every queued callback compares its captured `mine`
to the live `run` and no-ops if a newer case has started. Timers are **not** cleared — they fire and
self-cancel.

Transient copy, verbatim: `checking`, `waiting`.

Timeline, `confirm: true` (cases 1 and 2):

| t (ms) | row 0 | row 1 | row 2 | verdict |
| --- | --- | --- | --- | --- |
| 0 | `wait` / `checking` | `idle` / `waiting` | `idle` / `waiting` | `""` |
| 650 | settle | `wait` / `checking` | `wait` / `checking` | `""` |
| 1350 | — | settle | — | `""` |
| 1700 | — | — | settle | `""` |
| 2000 | — | — | — | `c.verdict` |

Timeline, `confirm: false` (case 0):

| t (ms) | row 0 | row 1 | row 2 | verdict |
| --- | --- | --- | --- | --- |
| 0 | `wait` / `checking` | `idle` / `waiting` | `idle` / `waiting` | `""` |
| 650 | settle (`ok` / `200, 184 ms`) | settle (`idle` / `not asked`) | settle (`idle` / `not asked`) | `""` |
| 950 | — | — | — | `Up. One passing check is enough, so nobody else is asked.` |

Reduced motion (or `animate === false`): all three rows settle synchronously and the verdict is written
immediately — no timers at all.

**Initial state: `showCase(2, false)`** — case index 2 ("1 of 3 failed…") is shown statically, with
`aria-pressed="true"` on the third segment button. This runs on load and **overwrites** whatever the markup
contained.

No `say()` call in this section — the vote is not announced to the live region.

---

## 4. Cost calculator, approve button, uptime bars (lines 2797–2828)

Header comment, verbatim: `/* ===== 4. Cost calculator, the approve button, and the uptime bars ===== */`

### 4.1 Cost calculator (lines 2798–2811)

```js
const cVal = $("#c-val"), cMin = $("#c-min");
const usd = (n) => "$" + Math.round(n).toLocaleString("en-US");
const calc = () => {
  const v = Number(cVal.value), m = Number(cMin.value);
  $("#o-val").textContent = usd(v);
  $("#o-min").textContent = m + (m === 1 ? " minute" : " minutes");
  $("#o-cost").textContent = usd(v / 60 * m);
  $("#o-rate").textContent = usd(v / 60) + " a minute";
};
cVal.addEventListener("input", calc);
cMin.addEventListener("input", calc);
calc();
```

* Inputs: `#c-val` (revenue per hour, USD) and `#c-min` (minutes of downtime).
  UNCLEAR: their `type`, `min`, `max`, `step` and default `value` live in the markup — the maths here
  assumes `#c-val` is **dollars per hour** (it is divided by 60 to get a per-minute rate).
* Outputs, all `textContent`:
  * `#o-val` = `usd(v)` — whole dollars, `en-US` grouping, e.g. `$12,000`.
  * `#o-min` = `m + " minute"` when `m === 1`, else `m + " minutes"` (note the leading space in the
    suffix; singular/plural copy verbatim: ` minute` / ` minutes`).
  * `#o-cost` = `usd(v / 60 * m)`.
  * `#o-rate` = `usd(v / 60) + " a minute"` — copy suffix verbatim: ` a minute`.
* `Math.round` before formatting, so no decimals ever appear.
* Fires on the `input` event (live while dragging/typing), plus one synchronous `calc()` on load — so the
  outputs must also be correct in the server-rendered markup to avoid a flash.
* No reduced-motion branch, no timers.

### 4.2 Approve / roll-back buttons (lines 2812–2822)

```js
all("[data-heal]").forEach((row) => {
  const b = $("button", row);
  b.addEventListener("click", () => {
    if (b.disabled) return;
    b.disabled = true;
    b.textContent = "Rolling back…";
    setTimeout(() => row.classList.add("done"), reduce ? 0 : 900);
  });
});
```

* Target: every element with a `data-heal` attribute (value unused); the **first** `<button>` descendant.
* On click: guard on `disabled`, then set `disabled = true`, replace the label with **`Rolling back…`**
  (U+2026 ellipsis), and after **900 ms** (0 ms under reduced motion) add the class **`done`** to the
  `[data-heal]` row.
* One-way: there is no reset. Re-clicking is impossible (button disabled).
* UNCLEAR: the original button label and what `.done` reveals live in the markup/CSS specs.
* No `say()` call — this is not announced.

### 4.3 Uptime bars (lines 2823–2828)

```js
all(".ubars").forEach((el) => {
  const partial = (el.dataset.part || "").split(",");
  el.innerHTML = Array.from({ length: 90 }, (_, i) => "<i" + (partial.includes(String(i)) ? ' class="part"' : "") + "></i>").join("");
});
```

* For every `.ubars`, generate exactly **90** `<i>` children (90 days).
* `data-part` is a comma-separated list of **0-based indices**; those `<i>`s get `class="part"`, the rest
  get no attributes at all.
* `"".split(",")` yields `[""]`, which never matches an index string — so a missing/empty `data-part`
  produces 90 bare `<i>`s. Safe.
* Purely generative, runs once on load, no events, no timers, no reduced-motion branch.
* This is the one piece that is trivially server-renderable: the 90 `<i>`s could be emitted in JSX with no
  client JS at all.

---

## 5. Cross-cutting notes

### Ancestor / state-dependent selectors introduced here

| hook | set on | by |
| --- | --- | --- |
| `.go` | `#app` | section 1 bootstrap, permanent once JS runs |
| `.s1` … `.s6` | `#app` | `show(n)` — cumulative (`n >= i`) |
| `.sent` | `#app` | `play()` at 8600 ms, removed at 11000 ms; also cleared by `halt()` |
| `.fixing` | `#app` | `fix()` for 1700 ms (50 ms reduced); also cleared by `halt()` |
| `.is-down` | `#demo` | `show(n)` when `2 <= n <= 4` |
| `.paused` | `#demo` | `setPlaying(false)` |
| `--dur` (inline custom property) | `#demo` | `mark(n, ms)` — `"<ms>ms"`, default `"1ms"` |
| `.past` / `.now` | each `.step` | `mark()` |
| `aria-current="step"` | the current `.step` | `mark()` |
| `.on` | one child of `#status`, one child of each `.rv` | `pick()` |
| `className = "lab warn\|bad\|ok"` | `#tally` | `show()` |
| `aria-pressed` | each `.ch-b`, each `#vote .seg button` | sections 2 and 3 |
| `className = "tag[ ok\| warn]"` | `#ch-st` | section 2 |
| `className = "res ok\|bad\|wait\|idle"` | each `#vote .res` | section 3 |
| `class` attribute = tone | each `#vote .bl path` | section 3 (SVG `setAttribute`) |
| `.done` | each `[data-heal]` row | section 4.2 |
| `.part` | generated `<i>` in `.ubars` | section 4.3 |
| `disabled` | `[data-heal] button` | section 4.2 |

### Browser-only APIs used (all must live in client components)

* `matchMedia("(prefers-reduced-motion: reduce)")` — read once at module scope.
* `IntersectionObserver` (feature-detected: `"IntersectionObserver" in window`), `threshold: 0.5`.
* `requestAnimationFrame` / `cancelAnimationFrame` / `performance.now()`.
* `Element.animate(...)` (feature-detected: `pv.animate`).
* `setTimeout` / `clearTimeout` everywhere.
* `new Image()` + remote network fetch to `api.iconify.design`.
* Forced reflow via `void b.offsetWidth`.
* `Number.prototype.toLocaleString("en-US", …)` — locale is pinned, so SSR/CSR output matches.

No `localStorage`, no `Date.now()`, no `canvas` in lines 2541–2828 (the clock in section 5 is outside
this document).

### Reduced-motion summary

| behaviour | `reduce === true` |
| --- | --- |
| section 1 autoplay | IntersectionObserver is never created → the demo never autoplays; it rests at `jump(4)` until the user clicks |
| section 1 `tweenTo` | snaps to target, no rAF |
| section 1 `fix()` regions | all three at 0 ms instead of 450/830/1210 |
| section 1 `fix()` phases | 50 ms and 900 ms instead of 1700 ms and 4300 ms |
| section 1 `mark()` `--dur` | **unchanged** — CSS must handle it |
| section 2 status pill | no `Sending…` state, the final status is written immediately |
| section 2 panel entrance | `pv.animate(...)` skipped |
| section 3 `showCase` | all rows + verdict settle synchronously |
| section 4 heal button | `.done` added at 0 ms instead of 900 ms |
| section 4 calculator / ubars | no branch, unaffected |

### Easing / duration index

| where | value |
| --- | --- |
| cost/age tween | JS `1 - Math.pow(1 - p, 3)` (ease-out cubic); durations 400, 500, 1200, 1500 ms |
| channel panel entrance | `cubic-bezier(.23,1,.32,1)`, 350 ms, `opacity 0→1` + `translateY(8px)→none` |
| step rail (`--dur`) | 1, 1700, 1900, 2200, 2500, 2600, 3700 ms (CSS consumes it) |
| channel status pill | 600 ms delay |
| vote | 650 / 950 / 1350 / 1700 / 2000 ms |
| heal | 900 ms |
| demo autoplay dwells | 2000 / 1900 / 2200 / 2500 / 2400 ms + 1300 ms tail |
| rollback | 450 / 830 / 1210 / 1500 / 1700 / 4300 ms |

---

## React porting plan

General: all four sections are imperative, timer-driven and DOM-mutating. Put the **data literals in a
shared server-safe module** (e.g. `lib/home-data.ts`) so the initial markup can be server-rendered, and
keep only the animation machinery in `"use client"` components.

Replace the global `reduce` snapshot with a single `useReducedMotion()` hook
(`useSyncExternalStore` over `matchMedia`) — but note the original reads it **once**, so re-rendering on
OS preference change is a (benign) improvement; make the hook SSR-safe by returning `false` on the server.

Replace the global `say()` with a `<LiveRegion>` + `useAnnounce()` context so section 1 and section 2 can
both push into `#live` without reaching into the DOM.

### 1. Demo incident — **client component**, `<DemoIncident>`

* State: `step` (0–6), `playing`, `elapsed` (fractional seconds), `mode` (`idle | playing | sent | fixing`),
  `stepDur` (ms, drives `--dur`), `logRow` (so `LOG_SENT` can override `LOG[4]`).
* `elapsed` changes ~60×/s — do **not** put it in React state. Keep it in a ref and write the two bind
  targets (`cost`, `age`) through refs, exactly as `put()` does, inside the rAF loop. Everything else
  (step, classes) is cheap React state.
* Hooks: `useTween(ref, target, ms, reduce)` (ease-out cubic, cancels on re-call, snaps under reduce);
  `useTimeline(steps)` wrapping the `seq`/`halt()` pattern with cleanup on unmount;
  `useInViewOnce(ref, 0.5)` for the one-shot IntersectionObserver.
* The `void b.offsetWidth` restart: in React, key the `.now` step by `` `${step}-${runId}` `` or restart the
  CSS animation via `el.getAnimations().forEach(a => (a.currentTime = 0))` in a layout effect. Do not rely
  on React removing/adding the class in one commit — it will not force the reflow.
* `--dur` goes on the `#demo` wrapper as an inline style: `style={{ "--dur": `${stepDur}ms` } as CSSProperties}`.
* Render step chips as real `<button>`s with `aria-current={k === step ? "step" : undefined}`.
* Decomposition: `<DemoIncident>` (state owner) → `<StepRail>`, `<RegionGrid>`, `<StatusPill>`,
  `<CostReadout>` (ref-driven), `<LogLine>`, `<DemoControls>` (toggle + `#fix`).
* Initial server render must equal `jump(4)`: step 4, `$1,240.00`, `6 min 12 s`, `paused`,
  toggle label `Replay from 03:01`. Add `.go` in an effect (it is the "JS is alive" flag).

### 2. Channels — **client component**, `<ChannelSwitcher>`

* State: `active` (0–8) and `status` (`sending | settled`). Nothing else.
* The six `VIEW` string templates become six **React components** keyed by `c.k`
  (`MailPreview`, `ThreadPreview`, `BubblePreview`, `NotifPreview`, `CallPreview`, `CodePreview`) —
  drop `innerHTML` entirely; the original comment already notes the HTML is only safe because every string
  is a literal.
* Icon cloning: replace `iconOf()` with a `<ChannelIcon channel={k} />` component that renders the inline
  glyph and swaps to the remote logo on `img.onload` (`useState` + hidden preloader). This also removes the
  detached-clone race described in 2.5.
* Status pill: `useEffect` on `active` → if `reduce || c.off` set settled immediately, else set `sending`
  and `setTimeout(600)`; clear the timeout in the cleanup (the original's single shared `timer` is exactly
  this).
* Entrance animation: keep `Element.animate` in a layout effect keyed on `active`
  (350 ms, `cubic-bezier(.23,1,.32,1)`), or swap for a CSS animation re-keyed by `active` — either way skip
  it under reduced motion.
* Server-render the initially active channel's panel so the first paint is not empty (the original relies on
  hand-written markup for this).
* Keep `aria-pressed` toggle-button semantics; do not "upgrade" to a tablist — that would change the
  keyboard contract.

### 3. Vote — **client component**, `<RegionVote>`

* State: `caseIndex`, and `rows: [tone, text][]` plus `verdict`.
* Replace the `run` counter with an `AbortController`-style effect: `useEffect(() => { … return () => timers.forEach(clearTimeout); }, [caseIndex, runId])`. Effect cleanup gives the same cancellation guarantee more
  cleanly, but bump a `runId` on every click so clicking the *same* segment restarts the animation (the
  original does restart, because `showCase` is called unconditionally).
* SVG path tones: in JSX use `className={tone}` on `<path>` — React handles SVG `class` correctly, so
  `setAttribute` is unnecessary.
* Initial server render must equal `showCase(2, false)`: case index 2 settled, `aria-pressed="true"` on the
  third button, verdict `1 of 3 failed, so nobody is paged. Singapore sits out until its own test checks pass.`
* Decomposition: `<RegionVote>` → `<CaseSegments>`, `<VoteRow>` ×3, `<VoteVerdict>`.

### 4a. Cost calculator — **client component**, `<CostCalculator>`

* State: `value` and `minutes` (controlled inputs). Derive all four outputs during render — no effect, no
  ref writes.
* Keep `usd()` and the plural rule in a pure helper shared with the server render so SSR output matches
  (`toLocaleString("en-US")` is deterministic because the locale is pinned).
* React's `onChange` on a controlled input fires on the same events as the DOM `input` event, so range
  dragging stays live.
* Defaults must match the markup's `value` attributes so hydration does not warn.
  UNCLEAR: those defaults are in the markup spec.

### 4b. Heal / roll-back rows — **client component**, `<HealRow>`

* Smallest possible island: one component per `[data-heal]` row, state `phase: "idle" | "rolling" | "done"`.
* `onClick` → `phase = "rolling"` (button `disabled`, label `Rolling back…`) → `setTimeout(reduce ? 0 : 900)`
  → `phase = "done"` (adds `.done` to the row). Clear the timeout on unmount.
* Accept the original label as a child/prop so the server render is correct before hydration.

### 4c. Uptime bars — **server component**, `<UptimeBars part={[...]} />`

* No client JS at all: render `Array.from({ length: 90 })` in JSX, `className={part.includes(i) ? "part" : undefined}`.
* Change the API from a `data-part` string to a `number[]` prop; keep 90 as a named constant.
