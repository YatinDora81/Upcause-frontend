# 40 — The Account Dialog (`<dialog class="auth">`)

Source of truth: `temp/index.html` lines **3242–3754**.
Three pieces, in this document order in the source: `<style id="upcause-auth">` (CSS section 21),
`<dialog class="auth" id="auth">` markup, and `<script id="upcause-auth-js">`.

This is the last block before `</body>`. The HTML comment above it says the style block may be moved
into `<head>` at any time, so nothing depends on the `<style>` being inline.

---

## 0. Source header comment (verbatim, lines 3242–3249)

```
<!-- ================= ACCOUNT: log in, create an account, reset a password, confirm an email =================
     One small dialog with six views, one shown at a time: log in, create your account, reset your
     password, enter the 6-digit code, choose a new password, and "you are in".
     Every "Log in" link on the page opens it. "Start monitoring" opens it too once the address
     typed is a real one, on Create your account, and carries the address along.
     It is not connected yet: see AUTH_API and GOOGLE_CLIENT_ID at the top of the script below.
     The styles sit here with the dialog so the whole feature is one paste. You can move the
     <style> block up into <head> at any time. -->
```

---

## 1. External dependencies (defined OUTSIDE this range)

These are referenced but **not** defined in lines 3242–3756. They must already exist from the
token/base and home-CSS specs (`00-tokens-and-base.md`, `10`–`13-home-css-part*.md`):

**Custom properties:** `--float`, `--float-sh`, `--hl`, `--tile`, `--s3`, `--ol2`, `--r2`, `--r3`,
`--sans`, `--ease`, `--t1`, `--t2`, `--t3`, `--t4`, `--up`, `--down`, `--ink` (an **RGB triple**,
used as `rgba(var(--ink),.03)`), `--downc` (also an RGB triple, used as `rgba(var(--downc),.16)`).

**Keyframes:** `evin` (dialog entrance), `turn` (busy spinner), `blink` (code caret). Only
`auth-dim` is defined locally here.

**Classes from elsewhere:** `.sr` (visually-hidden utility), `.mark` / `.mark-u` / `.mark-hat`
(the logo mark), `.btn` / `.btn-f` (the page's full-width button), `.ic` (icon sizing),
`.join-msg` and `.err` (the hero "Start monitoring" form's message), `form[data-start]`
(the hero/CTA start forms), `a[href="/login"]` (every "Log in" link on the page).

**Ancestor-state selectors used here:** `html:has(.auth[open])` and `html[data-theme="light"]`.
The script also reads `document.documentElement.getAttribute("data-theme")`.

---

## 2. CSS — section 21, complete and literal (lines 3250–3347)

Section banner comment, verbatim:

```
/* ===== 21. The account dialog (new in 27, redone in 29) =====
   Plain and small: the mark, a title, one "Continue with Google" button, labelled fields, one
   full-width button, and a quiet strip at the foot that leads to another view. Only the page's
   own neutrals: no accent colour, no glow. Every control is 40px tall with the page's 10px corners. */
```

### 2.1 Page lock, shell, backdrop

```css
html:has(.auth[open]) {
  overflow: hidden;
  scrollbar-gutter: stable;
}

.auth {
  position: relative;
  width: min(100% - 24px, 400px);
  max-height: calc(100vh - 24px);
  max-height: calc(100dvh - 24px);   /* second declaration intentionally overrides the first */
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 16px;
  background: var(--float);
  color: var(--t2);
  box-shadow: inset 0 1px 0 var(--hl), var(--float-sh);
  overflow: auto;
  overscroll-behavior: contain;
}

.auth[open] { animation: evin .25s var(--ease); }

.auth::backdrop {
  background: rgba(0, 0, 0, .62);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  animation: auth-dim .2s ease-out;
}

html[data-theme="light"] .auth::backdrop { background: rgba(17, 17, 16, .34); }

@keyframes auth-dim { from { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .auth::backdrop { animation: none; }
}
```

Note: `.auth[open]{animation:evin …}` is **not** wrapped in a reduced-motion guard here — only the
backdrop dim is. If `evin` itself is reduced-motion-guarded, that guard lives in the base CSS.

### 2.2 The mark, then one view

```css
/* The mark, then one view */
.auth-mark { display: block; width: 24px; height: 36px; margin: 30px auto 0; }

.auth-v { display: grid; gap: 14px; padding: 14px 32px 28px; }
.auth-v[hidden] { display: none; }

.auth-hd { display: grid; gap: 6px; margin-bottom: 10px; text-align: center; }

.auth h2 {
  font-family: var(--sans);
  font-size: 20px;
  font-weight: 600;
  line-height: 1.3;
  letter-spacing: -.02em;
}

.auth-sub { font-size: 14px; line-height: 1.5; color: var(--t3); text-wrap: pretty; }
.auth-sub:empty { display: none; }
.auth-sub b { font-weight: 500; color: var(--t1); overflow-wrap: anywhere; }
```

`.auth-v[hidden]{display:none}` is **required** — `display:grid` would otherwise beat the UA
`[hidden]` rule. In React this must survive CSS-Modules hashing.

### 2.3 Continue with Google

```css
/* Continue with Google. The plain button stands in until GOOGLE_CLIENT_ID is set; after that
   Google draws its own button inside .auth-gsi. */
.auth-g {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ol2);
  border-radius: var(--r3);
  background: var(--tile);
  color: var(--t1);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color .2s;
}
.auth-g:hover { background: var(--s3); }

.auth-g-i { display: grid; width: 18px; height: 18px; }
.auth-g-i:empty { display: none; }
.auth-g-i img { display: block; width: 18px; height: 18px; }

.auth-gsi {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 40px;
  color-scheme: light;
}

.auth-g[hidden], .auth-gsi[hidden] { display: none; }

.auth-or { display: flex; align-items: center; gap: 12px; font-size: 12.5px; color: var(--t4); }
.auth-or::before, .auth-or::after { content: ""; flex: 1; height: 1px; background: rgba(var(--ink), .1); }
```

### 2.4 A field: label, optional inline link, input

```css
/* A field: the label, a link beside it if there is one, then the input */
.auth-f {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 6px 12px;
  align-items: baseline;
}
.auth-f label { font-size: 13px; font-weight: 500; line-height: 1.4; color: var(--t2); }
.auth-f > input, .auth-in, .auth-hint { grid-column: 1 / -1; }
.auth-f > .auth-link { grid-column: 2; grid-row: 1; font-weight: 400; color: var(--t3); }
.auth-f > .auth-link:hover { color: var(--t1); }

.auth-in { position: relative; }

.auth input {
  width: 100%;
  height: 40px;
  padding: 0 12px;
  border: 1px solid var(--ol2);
  border-radius: var(--r3);
  outline: 0;
  background: rgba(var(--ink), .03);
  color: var(--t1);
  font-size: 14.5px;
  transition: border-color .15s, box-shadow .15s;
}
.auth input::placeholder { color: var(--t4); }
.auth input:focus { border-color: var(--t1); box-shadow: 0 0 0 3px rgba(var(--ink), .12); }
.auth input[aria-invalid="true"] { border-color: var(--down); box-shadow: 0 0 0 3px rgba(var(--downc), .16); }
.auth input:-webkit-autofill {
  -webkit-text-fill-color: var(--t1);
  caret-color: var(--t1);
  transition: background-color 99999s, border-color .15s, box-shadow .15s;
}
.auth input.sr { width: 1px; height: 1px; padding: 0; border: 0; }

.auth-in input { padding-right: 44px; }

.auth-eye {
  position: absolute;
  right: 4px;
  top: 4px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--r2);
  background: transparent;
  color: var(--t3);
  cursor: pointer;
  transition: background-color .2s, color .2s;
}
.auth-eye:hover { background: rgba(var(--ink), .08); color: var(--t1); }
.auth-eye .ic { width: 17px; height: 17px; }
.auth-eye .auth-slash { display: none; }
.auth-eye[aria-pressed="true"] .auth-slash { display: inline; }

.auth-hint { font-size: 12.5px; line-height: 1.4; color: var(--t4); }
```

**Invalid-input treatment (the only one):** `.auth input[aria-invalid="true"]` →
`border-color: var(--down)` plus `box-shadow: 0 0 0 3px rgba(var(--downc), .16)`. It is driven
purely by the `aria-invalid="true"` attribute, which the script adds/removes. There is **no**
`:invalid` / `:user-invalid` styling, and every form carries `novalidate`.

**Password-reveal treatment:** the slash path inside the eye SVG is shown only when the button
itself has `aria-pressed="true"` (`.auth-eye[aria-pressed="true"] .auth-slash`).

### 2.5 Links, message, main button, foot strip, close, demo note

```css
/* Links, the message, the main button, the strip at the foot */
.auth-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--t1);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
}
.auth-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.auth-link:disabled {
  font-weight: 400;
  color: var(--t4);
  text-decoration: none;
  cursor: default;
  font-variant-numeric: tabular-nums;
}

.auth-msg { font-size: 13px; line-height: 1.45; color: var(--down); }
.auth-msg:empty { margin: -7px 0; }        /* collapses the 14px grid gap when there is no message */
.auth-msg.ok { color: var(--up); }

.auth .auth-go { width: 100%; margin-top: 4px; }
.auth-go[aria-busy="true"] { pointer-events: none; opacity: .85; }
.auth-go[aria-busy="true"]::after {
  content: "";
  width: 14px;
  height: 14px;
  border: 1.5px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: turn .7s linear infinite;
}

.auth-alt {
  margin: 12px -32px -28px;              /* bleeds out past .auth-v's 32px/28px padding */
  padding: 14px 32px;
  border-top: 1px solid rgba(var(--ink), .08);
  background: rgba(var(--ink), .03);
  font-size: 13.5px;
  color: var(--t3);
  text-align: center;
}
.auth-alt.two { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 12px; }

.auth-x {
  position: absolute;
  right: 12px;
  top: 12px;
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: var(--r2);
  background: transparent;
  color: var(--t3);
  cursor: pointer;
  transition: background-color .2s, color .2s;
}
.auth-x:hover { background: rgba(var(--ink), .08); color: var(--t1); }
.auth-x .ic { width: 16px; height: 16px; }

.auth-demo {
  padding: 10px 32px 12px;
  border-top: 1px solid rgba(var(--ink), .08);
  font-size: 12px;
  line-height: 1.45;
  color: var(--t4);
  text-align: center;
}
```

`.auth-go[aria-busy="true"]::after` is a bare pseudo-element with no absolute positioning, so it
relies on `.btn` being a flex/inline-flex container with a gap (from the base button CSS) to sit
beside the label. UNCLEAR: whether the label stays visible beside the spinner — that depends on
`.btn`'s own rules, outside this range. Reproduce `.btn` faithfully and this will follow.

### 2.6 The 6-digit code field

```css
/* The code: one real field lying over six boxes, in two joined groups of three.
   The box the next digit lands in is ringed and shows a caret. */
.auth-code { position: relative; display: flex; justify-content: center; }

.auth-cells { display: flex; align-items: center; gap: 10px; font-variant-numeric: tabular-nums; }
.auth-cells span { display: flex; }
.auth-cells i {
  display: grid;
  place-items: center;
  width: 46px;
  height: 52px;
  margin-left: -1px;
  border: 1px solid var(--ol2);
  background: rgba(var(--ink), .03);
  font-style: normal;
  font-size: 20px;
  font-weight: 500;
  line-height: 1;
  color: var(--t1);
  transition: border-color .15s, box-shadow .15s;
}
.auth-cells span i:first-child { margin-left: 0; border-radius: var(--r3) 0 0 var(--r3); }
.auth-cells span i:last-child  { border-radius: 0 var(--r3) var(--r3) 0; }
.auth-cells b { width: 10px; height: 1.5px; border-radius: 1px; background: var(--t4); }

.auth-code.on .auth-cells i.at {
  position: relative;
  z-index: 1;
  border-color: var(--t1);
  box-shadow: 0 0 0 3px rgba(var(--ink), .12);
}
.auth-code.on .auth-cells i.at:empty::after {
  content: "";
  width: 1.5px;
  height: 20px;
  background: var(--t1);
  animation: blink 1.1s ease-in-out infinite;
}
.auth-code.bad .auth-cells i { border-color: var(--down); }

.auth-code input {
  position: absolute;
  inset: 0;
  z-index: 2;
  height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  box-shadow: none;
  color: transparent;
  caret-color: transparent;
  cursor: text;
}
.auth-code input:focus { border: 0; box-shadow: none; }
.auth-code input::selection { background: transparent; }
.auth-code input:-webkit-autofill { -webkit-text-fill-color: transparent; transition: background-color 99999s; }
```

State dependencies: `.on` (field focused) and `.bad` (code rejected) are toggled on the
`.auth-code` wrapper by the script; `.at` is toggled on the individual `<i>` cells.
The caret only renders when the cell is both `.at` and `:empty`, inside an `.on` wrapper.

### 2.7 Responsive — one breakpoint

```css
@media (max-width: 560px) {
  .auth input { font-size: 16px; }                        /* stops iOS zoom-on-focus */
  .auth-v { padding: 14px 22px 24px; }
  .auth-alt { margin: 12px -22px -24px; padding-inline: 22px; }
  .auth-demo { padding-inline: 22px; }
  .auth-cells i { width: 42px; }
}
```

---

## 3. Markup — DOM order, literal (lines 3349–3433)

Root element:

```html
<dialog class="auth" id="auth" aria-labelledby="auth-h-login">
```

`aria-labelledby` is **mutated by the script** on every pane change to the current pane's `<h2>` id.

Children of `<dialog>`, in order:

1. Live region — `<p class="sr" role="status" data-auth-live></p>`
2. The mark —
   ```html
   <span class="mark auth-mark" aria-hidden="true">
     <svg class="mark-u"   viewBox="10 4 28 42"><path d="M15 24v8a9 9 0 0 0 18 0v-8"/></svg>
     <svg class="mark-hat" viewBox="10 4 28 42"><path d="M17 14.5 24 8.5l7 6"/></svg>
   </span>
   ```
3. `form[data-view="login"]`
4. `form[data-view="signup"]` (`hidden`)
5. `form[data-view="forgot"]` (`hidden`)
6. `form[data-view="code"]` (`hidden`)
7. `form[data-view="reset"]` (`hidden`)
8. `div[data-view="done"]` (`hidden`) — **a `div`, not a form**
9. `<p class="auth-demo" data-auth-demo hidden></p>`
10. `<button class="auth-x" type="button" data-auth-close aria-label="Close">` with
    `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>`

Every form carries `class="auth-v" novalidate`. All but `login` start `hidden`.

### Shared eye-button markup (identical in login, signup, reset)

```html
<button class="auth-eye" type="button" aria-pressed="false" aria-label="Show password">
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/>
    <circle cx="12" cy="12" r="2.8"/>
    <path class="auth-slash" d="M4.5 4.5l15 15"/>
  </svg>
</button>
```

### Shared Google block (login and signup only)

```html
<button class="auth-g" type="button" data-auth-google><span class="auth-g-i" aria-hidden="true"></span>Continue with Google</button>
<div class="auth-gsi" data-auth-gsi hidden></div>
<p class="auth-or">or</p>
```

Copy: button label **"Continue with Google"**, divider text **"or"**.

---

### 3.1 Pane `login`

| item | value |
|---|---|
| Container | `<form class="auth-v" data-view="login" novalidate>` (visible on load) |
| Heading | `<h2 id="auth-h-login">` — **"Log in to Upcause"** |
| Sub-copy | none |
| Google block | yes (see above) |

Fields:

- **Email** — `<label for="auth-login-email">` **"Email"**
  `<input id="auth-login-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you@company.com" required aria-describedby="auth-login-msg">`
- **Password** — `<label for="auth-login-pw">` **"Password"**, wrapped in `.auth-in`
  `<input id="auth-login-pw" name="password" type="password" autocomplete="current-password" required aria-describedby="auth-login-msg">` + eye button.
  Inline link in the same `.auth-f` grid, **after** the `.auth-in` in DOM but placed at `grid-column:2;grid-row:1`:
  `<button class="auth-link" type="button" data-auth-to="forgot">` — **"Forgot password?"**
- No hint paragraph.

Message: `<p class="auth-msg" id="auth-login-msg" role="alert"></p>`
Submit: `<button class="btn btn-f auth-go" type="submit">` — **"Log in"**
Foot: `<p class="auth-alt">` → text node **`New to Upcause? `** then
`<button class="auth-link" type="button" data-auth-to="signup">` — **"Create an account"**

### 3.2 Pane `signup`

| item | value |
|---|---|
| Container | `<form class="auth-v" data-view="signup" novalidate hidden>` |
| Heading | `<h2 id="auth-h-signup">` — **"Create your account"** |
| Sub-copy | `<p class="auth-sub" data-auth-sub>` — initial text **"Alerts start with this email. You can add more channels later."** (rewritten by the script — see §4.6) |
| Google block | yes |

Fields:

- **Email** — `<label for="auth-signup-email">` **"Email"**
  `<input id="auth-signup-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you@company.com" required aria-describedby="auth-signup-msg">`
- **Password** — `<label for="auth-signup-pw">` **"Password"**, in `.auth-in`
  `<input id="auth-signup-pw" name="password" type="password" autocomplete="new-password" required aria-describedby="auth-signup-hint auth-signup-msg">` + eye button.
  Hint: `<p class="auth-hint" id="auth-signup-hint">` — **"At least 8 characters."**

Message: `<p class="auth-msg" id="auth-signup-msg" role="alert"></p>`
Submit: **"Create account"**
Foot: `<p class="auth-alt">` → **`Already have an account? `** then
`<button class="auth-link" type="button" data-auth-to="login">` — **"Log in"**

### 3.3 Pane `forgot`

| item | value |
|---|---|
| Container | `<form class="auth-v" data-view="forgot" novalidate hidden>` |
| Heading | `<h2 id="auth-h-forgot">` — **"Reset your password"** |
| Sub-copy | `<p class="auth-sub">` — **"Enter your email and we will send you a 6-digit code."** (static, no data attribute) |
| Google block | **no** |

Field:

- **Email** — `<label for="auth-forgot-email">` **"Email"**
  `<input id="auth-forgot-email" name="email" type="email" inputmode="email" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="you@company.com" required aria-describedby="auth-forgot-msg">`

Message: `<p class="auth-msg" id="auth-forgot-msg" role="alert"></p>`
Submit: **"Send code"**
Foot: `<p class="auth-alt">` containing only
`<button class="auth-link" type="button" data-auth-to="login">` — **"Back to log in"**

### 3.4 Pane `code`

| item | value |
|---|---|
| Container | `<form class="auth-v" data-view="code" novalidate hidden>` |
| Heading | `<h2 id="auth-h-code">` — initial **"Confirm your email"** (rewritten to **"Enter your reset code"** in the reset flow) |
| Sub-copy | `<p class="auth-sub" data-auth-code-sub></p>` — **empty in markup**, filled by the script |
| Google block | **no** |

The code field:

```html
<div class="auth-code">
  <label class="sr" for="auth-code">6-digit code</label>
  <input id="auth-code" name="code" type="text" inputmode="numeric" pattern="[0-9]*"
         autocomplete="one-time-code" autocapitalize="none" spellcheck="false"
         required aria-describedby="auth-code-msg">
  <span class="auth-cells" aria-hidden="true"><span><i></i><i></i><i></i></span><b></b><span><i></i><i></i><i></i></span></span>
</div>
```

Visually-hidden label text: **"6-digit code"**. Six `<i>` cells in two `<span>` groups of three,
separated by one `<b>` dash. The real `<input>` sits on top (`position:absolute;inset:0;z-index:2`)
with transparent text and caret.

Message: `<p class="auth-msg" id="auth-code-msg" role="alert"></p>`
Submit: **"Confirm"**
Foot: `<p class="auth-alt two">` with two buttons, no separator text:
- `<button class="auth-link" type="button" data-auth-resend>` — **"Send a new code"**
- `<button class="auth-link" type="button" data-auth-back>` — **"Use a different email"**

### 3.5 Pane `reset`

| item | value |
|---|---|
| Container | `<form class="auth-v" data-view="reset" novalidate hidden>` |
| Heading | `<h2 id="auth-h-reset">` — **"Choose a new password"** |
| Sub-copy | none |
| Google block | **no** |

Hidden username field for password managers, a direct child of the form between `.auth-hd` and the
first `.auth-f`:

```html
<input class="sr" name="email" type="email" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
```

It is `readonly`, which is exactly how `focusIn()` and `show()` tell it apart from real email
fields (`input:not([readonly])`). It still occupies a 1px grid row plus a 14px gap in `.auth-v`.

Field:

- **New password** — `<label for="auth-reset-pw">` **"New password"**, in `.auth-in`
  `<input id="auth-reset-pw" name="password" type="password" autocomplete="new-password" required aria-describedby="auth-reset-hint auth-reset-msg">` + eye button.
  Hint: `<p class="auth-hint" id="auth-reset-hint">` — **"At least 8 characters."**

Message: `<p class="auth-msg" id="auth-reset-msg" role="alert"></p>`
Submit: **"Save password"**
Foot: **none** (no `.auth-alt`).

### 3.6 Pane `done`

```html
<div class="auth-v" data-view="done" hidden>
  <div class="auth-hd">
    <h2 id="auth-h-done">You are in.</h2>
    <p class="auth-sub" data-auth-done></p>
  </div>
  <button class="btn btn-f auth-go" type="button" data-auth-close>Done</button>
</div>
```

Heading **"You are in."** (rewritten by the script to **"You are logged in."** after a successful
`/login`). Sub-copy empty in markup, filled by the script. Button **"Done"**, `type="button"`,
closes the dialog. No form, no message paragraph (`tell()` is a no-op here because `one(".auth-msg", v)`
finds nothing).

### 3.7 Demo note and close button

```html
<p class="auth-demo" data-auth-demo hidden></p>
<button class="auth-x" type="button" data-auth-close aria-label="Close">
  <svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>
</button>
```

The demo note sits **outside** every pane, after them, so it is shared. It is `hidden` in markup and
un-hidden by `show()` whenever `AUTH_API` is empty.

---

## 4. The script (lines 3435–3754) — `<script id="upcause-auth-js">`

An IIFE with `"use strict"`. Entirely browser-only; everything below must live in a client component.

### 4.1 Documentation comment (verbatim, lines 3436–3455)

```
/* The account dialog (styles and markup just above).
   AUTH_API          Where your auth endpoints live, for example "/api/auth". The dialog POSTs JSON to
                     AUTH_API + "/login", "/signup", "/verify", "/resend", "/forgot", "/reset" and
                     "/google", and expects { "ok": true } back, or
                     { "ok": false, "error": "a sentence to show" }.
                     Left empty, every step can be clicked through as a demo: nothing is sent or
                     saved, and the dialog says so.
   GOOGLE_CLIENT_ID  Your OAuth client ID for the web, from the Google Cloud console. With it set,
                     Google's own button replaces the stand-in, and the token Google returns is
                     POSTed to AUTH_API + "/google" as { credential }. Your server must verify that
                     token before it trusts it.
   AFTER_AUTH        Where to send people once they are in, for example "/app". Empty: the dialog
                     says they are in and closes.
   SIGNUP_ON_START   "Start monitoring" with a real address opens Create your account. Set it to
                     false to keep the page's own SIGNUP_URL behaviour.
   GOOGLE_LOGO       The "G" on the stand-in button, from the same public icon service as the page's
                     other logos. For launch, use Google's own file and read its sign-in branding rules.
   What each request carries: /login { email, password } · /signup { email, password, url } ·
   /verify { email, code, reason } · /resend { email, reason } · /forgot { email } ·
   /reset { email, code, password } · /google { credential, url }. reason is "signup" or "reset". */
```

### 4.2 Settings (exact shipped values)

```js
const AUTH_API        = "";
const GOOGLE_CLIENT_ID = "";
const AFTER_AUTH      = "index-3.html";
const SIGNUP_ON_START = true;
const GOOGLE_LOGO     = "https://api.iconify.design/logos/google-icon.svg";
```

Consequences of the shipped values, which the implementer must preserve as *behaviour* even though
the values will change:

- `AUTH_API === ""` → **demo mode**: every "request" is a 600 ms `setTimeout` that resolves
  `{ ok: true }`. The `.auth-demo` note is visible.
- `GOOGLE_CLIENT_ID === ""` → the GSI script is never loaded; the stand-in `.auth-g` button stays
  visible and clicking it shows the "not connected" message.
- `AFTER_AUTH === "index-3.html"` → **`enter()` always does `window.location.href = AFTER_AUTH`**, so
  the `done` pane is **unreachable in the shipped configuration**. Still build it; it is reached when
  `AFTER_AUTH` is empty.
- The comment mentions a page-level `SIGNUP_URL`, which is **not** defined in this script —
  it belongs to the hero/CTA form elsewhere on the page. `SIGNUP_ON_START = true` means this dialog
  intercepts `form[data-start]` submits before that behaviour can run.

### 4.3 Bail-out guard

```js
const root = document.documentElement, dlg = document.getElementById("auth");
if (!dlg || typeof dlg.showModal !== "function") return;   /* older browsers keep the plain /login link */
```

If `<dialog>.showModal` is unsupported, the whole feature no-ops and `a[href="/login"]` navigates
normally. Preserve this progressive-enhancement escape hatch.

### 4.4 Module state

```js
const views = {};                       // { login, signup, forgot, code, reset, done } -> element, keyed by data-view
const state = { view: "login", email: "", url: "", host: "", reason: "signup", code: "" };
const EMAIL  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAILED = "That did not go through. Check your connection and try again.";
let working = false, coolTimer = 0, coolLeft = 0, pressedOutside = false, gsi = 0, logoAsked = false;
```

- `state.email` — carries from pane to pane, and **survives close** (never cleared on `close`).
- `state.url` / `state.host` — set only by `open(name, ctx)` from the "Start monitoring" form.
- `state.reason` — `"signup"` or `"reset"`; decides the code pane's copy and what success does.
- `state.code` — the verified 6-digit code, held only between `code` → `reset`; cleared on close.
- `working` — one in-flight job at a time, dialog-wide.
- `gsi` — 0 = not loaded, 1 = loading, 2 = ready.

### 4.5 The request helper

```js
const call = async (path, data) => {
  if (!AUTH_API) { await new Promise((done) => setTimeout(done, 600)); return { ok: true }; }
  try {
    const res = await fetch(AUTH_API + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    let out = null;
    try { out = await res.json(); } catch (err) { out = null; }
    if (res.ok && !(out && out.ok === false)) return { ok: true };
    return { ok: false, status: res.status, error: out && typeof out.error === "string" ? out.error : "" };
  } catch (err) { return { ok: false, status: 0, error: "" }; }
};
```

**Fake request timing: exactly one, 600 ms**, used for every endpoint in demo mode. There is no
jitter and no simulated failure.

Success rule: HTTP ok **and** not `{ ok: false }` in the body. A non-JSON 2xx counts as success.
Failure shape: `{ ok: false, status, error }` where `status: 0` means the network itself failed —
that distinction drives which fallback message is shown (see §4.9).

### 4.6 Helpers

```js
const tell = (v, text, good) => { const m = one(".auth-msg", v); if (!m) return; m.textContent = text || ""; m.classList.toggle("ok", !!good); };
```
Writes the pane's `role="alert"` paragraph; `good === true` adds `.ok` (green/`--up`), otherwise red
(`--down`).

```js
const fill = (el, before, strong, after) => { el.textContent = before; const b = document.createElement("b"); b.textContent = strong; el.append(b, after); };
```
Builds "text `<b>`user value`</b>` text". Comment: *"Text with one strong part in it. The strong part
is something a person typed, so it goes in as text, never as HTML."* In React this is just
`{before}<b>{strong}</b>{after}` — **never** `dangerouslySetInnerHTML`.

```js
const focusIn = () => {
  const v = views[state.view], fields = all("input:not([readonly])", v);
  const target = fields.filter((f) => !f.value)[0] || fields[0] || one(".auth-go", v);
  if (target) target.focus();
};
```
**Focus rule:** first non-readonly input with an empty value → else the first non-readonly input →
else the pane's `.auth-go` button. Called from `show()` (only when the dialog is already open) and
twice from `open()`.

```js
const enter = (title, text) => {
  if (AFTER_AUTH) { window.location.href = AFTER_AUTH; return; }
  one("h2", views.done).textContent = title;
  doneSub.textContent = text;
  show("done");
};
```

### 4.7 `show(name, note)` — the pane switcher

```js
const show = (name, note) => {
  const from = views[state.view], typed = from && one('input[name="email"]:not([readonly])', from);
  if (typed && typed.value.trim()) state.email = typed.value.trim();   /* the email follows you from view to view */
  state.view = name;
  Object.keys(views).forEach((k) => { views[k].hidden = k !== name; });
  const v = views[name], h = one("h2", v), mail = one('input[name="email"]', v);
  dlg.setAttribute("aria-labelledby", h.id);
  all(".auth-msg").forEach((m) => { m.textContent = ""; m.classList.remove("ok"); });
  all("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  if (mail && (mail.readOnly || !mail.value)) mail.value = state.email;
  if (note) tell(v, note, true);
  demo.hidden = !!AUTH_API;
  demo.textContent = "Demo. No account is created and no email is sent." + (name === "code" ? " Any 6 digits work." : "");
  live.textContent = h.textContent;
  if (dlg.open) { paintGoogle(); focusIn(); }
};
```

Step by step, in order — all of this must be reproduced:

1. **Harvest the email** from the pane being left (non-readonly `input[name="email"]`, trimmed,
   only if non-empty).
2. Set `state.view`; set `hidden` on every other pane.
3. Rewrite the dialog's `aria-labelledby` to the new pane's `<h2>` id.
4. Clear **every** `.auth-msg` in the whole dialog and strip `.ok`.
5. Remove `aria-invalid` from **every** element in the dialog.
6. Seed the new pane's email input — but only if it is `readonly` (the reset pane's hidden one,
   always overwritten) or currently empty.
7. If a `note` was passed, show it as a **success** message on the new pane (this is how
   "Password changed. Log in with the new one." lands on the login pane).
8. Demo note visibility and text.
9. Announce the new heading through the `role="status"` live region.
10. Only when the dialog is already open: repaint the Google button and move focus.

Demo strings, verbatim:
- all panes: **"Demo. No account is created and no email is sent."**
- `code` pane: **"Demo. No account is created and no email is sent. Any 6 digits work."**

### 4.8 `open(name, ctx)`

```js
const open = (name, ctx) => {
  state.url  = (ctx && ctx.url)  || "";
  state.host = (ctx && ctx.host) || "";
  if (state.host) fill(signSub, "Your first monitor: ", state.host, ". Alerts start with this email.");
  else signSub.textContent = "Alerts start with this email. You can add more channels later.";
  loadGoogle();
  show(name);
  if (!dlg.open) dlg.showModal();
  paintGoogle();
  focusIn();
};
```

Signup sub-copy, verbatim, two variants:
- with a host: **"Your first monitor: "** + `<b>`host`</b>` + **". Alerts start with this email."**
- without: **"Alerts start with this email. You can add more channels later."**

Note `focusIn()` runs twice on a cold open (once inside `show()` — skipped because `dlg.open` is
still false — then once after `showModal()`); on a warm re-open it genuinely runs twice.

### 4.9 Per-pane validation and submit handlers

```js
const emailOf = (v) => {
  const input = one('input[name="email"]', v), value = input.value.trim();
  if (EMAIL.test(value)) { input.removeAttribute("aria-invalid"); state.email = value; return value; }
  input.setAttribute("aria-invalid", "true");
  tell(v, value ? "That does not look like an email address. Try something like you@your-site.com." : "Enter your email.");
  input.focus();
  return "";
};
const passOf = (v, min) => {
  const input = one('input[name="password"]', v), value = input.value;
  if (value.length >= min) { input.removeAttribute("aria-invalid"); return value; }
  input.setAttribute("aria-invalid", "true");
  tell(v, min > 1 ? "Use at least " + min + " characters." : "Enter your password.");
  input.focus();
  return "";
};
const run = async (v, job) => {
  if (working) return;
  const btn = one(".auth-go", v);
  working = true;
  btn.setAttribute("aria-busy", "true");
  try { await job(); } finally { working = false; btn.removeAttribute("aria-busy"); }
};
```

Rules:
- **Email**: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` against the **trimmed** value. Valid → stored in
  `state.email`. Invalid and non-empty → "That does not look like an email address. Try something
  like you@your-site.com." Empty → "Enter your email." Either way: `aria-invalid="true"` + focus.
- **Password**: raw value (**not** trimmed), `value.length >= min`. `min = 1` on login (message
  "Enter your password."), `min = 8` on signup and reset (message "Use at least 8 characters." —
  built as `"Use at least " + min + " characters."`).
- Validation is **short-circuited**: `const email = emailOf(v), password = email && passOf(v, 8);`
  — the password is only checked when the email passed, so only one field is ever flagged per submit.
- `run()` guards with the dialog-wide `working` flag and toggles `aria-busy` on the pane's `.auth-go`.

**login submit**
```js
const out = await call("/login", { email, password });     // password min 1
if (out.ok) enter("You are logged in.", "");
else tell(v, out.error || (out.status ? "That email and password do not match. Check both, or reset your password." : FAILED));
```

**signup submit**
```js
const out = await call("/signup", { email, password, url: state.url });   // password min 8
if (out.ok) toCode("signup"); else tell(v, out.error || FAILED);
```

**forgot submit**
```js
const out = await call("/forgot", { email });
if (out.ok) toCode("reset"); else tell(v, out.error || FAILED);
```

**code submit** → `e.preventDefault(); checkCode();`

**reset submit**
```js
const out = await call("/reset", { email: state.email, code: state.code, password });   // password min 8
if (out.ok) show("login", "Password changed. Log in with the new one."); else tell(v, out.error || FAILED);
```

All five call `e.preventDefault()` first.

### 4.10 The 6-digit code flow

```js
const paintCode = () => {
  const digits = code.value.replace(/\D/g, "").slice(0, 6);
  if (digits !== code.value) code.value = digits;
  cells.forEach((c, i) => { c.textContent = digits.charAt(i); c.classList.toggle("at", i === Math.min(digits.length, 5)); });
  codeBox.classList.remove("bad");
};
```
Sanitises to digits only, max 6; mirrors each digit into its `<i>`; the "`at`" ring sits on
`Math.min(length, 5)` — i.e. the next empty cell, and the **last** cell once six digits are in; and
clears `.bad`.

```js
const cool = (seconds) => {
  clearInterval(coolTimer);
  coolLeft = seconds;
  const paint = () => {
    resend.disabled = coolLeft > 0;
    resend.textContent = coolLeft > 0 ? "Send a new code in 0:" + String(coolLeft).padStart(2, "0") : "Send a new code";
    if (coolLeft <= 0) clearInterval(coolTimer);
    coolLeft -= 1;
  };
  paint();
  coolTimer = setInterval(paint, 1000);
};
```
**Resend cooldown: 30 seconds.** Labels: `"Send a new code in 0:30"`, `"0:29"` … `"0:01"`, then
back to `"Send a new code"` and re-enabled at t = 30 s. `:disabled` styling comes from
`.auth-link:disabled` (tabular-nums so the countdown does not jitter).

```js
const toCode = (reason) => {
  state.reason = reason;
  one("h2", views.code).textContent = reason === "reset" ? "Enter your reset code" : "Confirm your email";
  if (reason === "reset") fill(codeSub, "If ", state.email, " has an account, a 6-digit code is on its way. Enter it to choose a new password.");
  else fill(codeSub, "Enter the 6-digit code we sent to ", state.email, ".");
  code.value = "";
  paintCode();
  cool(30);
  show("code");
};
```

Code-pane copy, verbatim:
- heading, signup: **"Confirm your email"**; heading, reset: **"Enter your reset code"**
- sub, signup: **"Enter the 6-digit code we sent to "** + `<b>`email`</b>` + **"."**
- sub, reset: **"If "** + `<b>`email`</b>` + **" has an account, a 6-digit code is on its way. Enter it to choose a new password."**

```js
const checkCode = () => {
  const v = views.code, digits = code.value;
  if (digits.length < 6) { codeBox.classList.add("bad"); tell(v, "Enter all 6 digits."); code.focus(); return; }
  run(v, async () => {
    const out = await call("/verify", { email: state.email, code: digits, reason: state.reason });
    if (!out.ok) {
      codeBox.classList.add("bad");
      tell(v, out.error || (out.status ? "That code did not match. Check the email, or send a new one." : FAILED));
      code.focus();
      code.select();
      return;
    }
    if (state.reason === "reset") { state.code = digits; show("reset"); return; }
    enter("You are in.", "Your email is confirmed. Alerts will go to " + state.email + "." + (state.host ? " Your first monitor is " + state.host + "." : ""));
  });
};
```

Code listeners:

```js
code.addEventListener("input", () => { paintCode(); tell(views.code, ""); if (code.value.length === 6) checkCode(); });
code.addEventListener("focus", () => { codeBox.classList.add("on"); const n = code.value.length; try { code.setSelectionRange(n, n); } catch (err) {} });
code.addEventListener("blur",  () => codeBox.classList.remove("on"));
```

- Typing the 6th digit **auto-submits** — no button press needed.
- Focus collapses the selection to the end so the caret ring lands on the right cell.
- `setSelectionRange` is wrapped in try/catch.

Resend:

```js
resend.addEventListener("click", async () => {
  if (working || resend.disabled) return;
  cool(30);
  code.value = "";
  paintCode();
  code.focus();
  const out = await call("/resend", { email: state.email, reason: state.reason });
  tell(views.code, out.ok ? "A new code is on its way." : out.error || FAILED, out.ok);
});
```

Note: resend restarts the cooldown and clears the field **before** awaiting, and it does **not**
go through `run()` — no `aria-busy` on the main button. Success message
**"A new code is on its way."** is shown with `.ok`.

### 4.11 Delegated clicks inside the dialog

```js
dlg.addEventListener("pointerdown", (e) => {
  const r = dlg.getBoundingClientRect();
  pressedOutside = e.target === dlg && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
});
dlg.addEventListener("click", (e) => {
  const t = e.target;
  if (t === dlg ? pressedOutside : t.closest("[data-auth-close]")) { dlg.close(); return; }
  if (t.closest("[data-auth-google]")) {
    tell(views[state.view], GOOGLE_CLIENT_ID ? "Google sign-in could not load. Check your connection, or use your email." : "Google sign-in is not connected yet. Set GOOGLE_CLIENT_ID in the page script.");
    return;
  }
  const to = t.closest("[data-auth-to]");
  if (to) { show(to.getAttribute("data-auth-to")); return; }
  if (t.closest("[data-auth-back]")) { show(state.reason === "reset" ? "forgot" : "signup"); return; }
  const eye = t.closest(".auth-eye");
  if (!eye) return;
  const input = one("input", eye.parentNode), hide = input.type === "text";
  input.type = hide ? "password" : "text";
  eye.setAttribute("aria-pressed", String(!hide));
  eye.setAttribute("aria-label", hide ? "Show password" : "Hide password");
});
```

- **Backdrop click to close**: only when the pointer went **down** on the backdrop *and* outside the
  dialog's box (`getBoundingClientRect`), and the click target is the `<dialog>` itself. This
  deliberately prevents a drag that starts inside the dialog from closing it.
- `[data-auth-close]` → close (the `.auth-x` button and the done pane's "Done" button).
- `[data-auth-google]` stand-in → message only (two variants, quoted below).
- `[data-auth-to="…"]` → `show(target)`.
- `[data-auth-back]` ("Use a different email") → `show("forgot")` if `state.reason === "reset"`,
  otherwise `show("signup")`.
- `.auth-eye` → toggles the sibling input between `password` and `text`, flips `aria-pressed`
  (which reveals the `.auth-slash`), and swaps `aria-label` between **"Show password"** and
  **"Hide password"**.

### 4.12 Close handler — what gets forgotten

```js
dlg.addEventListener("close", () => {
  clearInterval(coolTimer);
  all('input[name="password"]').forEach((input) => { input.value = ""; input.type = "password"; });
  all(".auth-eye").forEach((eye) => { eye.setAttribute("aria-pressed", "false"); eye.setAttribute("aria-label", "Show password"); });
  code.value = "";
  state.code = "";
  paintCode();
});
```

Cleared on close: the resend timer, every password value, every reveal toggle, the code field,
`state.code`. **Not** cleared: `state.email`, `state.view`, `state.url`, `state.host`,
`state.reason`, and the email inputs' values. Reopening lands on whichever pane was last shown,
with the email still filled in.

Esc closes via the native `<dialog>` behaviour and therefore runs this same handler.

### 4.13 What opens it — two document-level listeners

```js
document.addEventListener("click", (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target.closest ? e.target.closest('a[href="/login"]') : null;
  if (!link) return;
  e.preventDefault();
  open("login");
});
```
Any `a[href="/login"]` anywhere on the page opens the login pane — unless the event was already
handled, or it was a non-primary/modified click (so cmd/ctrl-click still opens a real tab).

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

- Registered in the **capture** phase (`true`) so it runs before the page's own `form[data-start]`
  handler, and `stopPropagation()` prevents that handler from also firing.
- Prepends `https://` when no scheme is typed.
- Hostname must match `/^[^\s.]+(\.[^\s.]+)+$/` (at least one dot, no spaces). If it does not, this
  listener **returns without preventing default** and the page's own validation message takes over.
- On success it clears the form's `.join-msg` (text and `.err`), then opens signup carrying
  `url = target.href` (the full normalised URL) and `host = target.hostname`.

### 4.14 Google (stand-in, GSI, logo)

```js
const onGoogle = async (res) => {
  const v = views[state.view];
  if (!res || !res.credential) { tell(v, FAILED); return; }
  const out = await call("/google", { credential: res.credential, url: state.url });
  if (out.ok) enter("You are in.", ""); else tell(v, out.error || FAILED);
};
const paintGoogle = () => {
  if (gsi !== 2 || !dlg.open) return;
  const dark = root.getAttribute("data-theme") !== "light";
  gHosts.forEach((host) => {
    if (host.closest(".auth-v").hidden) return;
    host.textContent = "";
    window.google.accounts.id.renderButton(host, {
      type: "standard",
      theme: dark ? "filled_black" : "outline",
      size: "large",
      shape: "rectangular",
      text: "continue_with",
      logo_alignment: "center",
      width: Math.max(200, Math.min(400, Math.round(host.clientWidth)))
    });
  });
};
const loadGoogle = () => {
  if (!logoAsked) {
    logoAsked = true;
    all(".auth-g-i").forEach((slot) => { const img = new Image(); img.alt = ""; img.onload = () => slot.appendChild(img); img.src = GOOGLE_LOGO; });
  }
  if (!GOOGLE_CLIENT_ID || gsi) return;
  gsi = 1;
  const s = document.createElement("script");
  s.src = "https://accounts.google.com/gsi/client";
  s.async = true;
  s.onload = () => {
    const id = window.google && window.google.accounts && window.google.accounts.id;
    if (!id) { gsi = 0; return; }
    id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: onGoogle });
    gsi = 2;
    gFakes.forEach((b) => { b.hidden = true; });
    gHosts.forEach((h) => { h.hidden = false; });
    paintGoogle();
  };
  s.onerror = () => { gsi = 0; };
  document.head.appendChild(s);
};
```

- The logo `<img>` (alt `""`) is fetched lazily on the **first** `open()` and appended only on load,
  so `.auth-g-i:empty{display:none}` keeps the gap closed until it arrives.
- The GSI script is only injected when `GOOGLE_CLIENT_ID` is set, and only once; on any failure
  `gsi` falls back to 0 and the stand-in button remains.
- The real button is **re-rendered on every pane change and every open** (`paintGoogle` is called
  from `show()` and twice from `open()`), only into hosts whose `.auth-v` is not hidden.
- Theme is read live from `html[data-theme]`: anything other than `"light"` is treated as dark.
  UNCLEAR: the button is not re-rendered when the theme is toggled while the dialog is open —
  the existing code only repaints on pane change/open. Match that unless told otherwise.

### 4.15 localStorage, and other browser-only APIs

**Nothing is written to or read from `localStorage` or `sessionStorage` by this feature.** No
cookies, no `Date.now`, no `matchMedia`, no `IntersectionObserver`, no canvas. State lives only in
the closure and dies on navigation. If the implementer wants "remember the last email", that is new
behaviour and must be asked for.

Browser-only APIs used, all of which force a client component:
`document.getElementById` / `querySelectorAll`, `HTMLDialogElement.showModal()` / `.close()` /
`.open`, the `close` event, `::backdrop`, `getBoundingClientRect()`, `pointerdown`,
`input.setSelectionRange()` / `.select()` / `.focus()`, `fetch`, `setTimeout` / `setInterval` /
`clearInterval`, `window.location.href`, `new Image()`, `document.head.appendChild` (script
injection), `new URL()`, `document.documentElement.getAttribute("data-theme")`, `window.google`.
CSS-side: `html:has()` and `dvh` units.

---

## 5. Complete string table (every user-visible string in this block)

| Where | String |
|---|---|
| login h2 | `Log in to Upcause` |
| signup h2 | `Create your account` |
| forgot h2 | `Reset your password` |
| code h2 (signup) | `Confirm your email` |
| code h2 (reset) | `Enter your reset code` |
| reset h2 | `Choose a new password` |
| done h2 (default / after verify) | `You are in.` |
| done h2 (after login) | `You are logged in.` |
| signup sub (default) | `Alerts start with this email. You can add more channels later.` |
| signup sub (with host) | `Your first monitor: ` + **host** + `. Alerts start with this email.` |
| forgot sub | `Enter your email and we will send you a 6-digit code.` |
| code sub (signup) | `Enter the 6-digit code we sent to ` + **email** + `.` |
| code sub (reset) | `If ` + **email** + ` has an account, a 6-digit code is on its way. Enter it to choose a new password.` |
| done sub (after verify) | `Your email is confirmed. Alerts will go to ` + email + `.` [+ ` Your first monitor is ` + host + `.`] |
| done sub (after login / google) | `` (empty) |
| Google button | `Continue with Google` |
| divider | `or` |
| labels | `Email`, `Password`, `New password`, `6-digit code` |
| placeholder (all email fields) | `you@company.com` |
| hints | `At least 8 characters.` (signup and reset) |
| submit buttons | `Log in`, `Create account`, `Send code`, `Confirm`, `Save password`, `Done` |
| pane links | `Forgot password?`, `Create an account`, `Log in`, `Back to log in`, `Send a new code`, `Use a different email` |
| foot prefixes | `New to Upcause? `, `Already have an account? ` |
| resend countdown | `Send a new code in 0:NN` (NN zero-padded, 30→01) |
| aria-labels | `Show password`, `Hide password`, `Close` |
| error: generic | `That did not go through. Check your connection and try again.` |
| error: empty email | `Enter your email.` |
| error: bad email | `That does not look like an email address. Try something like you@your-site.com.` |
| error: empty password | `Enter your password.` |
| error: short password | `Use at least 8 characters.` |
| error: short code | `Enter all 6 digits.` |
| error: login rejected | `That email and password do not match. Check both, or reset your password.` |
| error: code rejected | `That code did not match. Check the email, or send a new one.` |
| error: google, no client id | `Google sign-in is not connected yet. Set GOOGLE_CLIENT_ID in the page script.` |
| error: google, failed to load | `Google sign-in could not load. Check your connection, or use your email.` |
| success: resend | `A new code is on its way.` |
| success: password changed | `Password changed. Log in with the new one.` |
| demo note | `Demo. No account is created and no email is sent.` |
| demo note (code pane) | `Demo. No account is created and no email is sent. Any 6 digits work.` |

---

## 6. The state machine

```
                 a[href="/login"] click
                          │
                          ▼
   form[data-start] ──► LOGIN ◄──────────────────────────────┐
   (valid hostname)      │  │                                │
          │              │  └─ "Forgot password?" ──► FORGOT │
          │              │                              │    │
          │              └─ "Create an account" ─┐      │    │
          ▼                                      ▼      │    │
       SIGNUP ◄──── "Already have an account?" ──┘      │    │
          │                                             │    │
          │ POST /signup ok                 POST /forgot ok   │
          ▼                                             ▼    │
       CODE(reason="signup")                 CODE(reason="reset")
          │                                             │    │
          │ POST /verify ok                POST /verify ok    │
          ▼                                             ▼    │
       enter("You are in.", …)                       RESET    │
          │                                             │     │
          │                               POST /reset ok │     │
          ▼                                             └─────┘
   AFTER_AUTH set? → window.location = AFTER_AUTH        (show("login",
   else            → DONE                                 "Password changed. Log in with the new one."))
```

Extra edges:
- `CODE` → "Use a different email" (`[data-auth-back]`) → `FORGOT` when `reason === "reset"`,
  else `SIGNUP`.
- `FORGOT` → "Back to log in" → `LOGIN`.
- `LOGIN` POST `/login` ok → `enter("You are logged in.", "")`.
- Google success (any pane that has the button: login, signup) → `enter("You are in.", "")`.
- `DONE` → "Done" → close.
- Close is reachable from every pane (Esc, `.auth-x`, backdrop click-through).

---

## 7. React / Next.js 16 porting plan

### 7.1 Keep the native `<dialog>`

Yes — keep `<dialog>`. It gives top-layer stacking, `::backdrop`, Esc-to-close, inert background and
focus trapping for free, and the CSS here depends on `.auth[open]`, `.auth::backdrop` and
`html:has(.auth[open])`. Do **not** reimplement with a portal + overlay div; the styling would have
to be rewritten and the a11y re-earned.

Implementation:

```tsx
"use client";
const ref = useRef<HTMLDialogElement>(null);
// open:  if (!ref.current.open) ref.current.showModal();
// close: ref.current.close();
```

- Never pass `open` as a JSX prop on `<dialog>` — that produces a non-modal dialog with no backdrop.
  Always go through `showModal()`.
- Listen for the native `close` event (fires for Esc too) and run the §4.12 cleanup there, not in
  your own close handler.
- Keep the `typeof dialog.showModal !== "function"` guard: when unsupported, let the
  `a[href="/login"]` link navigate.
- `html:has(.auth[open])` must stay global. With CSS Modules write
  `:global(html):has(.auth[open]) { overflow: hidden; scrollbar-gutter: stable; }` where `.auth` is
  the hashed local class, and double-check the emitted selector. Likewise
  `:global(html[data-theme="light"]) .auth::backdrop`.

### 7.2 Pane state

Use a discriminated union plus `useReducer`, not six booleans:

```ts
type Pane = "login" | "signup" | "forgot" | "code" | "reset" | "done";
type AuthState = {
  pane: Pane;
  email: string;          // carried across panes, survives close
  url: string;            // from form[data-start]
  host: string;
  reason: "signup" | "reset";
  code: string;           // verified code, cleared on close
  message: { text: string; ok: boolean } | null;   // one message, re-keyed per pane
  invalidField: "email" | "password" | "code" | null;
  busy: boolean;          // the `working` flag; dialog-wide
  doneTitle: string;
  doneText: string;
};
```

Mirror `show()` as a single `GOTO_PANE` action that does all ten steps of §4.7 atomically —
especially: harvest the email from the pane being left, clear the message and `invalidField`, and
set the announcement text. Since React owns the inputs, "harvest the email" becomes "the email is
already in state", and the seeding rule (`if (mail && (mail.readOnly || !mail.value))`) collapses
to: every pane's email input is a controlled field bound to `state.email`.

Render all six panes and drive them with the `hidden` attribute, exactly as the HTML does
(`<form className={s.authV} data-view="login" hidden={pane !== "login"}>`). This keeps
`.auth-v[hidden]{display:none}` meaningful and keeps the DOM ids stable for `aria-describedby`.
Do **not** conditionally unmount panes — the `aria-describedby` targets and the shared Google hosts
must exist.

`aria-labelledby` on the `<dialog>` is a derived value: `` `auth-h-${pane}` ``.

The `role="status"` live region (`.sr[data-auth-live]`) holds the current pane heading. Render it as
`<p className="sr" role="status">{headingFor(pane)}</p>` — React's text swap triggers the same
announcement the imperative `live.textContent = …` did.

### 7.3 Components

```
components/auth/
  AuthDialog.tsx        "use client" — the <dialog>, the reducer, the close handler
  AuthProvider.tsx      "use client" — context: openLogin(), openSignup({url, host})
  panes/LoginPane.tsx   SignupPane  ForgotPane  CodePane  ResetPane  DonePane
  PasswordField.tsx     label + .auth-in + input + eye button (used 3×)
  GoogleButton.tsx      stand-in + GSI host
  CodeInput.tsx         the overlay input + six cells
  auth.module.css       section 21, verbatim
  authClient.ts         the call() layer
  authCopy.ts           every string from §5, in one place
```

`PasswordField` owns its own `revealed` boolean, `aria-pressed`, and the `aria-label` swap; the
parent resets it via a `key` change or an imperative `reset()` exposed through context on dialog
close.

`CodeInput` is a controlled component: `value`, `onChange` (sanitise with
`v.replace(/\D/g, "").slice(0, 6)`), `focused` state for `.on`, a `bad` prop for `.bad`, and the
`at` index computed as `Math.min(value.length, 5)`. Auto-submit when the sanitised value reaches
length 6 — do it in the change handler, not in an effect, to avoid a double fire in StrictMode.

### 7.4 Replacing the document-level listeners

Prefer context over `document.addEventListener`:

- Turn every "Log in" link into a `<button>`/`<Link>` that calls `openLogin()` from `AuthProvider`.
  If some links are rendered by other components you do not control yet, keep a single
  `useEffect`-installed delegated click listener in `AuthProvider` as a bridge, with the exact
  modifier/`defaultPrevented`/`e.button` guards from §4.13.
- The "Start monitoring" form should call `openSignup({ url, host })` directly from its own submit
  handler after it has normalised and validated the hostname. The capture-phase
  `stopPropagation()` hack exists only because two independent scripts shared one form; in React
  that coupling disappears. **Keep the normalisation rules exactly**: trim, prepend `https://` when
  there is no scheme, `new URL()` in try/catch, hostname must match `/^[^\s.]+(\.[^\s.]+)+$/`, and
  on failure fall through to the form's own `.join-msg` error rather than opening the dialog.

### 7.5 Dropping in real API calls later

Put `call()` behind one module so the swap is a one-file change:

```ts
// authClient.ts
export type AuthResult = { ok: true } | { ok: false; status: number; error: string };

const AUTH_API = process.env.NEXT_PUBLIC_AUTH_API ?? "";
export const isDemo = () => !AUTH_API;

export async function call(path: string, data: unknown): Promise<AuthResult> {
  if (!AUTH_API) { await new Promise(r => setTimeout(r, 600)); return { ok: true }; }
  // ...exact logic from §4.5, including the "2xx with unparseable body counts as ok" rule
}
export const login  = (email: string, password: string) => call("/login",  { email, password });
export const signup = (email: string, password: string, url: string) => call("/signup", { email, password, url });
export const verify = (email: string, code: string, reason: string) => call("/verify", { email, code, reason });
export const resend = (email: string, reason: string) => call("/resend", { email, reason });
export const forgot = (email: string) => call("/forgot", { email });
export const reset  = (email: string, code: string, password: string) => call("/reset", { email, code, password });
export const google = (credential: string, url: string) => call("/google", { credential, url });
```

The panes only ever see `AuthResult`, so switching from demo to a real backend (or to a Next.js
Route Handler / Server Action) touches nothing in the UI. Keep the three-way message fallback
intact at every call site: `out.error` → the endpoint-specific message when `out.status` is
truthy → `FAILED` when `status === 0`.

`isDemo()` drives the `.auth-demo` note's visibility and text.

### 7.6 Focus, timers, redirect

- Run `focusIn()` in a `useEffect` keyed on `[pane, isOpen]`, after the `hidden` attributes have
  committed. Implement the same three-step rule: first empty non-readonly input → first
  non-readonly input → the pane's `.auth-go`. Easiest reliable version: give each pane a
  `focusTarget` ref list, or query `input:not([readonly])` inside the pane's ref.
- The 30-second resend cooldown: `useRef` for the interval id, clear it in the effect cleanup
  **and** in the close handler. Keep the exact label format
  `` `Send a new code in 0:${String(n).padStart(2, "0")}` ``.
- `AFTER_AUTH`: the original does a full `window.location.href = "index-3.html"`. In Next.js use
  `router.push(AFTER_AUTH)` for an in-app route, or keep `window.location.assign` if the target is
  outside the app. Put the value in `process.env.NEXT_PUBLIC_AFTER_AUTH` so the empty-string case
  (which routes to the `done` pane) stays reachable.
- Google: load the GSI script with `next/script` (`strategy="lazyOnload"`) gated on the client id,
  or keep the manual injection inside the existing `loadGoogle()` guard. `renderButton` writes into
  a DOM node React does not own — give the `.auth-gsi` host `suppressHydrationWarning` and never
  render children into it from React.

### 7.7 Hydration and SSR notes

- The whole feature is client-only in behaviour but its **markup is static** — render the dialog
  and all six panes on the server so there is no pop-in, then attach behaviour in the client
  component. The only server-unsafe reads are `data-theme` (Google button theme) and
  `dialog.open`; neither affects first paint.
- `demo.textContent` and `demo.hidden` depend on `AUTH_API`, which is build-time — safe to render
  server-side from the same env var.
- The `data-view`, `data-auth-*` attributes are only hooks for the vanilla delegation. In React they
  can be dropped, **except** keep `data-view` if any other spec or test selects on it.
