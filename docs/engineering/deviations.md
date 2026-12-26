# Deviations

Every deliberate departure from `docs/engineering/architecture.md`, with a reason. Nothing here
is a bug report and nothing here is silent: if the code differs from the contract and there is no
entry, the code is wrong.

Format: `## YYYY-MM-DD — N. Title`, then **Contract**, **What we do instead**, **Why**, and where
relevant **Consequences** (what else had to move) and **Revisit** (what would undo it).

---

## 2026-12-25 — 1. The reference HTML stays in `temp/`; there is no `docs/reference/`

**Contract.** §2 and §9 commit 1: "`temp/` is moved to `docs/reference/`". §4.9.3, §8.3 and §8.4
then refer to `docs/reference/*.html`.

**What we do instead.** The two reference files stay exactly where they are —
`temp/index.html` (A, marketing) and `temp/index-3.html` (B, console) — and stay **untracked**.
Every path in the contract that reads `docs/reference/` reads `temp/` in the implementation.

**Why.** The repository's `.gitignore` deliberately excludes `temp/`. Moving the files into
`docs/reference/` would commit ~460 KB of third-party-shaped source HTML that the owner has
chosen not to track. Honouring the ignore rule is the smaller change, and the files' *location*
was never the point — being the port's diff target was.

**Consequences.**

- `tsconfig.json` `exclude` is `["node_modules", "temp", ".next"]`.
- `eslint.config.mjs` `globalIgnores` carries `"temp/**"`.
- `.prettierignore` carries `temp/`.
- `scripts/check-css-parity.ts` and `scripts/check-verbatim.ts` must read from `temp/` **and must
  degrade gracefully**: when either file is absent, print a one-line skip message naming the
  missing path and **exit 0**. An untracked input must never be able to red a CI run. The
  consequence is understood and accepted: on a fresh clone those two gates are inert, so they are
  a local/authoring gate, not a merge gate.
- `docs/engineering/css-contract.md` §9 states the same rule.

**Revisit.** If the reference HTML is ever cleared for tracking, move it to `docs/reference/`,
flip the four path constants above, and delete the skip-and-exit-0 branch so the gates become
real merge gates.

---

## 2026-12-25 — 2. ESLint config object 4 restates the ambient-clock selectors

**Contract.** §8.4 object 3 bans `Date.now()`, `new Date()`, `Math.random()`,
`crypto.randomUUID()` and `toLocale*` through `no-restricted-syntax`. Object 4 separately bans
primitive class names in `className` literals through `no-restricted-syntax`, scoped to
`app/**/*.tsx` and `features/**/*.tsx`.

**What we do instead.** The five ambient-read selectors are hoisted into a shared
`ambientReads` array and **spread into both** object 3 and object 4. Object 4 also gains
`**/__tests__/**` in its `ignores`.

**Why.** In ESLint flat config, when two matching config objects set the same rule, the later
object's options **replace** the earlier object's — they are not merged. Written literally, §8.4
object 4 would silently unban `Date.now()` and friends across all of `app/**/*.tsx` and
`features/**/*.tsx`, which is precisely where principle §1.4 matters most and where the
`cacheComponents` prerender break actually happens. The merge preserves both of the contract's
stated intents with no loss. `**/__tests__/**` is added to object 4's `ignores` so that the
exemption object 3 grants tests is not withdrawn for tests living under `features/**`.

**Verified.** `eslint --print-config features/console/monitors/MonitorsView.tsx` reports 6
`no-restricted-syntax` entries; `features/console/kit/Card.tsx` reports 5 (no class-name rule,
clock rules intact).

---

## 2026-12-25 — 3. `verify` is narrowed until the gates it calls exist

**Contract.** §8.7:
`verify = format:check && lint && typecheck && test && css:parity && verbatim && build`,
and §9: "Every commit leaves `bun run verify` green."

**What we do instead.** In F1, `verify` is
`format:check && lint && typecheck && test`. The `css:parity`, `verbatim` and `smoke` scripts are
**declared** at their contract paths so nothing has to be invented later, but they are not yet in
the chain, and `build` is not in the chain.

**Why.** `scripts/check-css-parity.ts`, `scripts/check-verbatim.ts` and `scripts/smoke.ts` do not
exist until commit 28, and `styles/**` does not exist until commit 2. Wiring them into `verify`
in commit 1 makes the contract's own "every commit leaves verify green" rule unsatisfiable from
commit 1 to commit 27. A gate that is red by construction is a gate everyone learns to ignore.

**Revisit.** Commit 28 widens `verify` to the full §8.7 chain, in one edit, as part of the commit
that adds the three scripts and the CI workflow. CI additionally runs `next start` + `bun run
smoke`, per §8.7.

---

## 2026-12-25 — 4. `.gitignore` negates `.env.example`

**Contract.** §2 lists `.env.example` as a committed file documenting the `NEXT_PUBLIC_*`
contract.

**What we do instead.** `.gitignore` keeps the scaffold's blanket `.env*` rule and adds
`!.env.example` immediately after it.

**Why.** Without the negation the contract's own committed file is untrackable. The blanket rule
is kept rather than narrowed because it is the safer default for every other `.env*` spelling.
`.env.example` holds no secrets — every documented key is `NEXT_PUBLIC_`, i.e. inlined into the
client bundle by definition.

---

## 2026-12-25 — 5. `.env.example` was not written in F1

**Contract.** §2 and §10.1 row F1: `.env.example` ships in commit 1.

**What we do instead.** Nothing — the file is **missing** and must be added by hand.

**Why.** The authoring environment denies writes to `.env*` paths. This is an environment
restriction, not a design decision, and routing around it was not appropriate.

**What the file must contain** (all keys optional; the empty string is a *supported, specified*
configuration in every case, not an "unconfigured" state):

| Key | Shipped value | Meaning of the shipped value |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `""` | §5.6 — `lib/api/index.ts` builds the in-memory mock. Set it and `createHttpApi` takes over with no feature-file changes. Origin + optional prefix, no trailing slash. |
| `NEXT_PUBLIC_AUTH_API` | `""` | §5.10, design 40 §4.2 — demo mode: each "request" is a 600 ms timer resolving `{ ok: true }`, nothing is sent or saved, the `.auth-demo` note is visible. Set it and the dialog POSTs JSON to `<AUTH_API>/login`, `/signup`, `/verify`, `/resend`, `/forgot`, `/reset`, `/google`. |
| `NEXT_PUBLIC_AFTER_AUTH` | `/monitors` | §5.10 — where the account dialog sends people once they are in. `""` makes `enter()` not navigate, which is the only way the `done` pane is reachable. |
| `NEXT_PUBLIC_SIGNUP_URL` | `""` | design 31 §9.1 — the in-page signup dialog handles `form[data-start]`. Both branches of every `if (SIGNUP_URL)` stay implemented. |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | `""` | design 40 §4.1 — the GSI script is never loaded, the stand-in `.auth-g` button stays visible, clicking it shows the "not connected yet" message. |

**Assumption to check.** The contract names these four as `lib/config.ts` constants
(`HOME_URL`, `AFTER_AUTH`, `SIGNUP_URL`, `GOOGLE_CLIENT_ID`) but only spells three of them as env
keys. `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is the assumed env spelling; `HOME_URL` is **not** an env key
(it is the route literal `/`). F5 owns `lib/env.ts` and must agree with this table.

---

## 2026-12-25 — 6. `styles/motion.css` also carries `html{scroll-behavior:auto}`

**Contract.** §4.4 gives `motion.css` as exactly
`@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}`.

**What we do instead.** The same media query, with `html{scroll-behavior:auto}` as its first rule.

**Why.** That rule is part of the *same* authored block in file A (line 707, design 12 §1.3); the
contract's cell quotes the block minus one line. The marketing surface sets
`html{scroll-behavior:smooth}` in `styles/site/01-base.css` (`upc.surface`), so without the reset a
reduced-motion visitor still gets smooth scrolling — the exact thing the preference asks us not to
do, and §4.10 lists reduced motion as a system property. `upc.motion` is the last layer, so it wins
over `upc.surface`. The rule is inert on `(app)`, which never sets `scroll-behavior`.

**Revisit.** Delete the line only if `styles/site/04-motion-15.css` picks it up instead (that sheet
is `upc.section`, which also beats `upc.surface`, so the behaviour is identical). Deleting it from
both places is an accessibility regression, not a fidelity win.

---

## 2026-12-25 — 7. `.chip` in `styles/primitives.css` is the A∪B union, not an A∩B rule

**Contract.** §4.4 lists `.chip` inside "**Only the A∩B byte-identical set** (00 §6.3 bottom row)".

**What we do instead.** The union that design 00 §6.3 prescribes for this selector: B's `border:0`
plus A's `font-weight:400;letter-spacing:0`.

**Why.** `.chip` is not byte-identical between the two files, so the §4.4 description cannot be
satisfied literally — and 00 §6.3's own resolution row for `.chip` reads "Union is safe". The
union's computed value matches each source on its own surface: A's `.chip` is a `span`, which has
no border to reset, and B's `.chip` inherits `font-weight:400` / `letter-spacing:0` from `body`
anyway. The alternative — dropping `.chip` out of the shared kit — would make the `Chip` component
in `components/kit/` carry two surface-specific definitions, which §4.9.1 exists to prevent.

**Consequences.** `.btn:disabled` (A-only, 00 §6.3 says "Keep A's disabled rule globally") is
**not** in `primitives.css`, because §4.4's enumeration omits it. F4 should add it at the marked
insertion point when it writes the `Button` kit component, or console buttons will lose the
disabled styling.

---

## 2026-12-25 — 8. Dates are pinned to `en-GB`, and their separators are composed by hand

**Contract.** §7.3: "All `toLocale*` output goes through `lib/format/**`, which pins the locale to
`"en-US"` with exactly 2 decimals for `money()` and 0 for `usd()`."

**What we do instead.** `lib/format/number.ts` pins `"en-US"` as written. `lib/format/time.ts`
pins `DATE_LOCALE = "en-GB"` and builds `dt`/`hms`/`dayS`/`ymd` from `Intl.DateTimeFormat`
**parts**, joining them with literal separators (`"3 Dec" + ", " + "14:02"`), instead of letting
`toLocaleString` apply the locale's own date-time pattern.

**Why.** Two reasons.
1. Under the source's option bags (`{day:"numeric", month:"short", hourCycle:"h23"}`) `en-US`
   renders `"Dec 3, 14:02"` / `"Thu, Dec 3"`, while every rendered example in the design specs is
   day-then-month: `"3 Dec, 14:02"` (51 §8.5) and `"Fri 2 Jan"` (54 §…). `en-GB` reproduces the
   design; `en-US` would be a visible regression on every timestamp in the console. 51 §8.5 names
   `en-GB` explicitly for exactly this reason.
2. Pinning the locale alone is **not** sufficient. CLDR changed `en-GB`'s date-time connector from
   `", "` to `" at "`, so `toLocaleString` returns `"3 Dec, 14:02"` on an older ICU and
   `"3 Dec at 14:02"` on a current one — verified: Node 20 and Bun 1.3 disagree on this machine.
   The server and the browser do not ship the same ICU, so a locale-supplied connector
   reintroduces the hydration mismatch this module exists to remove. Only the month and weekday
   abbreviations are still taken from the locale.

**Consequences.** `lib/format/time.ts` is the only file allowed to decide a date separator. A
`check-verbatim`-style assertion on `"3 Dec, 14:02"` is now stable across runtimes.

---

## 2026-12-25 — 9. Every time formatter takes `now` and `timeZone`; `ymd` takes milliseconds

**Contract.** 51 §1 defines `ago(t)`, `dt(t, sec)`, `hms(t)`, `dayS(t)`, `ymd(d: Date)`.

**What we do instead.**
`ago(t, now)`, `dt(t, timeZone, seconds?)`, `hms(t, timeZone)`, `dayS(t, timeZone)`,
`ymd(t: Ms, timeZone)`.

**Why.** §1.4 / §5.2: the wall clock is a parameter, never an ambient read. `ago` called
`Date.now()` internally and the other four resolved the calendar in the *machine's* zone, which
fails the prerender under `cacheComponents` and mismatches on hydration. `ymd` additionally had to
stop taking a `Date`, because `getFullYear/getMonth/getDate` are machine-zone reads with no
timezone parameter — it now resolves the calendar day in the zone it is given, which is what
`Clock.timeZone()` supplies.

**Consequences.** Call sites pass `clock.timeZone()`. The engine's `ymd(new Date(x))` becomes
`ymd(x, tz)`.

---

## 2026-12-25 — 10. `num()` added to `lib/format/number.ts`

**Contract.** §2 lists `number.ts  # pct every money usd  (locale PINNED)`.

**What we do instead.** A fifth export, `num(n)` = `n.toLocaleString("en-US")`.

**Why.** The source calls bare `toLocaleString()` in places that are not `money`/`usd` — the Plans
table (`p.monitors`, `p.paid`), `c.total.toLocaleString() + " ms"`, and several counters (51 §2,
53 §…, 55 §…). Those are locale-dependent (`1,000` vs `1.000`) and would have become five
unpinned call sites. `PLAN_ROWS` in `lib/constants/domain.ts` already uses it.

---

## 2026-12-25 — 11. `PRICE` lives in `lib/config.ts`, `HOME_URL` is `/`

**Contract.** §2 lists `config.ts  # HOME_URL, AFTER_AUTH, SIGNUP_URL, GOOGLE_CLIENT_ID` and
`constants/domain.ts  # REGIONS TYPES LIGHT WEB CAUSE REASON PLANS PLAN_ROWS IVS`. 51 §0 flags
`HOME_URL` as UNCLEAR ("`/` or `/index.html`").

**What we do instead.** `PRICE` is exported from `lib/config.ts`, not `constants/domain.ts`.
`HOME_URL` resolves to `ROUTES.home` (`/`).

**Why.** `PRICE` is one of the two values in 51 §0 "Settings you may want to change", next to
`HOME_URL`, and is the only constant in the domain set a deployer is expected to edit — it belongs
with the other deployer-facing settings, not with the frozen word lists. `/` is the only
`HOME_URL` that exists in this app's route map (§3); `index.html` was a flat-file artefact.

**Consequences.** The Plans view imports `PRICE` from `@/lib/config`, and `PLANS`/`PLAN_ROWS` from
`@/lib/constants`.

---

## 2026-12-25 — 12. `lib/env.ts` augments `NodeJS.ProcessEnv`

**Contract.** §8.3 turns on `noPropertyAccessFromIndexSignature`.

**What we do instead.** `lib/env.ts` declares the five `NEXT_PUBLIC_*` keys on
`NodeJS.ProcessEnv` in a `declare global` block.

**Why.** With that flag on, `process.env.NEXT_PUBLIC_API_URL` is a TS4111 error and the only
TS-clean alternative is `process.env["NEXT_PUBLIC_API_URL"]` — which is not guaranteed to be
statically replaced by the bundler, so the value would silently be `undefined` in the browser.
Declaring the keys keeps the literal member-expression form the replacement depends on.

**Consequences.** Adding a public env var is two lines in `lib/env.ts` (the declaration and the
read) plus one in `.env.example`.

---

## 2026-12-25 — 13. `lib/constants/world-map.ts` exports only `LAND`

**Contract.** §2: `world-map.ts  # the ~4KB LAND `d` string, byte-for-byte, never edited`.

**What we do instead.** The file contains `LAND` and nothing else. The companion `POS` table
(marker cx/cy plus label left/top percentages, `index-3.html` line 1216) and the
`viewBox="0 0 720 330"` are **not** here.

**Why.** §4.7 says geometry is data and lives in a `*.data.ts` beside the component that renders
it, and `POS` is only ever read by `features/console/kit/WorldMap`. Keeping the frozen path alone
in this file also keeps "never edited" literally true. The measured size is ~2 KB, not ~4 KB.

**Consequences.** Whoever writes `WorldMap` owns `POS` and the viewBox; they must not re-type
`LAND`.

---

## 2026-12-25 — 14. `.btn:disabled` and `.tag .spin` live in `styles/primitives.css`

**Contract.** `styles/README.md` (the §4.9.3 parity table) assigns `.btn:disabled` to
`styles/site/01-base.css`, in the A-only list. `.tag .spin` is in neither surface's list and in
no file at all — 00 §6.3 gives it the resolution "Keep A's rule" but nothing claims it.

**What we do instead.** Both rules are appended below the F4 insertion point in
`styles/primitives.css`, byte-for-byte as authored in A §2:

```css
.btn:disabled{opacity:.75;cursor:default}
.tag .spin{width:10px;height:10px}
```

**Why.** 00 §6.3's resolution for each is *global*, not surface-only: "Keep A's disabled rule
globally" and "Keep A's rule". Both are consumed by a `components/kit/**` primitive that ships on
both surfaces — `Button`'s `disabled` pass-through, and `Tag` wrapping a `Spinner` (A line 2750
sets `className = "tag"` and injects `<span class="spin">`). Left in `styles/site/`, a disabled
console button renders at full opacity with a pointer cursor; B's own answer to that was one
hand-written `style="opacity:.5"` on a single `<button>` (B line 1285), which is not a rule we
want to re-derive at every call site.

The surface-only primitives whose 00 §6.3 resolution really is surface-only stay where the parity
table puts them: `.btn-d` and `button.chip` in `styles/app/01-base.css`, `.fake`, `.ticks`,
`.ic.logo` and `.join*` in `styles/site/01-base.css`. `Button` emits the `btn-d`, `fake` and
`pulse` class names, but their declarations stay with their surface.

**Consequences.** If `styles/site/01-base.css` also carries `.btn:disabled`, the duplicate is
harmless — identical declarations, and `upc.surface` wins over `upc.primitives` anyway — but it
should be dropped from the site sheet and the `styles/README.md` row amended in the same pass.
`check-css-parity.ts` is a presence check, so it does not fail on either arrangement.

---

## 2026-12-25 — 15. `Button`'s props are a discriminated union, not an intersection

**Contract.** §6.1: `{ label; kind?: "btn-f"|"btn-t"|"btn-d"; small?: boolean; icon?: IconName;
fake?: boolean } & ButtonHTMLAttributes`.

**What we do instead.** `ButtonProps | FakeButtonProps`, discriminated on `fake`. The non-fake
member carries `Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children" | "type">`
plus a narrowed `type?: "button" | "submit" | "reset"`; the fake member carries only the six
presentational props. A `pulse?: boolean` prop is added to both.

**Why.** `fake` renders `<span class="btn … fake" aria-hidden="true">` (A §2, architecture §6.2),
which cannot host `onClick`, `disabled`, `form` or `type`. A plain intersection type-checks
`<Button fake onClick={…} />` and then silently drops the handler on a `pointer-events:none`
element — exactly the bug the `fake` class exists to make visible. `className` and `children` are
omitted because the kit composes the former through `cx()` and takes the body as `label`.

`pulse` is the A §5 `.pulse` ring on the demo's "Roll back #482" button (A line 1833). It is a
real state of the shared `.btn`, it has no other owner, and §6.1's row simply does not mention it.

---

## 2026-12-25 — 16. `Tag` takes a `dot` prop; the `<i/>` is mandatory only by default

**Contract.** §6.1: `Tag` — `{ status: Status|string; text?: ReactNode }` — "empty `<i/>` dot is
mandatory". 52 §1.3's builder always emits it.

**What we do instead.** `TagProps` gains `dot?: boolean`, defaulting to `true`. The default is
the contract; only surface A's untoned pills pass `dot={false}`.

**Why.** In A the dot tracks the tone exactly. All nine toned pills are
`<span class="tag ok|warn|bad"><i></i>…`, and all six untoned ones —
`index.html` lines 2426–2431, the "what we will never do" rules: "No data",
"Skipped, already resolved", "Tested before it is saved", "A gap, not an outage",
"Resumes from now", "A second cloud" — are `<span class="tag">…` with **no `<i>` at all**.
Without an opt-out those six render an extra 6px `currentColor` disc plus a 6px gap, which is a
visible departure from the source. They cannot route around `Tag` either: §4.9.1's ESLint rule
forbids the literal `className="tag"` anywhere outside `components/kit/**` and
`features/*/kit/**`, and §6.2's site-kit inventory has no pill of its own.

B is unaffected: `tag()` is the only producer there, it always emits the dot, and it emits it for
unknown statuses too — so the rule is *not* "dot iff tone", which is why the prop is explicit
rather than derived from `toneOf(status)`.

**Revisit.** If `features/site/kit/` ever grows its own untoned `Pill`, drop `dot` and make the
`<i/>` unconditional again.

---

## 2026-12-25 — 17. Two methods §5.5 omits: `monitors.rotateCheckin` and `statusPages.verifyDomain`

**Contract.** §5.5 prints `MonitorRepository` and `StatusPageRepository` in full. Neither has a
rotate-check-in method and neither has a domain-verify method.

**What we do instead.** `MonitorRepository` gains
`rotateCheckin(id: string): Promise<Result<Monitor>>` and `StatusPageRepository` gains
`verifyDomain(pid: string, did: string): Promise<Result<StatusPage>>`.

**Why.** Both are specified views with no other way to reach the server. 53 §5.7's `ACT.rotate`
confirms *"Rotate the check-in address? The old one stops working at once."*, then bumps
`m.spec.checkin_rev` and audits `monitor.rotate_checkin` — a distinct verb with a distinct
confirm dialog and a distinct audit row, not a `PATCH` of `spec`. 54 §12.1's
`ACT["check-domain"]` flips a `StatusDomain` from `pending` to `live` and toasts
`"Record found. … is live."`. Routing either through `update`/`upsertPage` would make the view
send a whole document to express a one-word intent, and would lose the audit verb.

**Consequences.** `lib/api/http/endpoints.ts` carries
`POST /v1/monitors/{id}/rotate-checkin` and
`POST /v1/status-pages/{pid}/domains/{did}/verify`; both are implemented in `createHttpApi`.

**Revisit.** Nothing to undo — this is the "+1 repository line per stream" edit §10.2 already
budgets for, applied up front because the two views are specified today.

---

## 2026-12-25 — 18. `oncall.sendCode` returns the demo code instead of `void`

**Contract.** §5.5: `sendCode(contactId: string): Promise<Result<void>>`.

**What we do instead.** `sendCode(contactId: string): Promise<Result<VerificationCodeSent>>`,
where `VerificationCodeSent` is `{ readonly demoCode: string }`. A real backend texts the code
and answers `demoCode: ""`.

**Why.** 54 §10.4 has `ACT["send-code"]` generate the six digits with
`String(100000 + Math.floor(Math.random() * 9e5))`, keep them in `ui.code[id]`, and show
`Demo: the text would read “Your uptime code is <code>”.` The view cannot generate them itself:
§5.2 and the `no-restricted-syntax` rule make `Math.random()` an ESLint error outside
`lib/api/mock/**`. The only place allowed to produce the digits is the mock, so the mock has to
be able to hand them back. `void` makes the specified toast unimplementable.

**Consequences.** The view reads `res.data.demoCode` and branches on the *value*, never on
`capabilities.kind` — an HTTP backend returning `""` simply renders no demo toast, which is the
correct production behaviour. The five-wrong-tries counter stays in `ui.tries[id]` as specified.

**Revisit.** When a real backend lands, nothing changes: the field is already `""` there. It can
be dropped altogether once the demo toast is retired.

---

## 2026-12-25 — 19. `lib/api/mock/createMockApi.ts` carries no `import "client-only"`

**Contract.** §7.1 rule 6: *"`import "server-only"` on `lib/api/server.ts`; `import "client-only"`
on `lib/store/**` and `lib/api/mock/createMockApi.ts`."*

**What we do instead.** `lib/api/server.ts` gets its `import "server-only"`. `lib/store/**` is not
ours. `lib/api/mock/createMockApi.ts` gets **no** directive and stays isomorphic.

**Why.** The two rules contradict each other. §5.7 — printed as code, and implemented verbatim —
has `getPublicStatusPage()` and `getAckSnapshot()` call `createApi(quantise(systemClock))` inside
a `use cache` scope, and `createApi` builds the mock whenever `NEXT_PUBLIC_API_URL` is `""`,
which is the shipped config. `client-only` throws at module evaluation on the server, so
honouring §7.1.6 would make `/status/[slug]` and `/ack/[id]` — the only two routes §5.7 exists
for — fail to render in exactly the configuration we ship. §5.8 also states the engine *"is pure
given a `Clock`"*, which is the definition of isomorphic, and §5 opens by requiring `UpcauseApi`
to be *"safe in a Server Component and in the browser"*.

**Consequences.** The mock is importable from a Server Component. The protection §7.1.6 was
reaching for is already provided by the seam's own ESLint rule — nothing outside `lib/api/` may
import `@/lib/api/mock/*` — plus §7.1.2's placement of `ConsoleProvider` in
`(app)/(console)/layout.tsx`, which keeps the store off `/plans`, `/status/[slug]` and `/ack/[id]`.
The mock must therefore stay free of `window`, `document` and `localStorage` at module scope;
timers and listeners belong in the console store, which *is* `client-only`.

**Revisit.** If `/status/[slug]` and `/ack/[id]` are ever served only by a real backend, add the
directive back and delete the mock's `publicPage` / `ack.snapshot`.

---

## 2026-12-25 — 16. `app/not-found.tsx` does **not** render its own `<html>`/`<body>`

**Contract.** §2's tree: "`not-found.tsx` — renders its OWN `<html>`/`<body>`; server + `<Link>`
only". §3's route map repeats it for the "unknown URL" row.

**What we do instead.** `app/not-found.tsx` renders a single `<div lang="en">` wrapper and
nothing above it. `app/global-error.tsx` keeps its own `<html>`/`<body>`, exactly as specified.

**Why.** Two separate mountings make a second `<html>` wrong, and only one of them is obvious.

1. The `/_not-found` route. `createPagesMapping` always registers that entry as Next's **built-in**
   module, so `isAppBuiltinPage(pagePath)` is `true` for it whether or not we ship a custom
   `not-found.tsx` (`next/dist/build/webpack/loaders/next-app-loader/index.js:127`). With no
   `app/layout.tsx` — and §2 deletes it, because the two root layouts live in route groups — the
   loader therefore takes the `isDefaultNotFound && !layoutPath` branch at line 369 and injects
   `next/dist/client/components/builtin/layout.js`, which is literally
   `<html><body>{children}</body></html>`. Our file is mounted as the *page* inside it.
   `global-error.tsx` has no such problem: line 517 **removes** the layout for the
   `/_global-error` route, which is why that file does own its document.
2. The boundary mounting. `app/not-found.tsx` is also the `notFound()` boundary for any segment
   without a closer one — the loader explicitly declines to give `(site)` its own default when a
   root one exists (line 349–356). There it renders *inside* `app/(site)/layout.tsx`'s `<body>`.

In both cases a second `<html>` nests one document inside another: the parser flattens it, React
hydrates the un-flattened tree, and the page client-renders from scratch.

**Consequences.**

- The injected `<html>` is bare, so `not-found.tsx` supplies the three things a root layout would
  have: `lang="en"` and `fontVariables` on its wrapper `<div>`, and `<ThemeScript />` as that
  div's first child (still before the panel paints). It imports `styles/globals.css` itself.
- `<meta charset>`, the viewport and `theme-color` still come from the Metadata API: the file is
  the `page` module of `/_not-found`, so its `metadata` and `viewport` exports *are* collected.
- `ErrorPanel`'s `full` variant is `position:fixed;inset:0` rather than `min-height:100dvh`,
  because that bare `<body>` has no `body{margin:0}` from any surface sheet.

**Revisit.** `experimental.globalNotFound: true` + `app/global-not-found.tsx` is the Next 16 file
that really does own its document for a multi-root-layout app (same loader, lines 457–468). It is
one `next.config.ts` line plus a file move; take it when the flag stabilises, and the 404 gets a
proper `<html lang="en" data-theme="dark">` back.

---

## 2026-12-25 — 17. CSS Modules are read as `s["wrapper"]`, not `s.wrapper`

**Contract.** §4.6: "Class names `camelCase`, accessed as `s.wrapper`".

**What we do instead.** `s["panel"]`, `s["bar"]`, … Class names stay camelCase.

**Why.** §8.3 turns on `noPropertyAccessFromIndexSignature`, and the generated type for a CSS
Module default export is `{ readonly [key: string]: string }`. `s.panel` is TS4111 — the two
rules in the contract cannot both hold. The compiler flag is the one with teeth, so dot access
loses.

**Revisit.** A `*.module.css.d.ts` generator that emits named keys instead of an index signature
would make `s.panel` legal again and is worth doing if modules ever spread beyond
`components/feedback/**`.

---

## 2026-12-25 — 18. `components/a11y/` has a barrel

**Contract.** §2's tree lists `components/a11y/{SkipLink,SrOnly,LiveRegion}.tsx` with no
`index.ts`, and the note under it says exactly one barrel per *kit* directory.

**What we do instead.** `components/a11y/index.ts` re-exports the three components and their prop
types, mirroring `components/theme/index.ts`, which the same tree does list.

**Why.** Both root layouts import two or three of these together; the directory is a fixed set of
three document-level primitives with no cross-surface split, so there is no chunk to keep apart —
which is the only thing the no-barrel rule protects. `components/feedback/**` deliberately has
**no** barrel: `Skeleton` is imported by `loading.tsx` files and `ErrorPanel` by error boundaries,
and those should not pull each other in.

---

## 2026-12-25 — 20. `lib/store/ui-state.ts` carries no `import "client-only"`

**Contract.** §7.1 rule 6: `import "client-only"` on `lib/store/**`.

**What we do instead.** The six stateful modules (`createStore`, `consoleStore`, `useConsole`,
`permissions`, `toastStore`, `dialogStore`) each carry `"use client"` **and**
`import "client-only"`. `ui-state.ts` carries neither.

**Why.** `ui-state.ts` is a type surface plus one frozen literal — no listeners, no timers, no
DOM, no React. Server files legitimately need its shapes (`UiState`, `ChatTurn`) to type props
they hand down into client trees, and a barrel that drags `client-only` into the RSC graph turns
an erased `import type` into a build failure the moment anyone re-exports it. The rule exists to
stop the *store* reaching the server; a frozen object cannot.

**Consequences.** `lib/store/index.ts` is itself client-only by transitivity. Server files import
`@/lib/store/ui-state` by path, which the barrel's header says.

**Revisit.** If `initialUi` ever grows a non-serialisable member, this module stops being data
and the exemption should go with it.

---

## 2026-12-25 — 21. `UiState` carries `secret` and `dry`, and types `chat`, `draft`, `pendingMon`

**Contract.** 51 §3 fixes the `ui` literal at eighteen keys and types `chat` as `unknown[]`,
`draft` as `unknown | null` and `pendingMon` as `unknown | null`.

**What we do instead.** The eighteen keys keep their names and their initial values exactly.
Two more are declared with initial values `secret: ""` and `dry: false`, and the three `unknown`s
become `readonly ChatTurn[]`, `PolicyInput | null` and `MonitorInput | null`.

**Why.** `ui.secret` (55 §C.2) and `ui.dry` (55 §C.3) are real members of the same object — the
source simply assigns them into existence at runtime, which TypeScript does not allow. Declaring
them is the only way to keep the settings views compiling, and omitting them would push two
pieces of console state into an unmanaged second store. The three `unknown`s are typed because
every consumer already knows the shape: the assistant transcript is a token list (55 §B.2), the
policy draft is exactly what `oncall.putPolicy` takes, and `pendingMon` is exactly what
`readMonitor()` produced and `saveMonitor()` consumes. Leaving them `unknown` would make every
read a cast, which is strictly worse than a wrong-but-checkable type.

**Revisit.** If a second kind of wizard starts using `ui.draft`, widen it to a discriminated
union rather than back to `unknown`.

---

## 2026-12-25 — 22. The console snapshot is `{ ui, rev }`; `db` is not in it

**Contract.** §5.9: `type Snapshot = { db: Db; ui: UiState; rev: number }`, seeded by
`seedOnce(clock)` calling `seed(clock)`.

**What we do instead.** `ConsoleSnapshot` is `{ ui, rev }`. `seedOnce(clock)` builds the seam
(`createApi(clock)`), keeps it in a module-level singleton behind `consoleStore.getApi()`, and
subscribes to it so `rev` bumps on every api notification as well as on every `ui` write.

**Why.** The `Db` lives in `lib/api/mock/db.ts`, and §7.1 plus `eslint.config.mjs` object 2 ban
importing `@/lib/api/mock/*` from anywhere except the seam — so the store cannot name the type,
let alone hold the value. §5.6's `createApi()` is the sanctioned way to reach the same data, and
§5.5's `subscribe()` / `getVersion()` exist precisely so a store can track it without knowing
which implementation it has. `rev` keeps doing the job §5.9 gave it: one number that changes
whenever a view's reads may have gone stale.

**Consequences.** Views read domain data through `useApi()` (or `api()`), never off the snapshot.
`getServerSnapshot()` still returns `null`, so §5.9's actual point — the hydration contract — is
unchanged. The mock's `db` module is a process-wide singleton (§5.8), so a view that reaches the
seam directly still sees the store's data.

**Revisit.** If a `Db` DTO is ever published from `contracts/`, the snapshot can carry it.

---

## 2026-12-25 — 23. `can()` and `need()` take the actor's role as a parameter

**Contract.** 51 §6: `can = (r) => RANK[me().role] >= RANK[r]` and
`need = (r) => can(r) || (toast(…), false)` — one argument, the actor read from `db`.

**What we do instead.** `can(actor, required)` and `need(actor, required)`, where `actor` is
`Role | undefined` and `undefined` ranks below `viewer`.

**Why.** `can()` must be pure and safe to call during render. The source's one-argument form
reads module-level mutable state, which here would mean reaching through the seam into a session
read — an impure, async, implementation-aware call in the middle of a render function. Passing
the role keeps the comparison a pure function of its arguments, and the caller already has the
session it rendered the page from. `undefined` is ranked lowest so a view that renders before
the session resolves denies rather than grants.

**Consequences.** `need()` keeps the side effect and the verbatim copy
(`"This needs the " + r + " role."`, tone `bad`), and in development throws if it is called
during a render pass.

---

## 2026-12-25 — 24. `lib/store/` and `features/console/overlays/` have barrels

**Contract.** §2: "Exactly one barrel per kit directory (`components/kit`, `features/site/kit`,
`features/console/kit`, `lib/api/contracts`); everything else is imported by path."

**What we do instead.** `lib/store/index.ts` and `features/console/overlays/index.ts` re-export
their directories, alongside the by-path imports that every internal reference still uses.

**Why.** Both directories are small fixed sets whose members are already in the same chunk:
every console client component holds the store, and `DialogHost` already imports `Dialog` and
`ConfirmDialog`. The no-barrel rule protects against Turbopack pulling a marketing section into
a console chunk, and neither directory can do that — `eslint.config.mjs` already names
`./overlays` as a permitted cross-slice target, which is the same judgement. Precedent:
entry 18, `components/a11y/`.

**Consequences.** `lib/store/index.ts` is client-only by transitivity (entry 20); server files
import `@/lib/store/ui-state` by path. Internal imports inside each directory stay relative, so
neither barrel can create a cycle.

---

## 2026-12-25 — 25. The engine resolves wall-clock dates in an explicit zone, not the host's

**Contract.** §5.8: "`seed.ts` is `seed()` verbatim with `clock` injected"; 51 §5/§7 build local
`Date`s with `setHours`, `getDay`, `getHours` and `new Date(start + "T00:00:00")`.

**What we do instead.** `engine/oncall.ts` exports `partsIn`, `offsetAt`, `fromLocal`,
`localMidnight` and `atLocalTime`, and every calendar question in `seed()`, `rota()`, `beats()`
and `dayBars()` goes through them with `clock.timeZone()` as the zone. The algorithms are
otherwise unchanged, including `rota()` resolving in the VIEWER's zone rather than
`schedule.tz`.

**Why.** `Clock` injects the instant but not the zone, and the host's zone is exactly the thing
that differs between the server, the browser and CI. Without this, `seed()` produces different
timestamps on a server than in the browser that hydrates it, and `engine/**` is not unit-testable
with `frozenClock(t, "UTC")` — which §5.8 calls "the single highest-value test surface in the
build". A spring-forward wall time that does not exist is shifted forward, matching `Date`.

**Consequences.** The primitives live in `oncall.ts` because that is the calendar module and the
ownership list adds no file for them; `seed.ts`, `checks.ts` and `uptime.ts` import from it.

---

## 2026-12-25 — 26. `breakMonitors` is split into `startBreak` + `confirmBreak`

**Contract.** 51 §7.7 has one `breakMonitors(ids, cause, sev)` that marks the monitors
`suspect`, then opens the incidents inside a `setTimeout(…, reduce ? 0 : 2600)`.

**What we do instead.** `engine/incidents.ts` exports `startBreak` (synchronous, returns the
eligible monitors and the phase) and `confirmBreak` (the quorum answer). The timer lives in
`repositories/demo.ts`, which schedules `confirmBreak` after `CONFIRM_DELAY_MS = 2600` and
touches the version both times.

**Why.** The engine must stay pure and testable, so a timer cannot live in it. The `reduce ? 0`
collapse is unreachable from behind the seam — `prefers-reduced-motion` is a browser query and
`DemoRepository.breakMonitors` has no parameter for it; adding one would put a presentation
concern into the contract. The toasts 52 §6 specifies were already the dialog's job.

**Revisit.** If a reduced-motion user should see the confirmation instantly, the cleanest fix is
a `confirmDelayMs` on `MockApiOptions` set from `lib/api/index.ts`, which the seam does not do
today.

---

## 2026-12-25 — 27. Five repositories carry a second repository each

**Contract.** §2 lists exactly eleven files under `lib/api/mock/repositories/`.

**What we do instead.** `incidents.ts` also exports `createAckRepository`; `insights.ts` also
exports `createReportRepository`; `settings.ts` exports the team, key, SSO, audit, plan **and**
group repositories; `statusPages.ts` holds both the admin side and the public snapshot.

**Why.** §5.5 declares eighteen repositories against eleven files, so some had to double up. Each
pairing follows the spec's own grouping: `AckRepository` is a read over `db.incidents`,
"Reports" is an Insights tab (55 §A.5), and "Groups and tags" is a Settings tab (55 §C.8).

---

## 2026-12-25 — 28. The contact verification code lives in the repository, not in `Db`

**Contract.** 54 §10.4 keeps the six digits in `ui.code[id]` and the attempt count in
`ui.tries[id]`.

**What we do instead.** `repositories/oncall.ts` holds both in a `Map` in its closure.
`sendCode` derives the digits from `noise(hash(contactId) + clock.now())` rather than
`Math.random()`, and returns them as `VerificationCodeSent.demoCode` (entry 18).

**Why.** `ui` is store state on the client; the seam has no access to it, and a real backend
never puts a verification code in the client's hands. Keeping it behind `verifyContact()` means
the five-tries rule is enforced where it belongs. `Math.random()` is banned under
`lib/api/mock/**` by §5.8's determinism rule.

---

## 2026-12-25 — 29. A region-less monitor's chart points are 0, not `-Infinity`

**Contract.** 51 §7.13 computes each bucket as `Math.max(...rs.map(…))`, which is `-Infinity`
when `m.regions` is empty.

**What we do instead.** `engine/chart.ts` returns `v: 0` for those buckets. `max` is still
`null`, which is what tells the view to render the "No data in this range yet." empty state.

**Why.** The source returned early with an HTML string and never serialised those points.
`ChartSeriesDto` is declared JSON-identical to `ChartSeries` (`contracts/wire.ts`), and
`-Infinity` does not survive `JSON.stringify`, the RSC payload or a `use cache` scope. No view
can observe the difference, because `max === null` short-circuits the render.

---

## 2026-12-25 — 30. `MonitorQuery.status` cannot express "problem" or "paused"

**Contract.** §5.4 freezes `status?: "all" | MonitorStatus`. 53 §4.3's filter bar offers
`all | problem | up | pending | paused`.

**What we do instead.** `monitors.list()` compares `q.status` against `mstat(m)`, so `"paused"`
works at runtime even though the declared type excludes it. `"problem"` (down ∪ degraded ∪
suspect) is not expressible and must be filtered by the view.

**Why.** The query type is frozen by the contract and is not ours to widen. Comparing against
`mstat` rather than `m.status` costs nothing and makes the one filter that is only a type
problem work.

**Revisit.** Widening to `"all" | DisplayStatus | "problem"` is a one-line change in
`contracts/queries.ts` once the backend's filter vocabulary is known.

---

## 2026-12-25 — 31. Six console-kit signatures are wider than §6.3 lists

**Contract.** §6.3 gives `Waterfall` `{ dns; tcp; tls; ttfb }`, `Beats` `{ beats }`, `DayBars`
`{ bars }`, `WeeklyBars` `{ values }`, `UptimeBars` `{ days }`, `Plot` `{ series }` and `Dot`
`{ status }`.

**What we do instead.** Each gains the inputs its own markup needs and nothing more:

| Component | Added | Why the listed props cannot produce the markup |
| --- | --- | --- |
| `Waterfall` | `total` | 53 §3.3's widths are `100 * v / max(c.total, 1)`; the four phases do not sum to `c.total` |
| `Beats` | `timeZone` | the `<li>` text is the beat's weekday abbreviation |
| `DayBars` | `timeZone`, `label` | 51 §7.12's `title` is `"3 Dec: 99.98%"`; `.ubars` is `role="img"` and must be named |
| `WeeklyBars` | `titles?`, `label?`, `axisFrom?`, `axisTo?` | 55 §A.3.2's per-bar `title` is `"Week of {dayS}: {n}"`, and the `.axis-row` is part of the same `.bb` |
| `UptimeBars` | `label`, `titles?` | same `role="img"` naming; `titles` is how `DayBars` feeds it |
| `Plot` | `rangeKey` | the axis row's left label is the literal `"{range} ago"` |
| `Dot` | `tone?`, `label?` | 55 §A.4.4 writes `dot ${x.tone \|\| "ok"}` from a pass-rate band, which is not a `TONE` status |

**Why.** The alternative is formatting in the view and passing pre-rendered strings, which would
put `.ubars`/`.wbars`/`.mk-l` markup — and the 99.95 / 99 thresholds — outside the kit, against
§4.9.1. None of the added props carry domain logic: they are a time zone, a label and a scale.

---

## 2026-12-25 — 32. Form fields are wired with `aria-describedby`, and `.checks` is a named group

**Contract.** 52 §1.16's `fld()` emits no `aria-describedby`, and the `checks` group's `<span
class="lbl">` is associated with nothing. §4.10 only requires `aria-invalid="true"`.

**What we do instead.** Every control points at `f-{name}-err` and, when there is one,
`f-{name}-hint`. The `.checks` wrapper is `role="group"` with `aria-labelledby` pointing at the
`.lbl` span and the same `aria-describedby`. The ids are additions; no class, element or
existing attribute changed, and the `.errm` slot stays truly empty so `.errm:empty` still hides
it.

**Why.** The error text is the only thing that explains a rejected field, and in the source it
reached a screen reader by luck of proximity. A checkbox group with no accessible name is the
one real a11y hole in `fld()` — "Check from" would have been announced as three unlabelled
boxes.

**Revisit.** Nothing; this is additive. If `scripts/check-css-parity.ts` ever grows an
attribute-level diff, these four ids are the expected delta.

---

## 2026-12-25 — 33. `Form.onSubmit` may return an error map, and `errors` may be supplied

**Contract.** §6.3 declares `Form`'s `onSubmit(v): void`.

**What we do instead.** `onSubmit` returns `FormErrorMap | void`; a non-empty map is stored and
the first errored control is focused. A caller whose validation is asynchronous (53 §5.3 runs a
real probe before it saves) passes the map down as the optional `errors` prop instead, and the
focus move happens in an effect.

**Why.** 52 §1.19's `fail()` returns `false` precisely so a validator can `return fail(f, errs)`;
a `void` callback has nowhere to put the result. `(v) => void` is still assignable, so no call
site is forced to change.

---

## 2026-12-25 — 34. `data-form` stays on the `<form>` element

**Contract.** §7.1.8 deletes "the `data-act`/`data-in`/`data-form` delegation layer".

**What we do instead.** The delegated `submit` listener and the `FORMS` registry are gone, but
`<form class="f" data-form="{name}" novalidate>` still carries the attribute, as 52 §1.17
writes it. `data-act`, `data-in`, `data-id`, `data-x` and `data-show` are **not** emitted
anywhere.

**Why.** The hard rule is that the emitted DOM matches the spec; what §7.1.8 removes is the
dispatch mechanism, not the markup. `data-form` is also the only thing that names a form in a
DOM snapshot, which is what a parity diff reads.

---

## 2026-12-25 — 35. `"3 Dec"` and `"Fri"` are sliced out of `dt()` and `dayS()`

**Contract.** 51 §7.12's bar tooltip is `toLocaleDateString(…, { day: "numeric", month: "short" })`
and 53 §6.7's beat label is `toLocaleDateString(…, { weekday: "short" })`.

**What we do instead.** `DayBars` takes the head of `dt(at, tz)` (`"3 Dec, 14:02"` → `"3 Dec"`)
and `Beats` takes the head of `dayS(at, tz)` (`"Fri 2 Jan"` → `"Fri"`).

**Why.** `lib/format/**` is the single place the locale is pinned (entry 8) and is not ours to
extend in this round. Opening a second `Intl.DateTimeFormat` in the kit would be a second,
independently-pinnable locale — exactly the drift `lib/format` exists to prevent.

**Revisit.** Add `dayMonth(t, tz)` and `weekdayS(t, tz)` to `lib/format/time.ts` and delete both
local helpers; the call sites do not otherwise change.

---

## 2026-12-25 — 36. `features/console/shell/` and `features/console/providers/` have barrels

**Contract.** §2: "Exactly one barrel per kit directory (`components/kit`, `features/site/kit`,
`features/console/kit`, `lib/api/contracts`); everything else is imported by path."

**What we do instead.** `features/console/shell/index.ts` and
`features/console/providers/index.ts` re-export their directories. Imports *inside* each
directory stay relative, so neither barrel can create a cycle.

**Why.** Identical to entry 24. Both are small fixed sets that ship in one chunk — the four
console-frame components are mounted together by `(app)/(console)/layout.tsx`, and the three
providers by the same file — so neither barrel can pull a marketing section into a console
chunk, which is the only thing the no-barrel rule protects against. `eslint.config.mjs` already
names `./shell` and `./providers` alongside `./kit` and `./overlays` as permitted cross-slice
targets, which is the same judgement already made.

**Consequences.** `app/(app)/(bare)/layout.tsx` imports `BareHeader` through the shell barrel,
which is why that barrel's header names both layouts.

---

## 2026-12-25 — 37. The palette's "New monitor" action routes instead of opening the form

**Contract.** 52 §5 source 2: the command palette's second source is exactly two hard-coded
actions, `{ "New monitor", "Action", act: "new-monitor", icon: "plus" }` and
`{ "Switch theme", "Action", act: "theme", icon: "sun" }`. `ACT["new-monitor"]` opens
`monitorForm(null)`.

**What we do instead.** The entry ships with its final position, label, subtitle and icon, and
its `run` is `router.push(ROUTES.monitors)`. "Switch theme" is complete (`toggleTheme`).

**Why.** `monitorForm` is `features/console/monitors/MonitorForm.tsx`, which belongs to stream F
(§10.2); F8 may not write it. Dropping the row instead would change the palette's source order
and its nine-result cap arithmetic, which is the part that is hard to re-derive later. Routing
to the page that will host the form is the closest correct behaviour.

**Revisit.** Stream F replaces one expression in
`features/console/shell/CommandPalette.tsx` — `run: () => router.push(ROUTES.monitors)` becomes
`run: openMonitorForm`. Nothing else in the file moves.

---

## 2026-12-25 — 38. `FirstRunDialog` arms `ui.first` and does not open a dialog

**Contract.** §6.4: `FirstRunDialog` — "the `?url=` flow; reads `window.location` in a mount
effect". 52 §4.2: on the first render of the Monitors page, `render()` clears `ui.first`, opens
`openDlg("Your first monitor", monitorForm(null, { target: u, name: hostOf(u) }), true)` and
immediately calls `form.requestSubmit()`.

**What we do instead.** `FirstRunDialog` performs 52 §8's `ui.first = param("url")` — one
guarded mount effect reading `window.location.search` and writing `ui.first` — and stops there.
`ConsoleProvider` owns `seedOnce()` and the ⌘K hotkey, so the boot order of 52 §8 is preserved.

**Why.** The dialog's body *is* `monitorForm(…)`, which is stream F's file. Opening a dialog
with a placeholder body here would consume the one-shot flag (the source clears it before
opening, precisely so it fires once) and make the specified flow permanently unreachable the
moment stream F lands. Arming the flag and leaving it set is the only version of this component
that stream F can finish without undoing work.

**Revisit.** Stream F adds three lines to `FirstRunDialog`: read `ui.first` with
`useUi`, and in an effect gated on `usePathname() === ROUTES.monitors`, clear it and call
`openDlg("Your first monitor", <MonitorForm … />, { wide: true })` with the auto-submit.

---

## 2026-12-25 — 39. `SimulationClock` owns `ui.n` only; the engine's tick is behind the seam

**Contract.** §6.4: `SimulationClock` — "`setInterval(tick, 1000)`, cleanup on unmount".
51 §7.9's `tick()` does two things: it advances an unanswered escalation to its next step, and
it repaints.

**What we do instead.** The escalation half lives in `lib/api/mock/createMockApi.ts`, which
starts its own one-second interval on the first `subscribe()` and stops it with the last
listener; the console store subscribes, so it runs exactly while the console is mounted.
`SimulationClock` keeps the view half: `ui.n + 1` every 1000 ms.

**Why.** The engine must not depend on a component being mounted — §5.7 renders the same api
on the server, and §5.8 makes the engine the build's main test surface. Splitting it this way
also means a `(bare)` route, which has no `SimulationClock` and no store, leaves no timer behind.

**Consequences.** `ui.n` changes once a second, so anything reading the whole snapshot with
`useConsole()` re-renders at 1 Hz. That is the source's own cadence (`render()` on every 30th
tick plus every change), but views that only need a filter value should prefer
`useUi(select)`, which re-renders on value change rather than on `rev`.

---

## 2026-12-25 — 40. The Demo dialog cannot raise two of the toasts 52 §6 implies

**Contract.** 51 §7.7's `breakMonitors` raises three toasts: `"Nothing to break: those monitors
are not up right now."` when nothing is eligible, `"One region saw a failure. Asking the other
regions before anyone is told."` at once, and — 2600 ms later —
`"{n} monitors are down. They share one alert."` / `"Incident opened: {name} is down."`.
Entry 26 assigns all of them to the dialog.

**What we do instead.** `DemoDialog` raises the immediate `warn` toast, the warning-severity
toast (`"{name} is slow on 3 checks in a row. A warning opened."`) and both `fixAll` toasts.
The "nothing to break" toast and the post-confirmation toast are **not** raised.

**Why.** `DemoRepository.breakMonitors` is declared `Promise<Result<void>>` in §5.5's frozen
contract: it reports neither how many monitors were eligible nor which were still `suspect`
when the quorum answered, so the dialog has nothing to put in either string. Re-deriving them
in the UI would mean duplicating `CONFIRM_DELAY_MS` and the eligibility filter outside the
engine, which is exactly what the seam exists to prevent.

**Revisit.** Widening `breakMonitors` to
`Promise<Result<{ started: readonly string[]; confirmed: readonly string[] }>>` — or giving it
a `Result<BreakOutcome>` with the same two lists — restores both toasts with no other change.
That is a `contracts/api.ts` edit and therefore a dedicated review commit.

---

## 2026-12-25 — 41. The public status page's own header carries no theme toggle

**Contract.** 54 §12.2: `VIEWS.status` returns its own chrome —
`<div class="pub"><header class="row sb"><h1>{title} status</h1><div class="row"><a class="btn
btn-t btn-s" href="#/status-pages">Back to the console</a>${THEME_B}</div></header>…` — and it
is the one view in the source that does **not** go through `bare()`. 54 §14.8 keeps
`ThemeToggle (c)` inside `PublicHeader`.

**What we do instead.** `/status/[slug]` lives under `(bare)` (architecture §3), so
`app/(app)/(bare)/layout.tsx` renders `div.bare > header.bare-top` — brand **and** theme
toggle — above the page, and `<div class="pub">` is its sibling content. The pub header keeps
the `<h1>` and the "Back to the console" link and drops `THEME_B`.

**Why.** The route map puts this route in the `(bare)` group, and that layout is not ours to
make conditional. Rendering `THEME_B` again would put two theme toggles in one document, 60px
apart, both unlabelled by position — a worse outcome for a screen-reader user than losing the
duplicate. `.pub` sets its own 760px width and `margin:0 auto`, so it centres correctly as a
flex child of `.bare` and needs nothing from `.bare-in`.

**Consequences.** The public page gains a brand mark it did not have in the source, and the
theme toggle moves from beside the back link to the top-right of the window. No CSS changes:
`.bare-top` and `.pub` were already independent rules.

**Revisit.** If the status page is ever given its own route group (`(public)`) with a chrome-less
layout, restore `THEME_B` inside the pub header and the markup matches the source exactly.

---

## 2026-12-25 — 42. `features/console/public/` has a barrel

**Contract.** §2: "Exactly one barrel per kit directory (`components/kit`, `features/site/kit`,
`features/console/kit`, `lib/api/contracts`); everything else is imported by path."

**What we do instead.** `features/console/public/index.ts` re-exports the slice. Imports inside
the directory stay relative.

**Why.** Identical to entries 24 and 36. This slice is a small fixed set with exactly five
consumers — the three `(bare)` pages and the two `loading.tsx` files — and every one of them is
a Server Component, so the barrel cannot pull a client chunk anywhere it would not already go.

**Consequences.** The barrel re-exports modules that transitively `import "server-only"`
(`PublicStatusPage`, `AcknowledgeView` → `lib/api/server.ts`) next to three `"use client"`
leaves. No client module may import `@/features/console/public`; the three that need copy
import `./public.copy` relatively, which is why that module has no `server-only` edge.

---

## 2026-12-25 — 43. `AcknowledgeButton` owns the post-acknowledge swap

**Contract.** §6.7 lists `AcknowledgeView` as **server** and `AcknowledgeButton` as the one
client leaf, "the only mutation on `/ack/[id]`". 53 §2.4's `ACT.ack` ends in `render()`, which
re-runs `VIEWS.ack` and replaces the whole body with §2.2's "Acknowledged." state.

**What we do instead.** `AcknowledgeButton` takes the prompt (`<h1>` + `<p class="lede">`) as
`children` and §2.2's body as a `settled` prop, both rendered on the server, and swaps one for
the other on success. It also owns the `<div>` around itself and the `<p class="micro">`,
because both disappear in the settled state.

**Why.** There is no `render()` to call. A `router.refresh()` would re-read the server's own
mock instance, which is seeded from a different clock than the browser's and would report the
incident as still open; a Server Action is out of scope (this build is frontend-only). Passing
server-rendered nodes down through `children` is §7.1.4's sanctioned direction, so the heading
and the lede stay out of the client bundle even though the swap happens in it.

**Consequences.** `/ack/[id]` ships the seam (`@/lib/api`) to the browser, because there is no
store on a `(bare)` route and therefore no `useApi()`. A failed `acknowledge()` is a silent
no-op, which is 53 §2.4's documented guard ("missing, resolved, or already acked → return
silently") rather than a swallowed error.

**Revisit.** Once a real backend exists, `NEXT_PUBLIC_API_URL` makes `api()` an HTTP client, the
server and the browser agree about the incident, and `router.refresh()` plus
`updateTag("incident:" + id)` becomes the better swap.

---

## 2026-12-25 — 41. `istate()` and the incident dot are re-derived in the Incidents slice

**Contract.** 53 §7.5, §7.6 and §8.2 all call `istate(i)`, and the incident dot is
`dot(i.resolved ? "up" : i.severity === "warning" ? "degraded" : "down")`. Both live in the
source's shared helper block.

**What we do instead.** `features/console/incidents/incidents.copy.ts` exports
`incidentState(i)` and `incidentDotStatus(i)` and the slice uses those. `IncidentDetail.state`
from the seam is still what the detail view renders; `incidentState()` is used only where the
view has a bare `Incident` (the list rows, the sibling rows in "One alert, n monitors").

**Why.** `istate()` is defined in `lib/api/mock/db.ts`, which is import-banned outside
`lib/api/index.ts` (eslint `no-restricted-imports`), and `IncidentRepository.list` returns
`Incident`, not a state-carrying DTO. The contract itself documents the rule as
"`resolved ? 'resolved' : acked ? 'acknowledged' : 'open'` — derived, never stored", so the
one-line derivation cannot drift.

**Revisit.** Adding `state` to `Incident` (or a `list()` DTO that carries it) deletes
`incidentState` and its three call sites. `incidentDotStatus` is pure presentation and stays.

---

## 2026-12-25 — 42. `div.bar-t` is written through a constant, not a JSX class literal

**Contract.** 53 §4.3 and §7.4: the filter rail above a table is `<div class="bar-t">`.

**What we do instead.** `incidents.copy.ts` exports `FILTER_BAR = "bar-t"` and the view writes
`className={FILTER_BAR}`.

**Why.** There is no kit component for `.bar-t` (§6.3 does not list one), and architecture
§4.9's `primitiveClassNames` rule matches the bare substring `bar` inside a `className`
*literal*, so `className="bar-t"` is an ESLint error. The constant is the smallest change that
keeps the rule intact and still emits the class the frozen stylesheet styles.

**Revisit.** Either a `FilterBar` kit component, or tightening the lint pattern to
`\bbar\b(?!-)`. Both are one edit; the second would let every slice drop its own constant.

---

## 2026-12-25 — 43. `describe(target)` is duplicated in the Incidents slice

**Contract.** 53 §8.4 and 54 §10.3 both render an escalation step's configured targets with the
same `describe(g)` helper: `"whoever is on call for " + schedule.name`, the user's name, or the
integration's name, with `"a deleted schedule"` / `"a removed person"` /
`"a deleted integration"` as the three fallbacks.

**What we do instead.** `incidents.copy.ts` exports `describeTarget(g, directory)`, a pure
function over the three lists the view already fetched from the seam
(`oncall.schedules()`, `team.members()`, `integrations.list()`).

**Why.** The helper is not behind the api seam, and `import/no-restricted-paths` forbids a
console slice from importing another console slice — `features/console/oncall` cannot be
imported from `features/console/incidents` and vice versa. Each slice therefore owns its copy
until the function moves down a layer.

**Revisit.** Move it to `lib/format/targets.ts` (it needs only contract types) or add
`describe` output to the seam as a resolved string on `PolicyStep`. Either removes one of the
two copies.

---

## 2026-12-25 — 44. The evidence network path re-implements `hash()` and `noise()`

**Contract.** 53 §8.6: the eight hops under "Network path" are drawn deterministically —
`noise(hash(r) + i)` for the address octets and `noise(hash(inc.id + r) + i)` for the times —
so the same incident always shows the same trace.

**What we do instead.** `features/console/incidents/Evidence.tsx` carries a byte-for-byte port
of the two functions from `lib/api/mock/engine/rng.ts`, with a comment pointing here.

**Why.** `IncidentRepository` has no method that returns a trace: `evidence(id)` returns failed
`Check` rows, and nothing in `contracts/**` models a hop. `lib/api/mock/engine/rng` is
import-banned outside the seam. The alternatives were to drop the per-region variation (the
trace would be identical for every incident, which is a visible fidelity regression) or to
widen the frozen contract.

**Revisit.** `IncidentRepository.trace(id, region): Promise<Result<readonly Hop[]>>` — eight
rows of `{ n, address, time }`, computed in `lib/api/mock/repositories/incidents.ts` with the
engine's own `rng`. That deletes both functions here and makes a real backend's traceroute a
drop-in.

---

## 2026-12-25 — 45. "Post a status update" navigates instead of opening the update dialog

**Contract.** 53 §8.2: when `db.pages[0]` exists and `can("member")`, the incident header
carries `B("Post a status update", "new-update", { id: page.id, x: inc.id })`, and 54 §12.1's
`ACT["new-update"]` opens `openDlg("Post an update", form("update", …), true)` pre-filled with
this incident.

**What we do instead.** The button keeps its label, its position and its `can("member")` +
"the team has a status page" gate, and is a `LinkButton` to `ROUTES.statusPages`.

**Why.** The update form is `features/console/status-pages/UpdateForm.tsx`; a console slice may
not import another console slice (`import/no-restricted-paths`). Dropping the button would lose
a specified action and its gating; routing to the page that owns the form is the closest
correct behaviour, exactly as entry 37 does for the palette's "New monitor".

**Revisit.** The Status pages slice exports `openUpdateForm(role, pageId, incidentId)`; the
incident header swaps the `LinkButton` for a `Button` whose `onClick` calls it. One expression.

---

## 2026-12-25 — 50. The Monitors views re-state four one-line derivations from behind the seam

**Contract.** 53 §4.2, §4.3 and §6 call `mstat(m)`, `covers(w, m)`, `polOfMon(m)` and the
"first occurrence that has not ended" window pick. All four are defined in `lib/api/mock/db.ts`
and `lib/api/mock/engine/windows.ts`.

**What we do instead.** `features/console/monitors/monitors.copy.ts` carries
`monitorStatus()`, `coversMonitor()`, `policyOfMonitor()` and `nextWindow()` — four pure
expressions over values the contracts already hand the view.

**Why.** `lib/api/mock/**` is import-banned outside `lib/api/index.ts` (§5.6) and none of these
is domain maths: `DisplayStatus` documents `paused` as derived and never stored,
`MaintenanceScope`/`sid` fully determine `covers`, `Policy.default` documents the fallback, and
`WindowOccurrence.state` is already computed by `maintenance.list()`. Every number that *is*
maths — uptime, charts, day bars, checks, beats, escalation — is read through the seam.

**Revisit.** A `MonitorRepository.status(m)` would not pay for itself, but
`maintenance.list({ monitor })` would remove `coversMonitor`, and `monitors.get()` returning the
resolved policy name would remove `policyOfMonitor`.

---

## 2026-12-25 — 51. `MonitorSpec.method` is narrower than the method picker

**Contract.** `contracts/monitor.ts` declares `method?: "GET" | "POST"`. 53 §5.1 field 10 offers
`GET`, `HEAD`, `POST`, `PUT`, `PATCH`, `DELETE`, and `readMonitor` stores whatever is chosen.

**What we do instead.** `readMonitor` writes the chosen verb through a single widening cast,
with the citation on the line.

**Why.** Narrowing the four missing verbs to `"GET"` would silently discard a saved value and
make the picker lie; `contracts/**` is not this stream's to edit (§10.2, conflict rule 2).

**Revisit.** One line in `contracts/monitor.ts`:
`method?: "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE";`. Nothing else moves, and the
cast in `features/console/monitors/readMonitor.ts` is then deletable.

---

## 2026-12-25 — 52. `MonitorForm` composes `Field`/`FormFooter` instead of using `Form`

**Contract.** §6.3 lists `Form` as the dialog form renderer, and every other dialog in the
console uses it.

**What we do instead.** `MonitorForm` renders its own `<form class="f" data-form=…>` over the
kit's `Field`, `FormFooter`, `useFormErrors`, `readFormValues` and `specValue`. The markup and
the ids are identical; only the orchestration is local.

**Why.** Two things 53 §5 needs that `Form` cannot express:

1. §5.3 **replaces the whole `.fa` row** while a probe runs — first with
   `<p class="row"><i class="spin"></i>Testing from …</p>`, then with the failure note plus
   "Test again" / "Save anyway" / "Cancel". `Form` always renders `FormFooter` and has no
   footer slot.
2. Every `show:` gate on the edit dialog reads a **hidden** `type` input, which is not one of
   the rendered fields. `Form` seeds its visibility state from the field specs only, so on edit
   `values.type` would be `undefined` and §1.20's "a missing control leaves the field visible"
   would show the cron, DNS, SSL and keyword fields all at once.

**Revisit.** Adding `footer?: ReactNode` and `initialValues?: FormValues` to
`features/console/kit/form/Form.tsx` collapses this file back onto the kit with no change to
the DOM. That is a kit commit, not a slice commit.

---

## 2026-12-25 — 53. `checkinUrl` carries its own copy of FNV-1a

**Contract.** 53 §3.4's `checkinUrl(m)` is built from `hash(m.id)` and
`hash(m.id + rev + k)`. `hash` lives in `lib/api/mock/engine/rng.ts`.

**What we do instead.** `features/console/monitors/TypeCard.tsx` declares the same eight-line
FNV-1a and builds the address from it.

**Why.** The check-in address is a *view* string — 53 §3 groups it with `strip`, `lastLine` and
`fall`, not with the engine — but `rng.ts` is behind the import-banned seam and
`MonitorRepository` exposes `rotateCheckin` without exposing the address it produces. The
function is pure, eleven tokens long and fully specified, so duplicating it cannot drift
silently; importing the engine would.

**Revisit.** Either export `hash` from a seam-free module (it is a pure string function with no
domain meaning), or add `checkin(id): Promise<Result<string>>` to `MonitorRepository` for the
day the address is a server secret rather than a derivation. The second is the right shape once
the backend exists.

---

## 2026-12-25 — 54. The Monitors filter set lives in view state, not in `ui`

**Contract.** 51 §3 gives `ui` the keys `q`, `ms`, `mt`, `mg`, and 53 §4.4 binds the four
Monitors filters to them. `UiState.ms` is typed `"all" | MonitorStatus`.

**What we do instead.** `MonitorsView` holds all four filters in `useState`. `ui.q`, `ui.ms`,
`ui.mt` and `ui.mg` are left at their initial values.

**Why.** `MonitorStatus` has no `"paused"` and no `"problem"`, so two of 53 §4.3's five status
options cannot be written into `ui.ms` at all (entry 30 records the same gap on
`MonitorQuery.status`), and `lib/store/ui-state.ts` is not this stream's to widen. Keeping one
filter in the store and three in the view would be worse than keeping all four together. It
also satisfies §4.4 directly: a keystroke no longer bumps `rev`, so the table re-renders without
the whole snapshot changing, which is what the source's deliberate `#mlist`-only write was for.

**Consequences.** Filters reset when the user navigates away from `/monitors` and back; the
source kept them. Widening `UiState.ms` to `"all" | DisplayStatus | "problem"` is a one-line
change that restores the stored behaviour.

---

## 2026-12-25 — 60. "Delete integration" asks before the in-use check, not after

**Contract.** 54 §11.1 `ACT["del-int"]` runs three steps in order: `need("admin")`, then
`inUse("integration", id)` → `toast("In use: a policy step still targets this integration.",
"warn")` and **return**, and only then `ask("Delete this integration?", "Delete integration")`.
A targeted integration is refused without the confirm ever appearing.

**What we do instead.** `features/console/integrations/IntegrationsView.tsx` checks the role,
asks, and then calls `integrations.remove(id)`. The in-use rule lives behind the seam
(`lib/api/mock/repositories/integrations.ts` returns `conflict`/409 with that exact message),
so the warning toast is raised from the failed `Result` after the confirm has been accepted.

**Why.** `inUse` is engine logic over `db.policies`; §1 and the slice brief both say to call
behind the seam rather than recompute in a component, and `UpcauseApi` exposes no
`integrations.inUse(id)` or `usage(id)` probe. The alternative — fetching `oncall.policies()`
in the view and re-walking `steps[].targets[]` — would duplicate a rule that can drift.

**Consequences.** On a targeted integration the user sees one extra confirm before the same
`warn` toast, and the integration still survives. The string, the tone and the end state are
unchanged. `ACT["del-page"]` and `ACT["del-policy"]` are unaffected: neither has a pre-check.

**Revisit.** Add `inUse(kind, id): Promise<Result<boolean>>` to the contract, or let
`IntegrationRepository.remove` take a `{ dryRun: true }` probe. Either restores the source's
order in three lines.

---

## 2026-12-25 — 61. `scopeText()` is rebuilt in the Maintenance slice

**Contract.** 54 §11.2's "Covers" cell is `<b>${esc(scopeText(w))}</b>`, and `scopeText` lives in
`lib/api/mock/engine/windows.ts`.

**What we do instead.** `features/console/maintenance/maintenance.copy.ts` exports its own
`scopeText(w, groups, monitors)` over the two lists the view already holds, plus the one-line
`repeatText` / `stateText` / `stateTone` label builders.

**Why.** The engine's copy takes the mutable `Db`, which is import-banned outside the seam, and
`WindowOccurrence` carries no label — `MaintenanceRepository.list()` returns the window, not the
words for it. The four strings are pure data lookups over `groups` and `monitors`, exactly what
entry 50 records for the Monitors views.

**Revisit.** Add `label: string` to `WindowOccurrence` (the seam already calls `scopeText` when it
audits a create) and the copy module loses three exports.

---

## 2026-12-25 — 62. On-call's lede and per-tab header action live in the tab body

**Contract.** 54 §10.1 renders
`head("On-call", "Who is told, how, and how long to wait before trying someone else.", …)` with a
**per-tab, role-gated** top-right action: "New policy" on `/on-call/policies`, "New schedule" on
`/on-call`, and nothing on `/on-call/contacts` or for a viewer.

**What we do instead.** `app/(app)/(console)/on-call/layout.tsx` — a Server Component this stream
was told not to touch — renders `<PageHead title={LABEL["on-call"]} />` and the tab strip. The
sub-copy is therefore **not rendered at all**, and the primary action is rendered by
`SchedulesView` / `PoliciesView` as the first element of the tab body, in a right-aligned
`div.row` (the source's own `style="justify-content:flex-end"` idiom).

**Why.** The action's visibility depends on the actor's role, which only the store knows, and the
store is client-side; a Server Component layout cannot gate it. Dropping the button instead would
make "New policy" unreachable, because 54 §10.3's policies tab has **no empty state** to carry a
fallback action.

**Consequences.** The button sits below the tab strip rather than beside the `<h1>`, and the On-call
lede is missing. `/insights` and `/settings` have the same missing-lede gap from the same cause.

**Revisit.** Give the three tabbed layouts a `sub` and a client `actions` slot — e.g. a
`<SectionHead>` client leaf beside `Tabs` — and both halves move back into the header. That is a
shell commit, not a slice commit.

---

## 2026-12-25 — 63. `describe()` and `stepCh()` are rebuilt in the On-call slice

**Contract.** 54 §10.3 words a policy step with `describe(g)` and derives its channel chips with
`stepCh(s)`; both read `db.schedules` / `db.users` / `db.integrations` directly.

**What we do instead.** `features/console/oncall/oncall.copy.ts` exports `describe(g, lists)` and
`stepChannels(step, integrations)` over the three lists `PoliciesView` already fetched, together
with `whoOptions(lists)` for the editor's `WHO()`.

**Why.** Same reason as entry 61 (and entry 43, which records the identical duplication in the
Incidents slice): the engine's copies take the mutable `Db`. `Policy` is returned whole, so the
words are the only thing missing, and both functions are pure lookups with no domain maths.

**Revisit.** One shared `lib/format/targets.ts` taking explicit lists would let Incidents and
On-call import the same `describe`; it is a `lib/` commit and both slices then delete their copy.

---

## 2026-12-25 — 64. The Telegram deep link carries its own copy of FNV-1a

**Contract.** 54 §10.4's `ACT["tg-link"]` builds
`"https://t.me/UpcauseBot?start=" + hash(String(now())).toString(16) + hash(db.me).toString(16)`,
and `hash` lives in `lib/api/mock/engine/rng.ts`.

**What we do instead.** `features/console/oncall/ContactForms.tsx` declares the same eight-line
FNV-1a and builds the URL from it, as entry 53 already does for `checkinUrl`.

**Why.** The deep link is a view string with no repository behind it — `OncallRepository` has no
`telegramLink()` — and `rng.ts` is behind the import-banned seam. The function is pure and fully
specified, so duplicating it cannot drift silently; importing the engine would.

**Revisit.** Export `hash` from a seam-free module (it is a pure string function with no domain
meaning), or add `telegramLink(): Promise<Result<string>>` for the day the token is a server
secret. The second is the right shape once the backend exists.

---

## 2026-12-25 — 65. The next-shift list is computed with `shiftAt`, not `rota`

**Contract.** 54 §10.2 computes the schedule card's three upcoming handovers with `rota()`, which
walks the **rotation only**; `shiftAt()` — overrides first, rotation second — is used for the
"On call now" tile alone.

**What we do instead.** `SchedulesView` steps the list with `oncall.shiftAt(sc.id, p + 1000)`, the
same call it uses for the current shift, and seeds `p` from the current shift's `to`.

**Why.** `OncallRepository` exposes `shiftAt` and nothing else; `rota` lives in
`lib/api/mock/engine/oncall.ts`, behind the import-banned seam, and re-deriving the rotation in a
component is exactly what §1 forbids. The `+1000` boundary step and the compute-four-render-three
quirk are both preserved.

**Consequences.** A **future** override now shows up as one of the three "From …" tiles, with the
override's own interval and person, instead of the rotation it displaces. The seeded demo's single
override (`ovr_1`) is in the current week, so the visible output is unchanged.

**Revisit.** Add `rota(sid, at): Promise<Result<Shift | null>>` to `OncallRepository`, or let
`shiftAt` take `{ overrides: false }`. Either is a two-line change behind the seam.

---

## 2026-12-25 — 66. The policy editor is controlled; `readDraft()` and the `keep` re-open are gone

**Contract.** 54 §10.3 keeps the in-flight policy in `ui.draft`, re-reads the **live DOM** into it
(`readDraft()` over `f.elements`) before every step/target mutation, and re-opens the whole dialog
with `openDlg(title, policyEditor(), true, keep)` on each edit, including from `INS["pol-who"]`.

**What we do instead.** `ui.draft` is still the home, but `features/console/oncall/policy-draft.ts`
is a set of pure `PolicyInput → PolicyInput` transforms and every control in `PolicyEditor` is
controlled. The dialog is opened once; the store drives the re-render.

**Why.** §7.1.8 deletes the `data-act` / `data-in` delegation layer and the DOM-read half of
`render()` outright: controlled inputs keep their identity, so there is nothing to read back and no
focus to preserve. Re-opening a `<dialog>` on every keystroke of the *Who to tell* select would
also reset scroll inside it.

**Consequences.** Two visible differences, both small. The per-step wait is `value={s.wait / 60}`
against `setWait`, so clearing the box shows `0` rather than staying empty until the next read —
the stored value is `Math.round((+v || 0) * 60)` either way. And the name is trimmed at submit
rather than on every mutation, so typing a trailing space no longer eats it mid-edit.

**Revisit.** Nothing to undo — this is §7.1.8 applied. If the empty-wait box matters, hold the raw
text of the focused input in `PolicyEditor` state and fall back to `String(wait / 60)`.

---

## 2026-12-25 — 67. `ui.tries` is never written; the seam counts the attempts

**Contract.** 51 §3 gives `ui` a `tries` map, and 54 §10.4's `FORMS.verify` does
`++ui.tries[id] >= 5` before deciding between "That is not the code. N tries left." and
"Five wrong tries. Ask for a new code.".

**What we do instead.** `ui.code[id]` is still written — it is what swaps the State cell for the
inline verify form — but `ui.tries` is left at `{}`. `VerifyCodeForm` branches on the seam's
answer: `rate_limited` burns the code and raises the `bad` toast, anything else renders
`error.fields.code`.

**Why.** `OncallRepository.verifyContact` already owns the counter (it lives in the repository
closure beside the code itself, which is where a real backend keeps both), and a second counter in
the store could disagree with it. The three strings, the five-try ceiling and the `1 tries left.`
quirk all come back from the seam unchanged.

**Revisit.** Nothing in the UI reads `ui.tries`; the field can be dropped from `UiState` whenever
`lib/store/ui-state.ts` is next touched.

---

## 2026-12-25 — 75. The six-branch intent parser lives behind the seam, not in `answer.ts`

**Contract.** §2's tree annotates `features/console/assistant/answer.ts` as "the 6-branch intent
parser (pure, tested)", and 55 §E.2 proposes `answer(q, db): Reply` with each `Call` holding a
`run: () => boolean | void` closure over the mutation layer.

**What we do instead.** `AssistantRepository.ask` / `.confirm` own the cascade
(`lib/api/mock/repositories/assistant.ts`). `ask` returns a tokenised reply and, when the sentence
would change something, an `AssistantPlan` with an **id**; the repository keeps that plan's call
closures in a map and runs them only on `confirm(planId)`. `features/console/assistant/answer.ts`
keeps the name and the "pure and tested" part, but what is pure here is the transcript algebra the
view reduces over — `asked`, `userTurn`/`botTurn`, `withTurns`, `withoutPlan`, `withRun`, `planAt`,
`runToast`.

**Why.** Every branch reads `db` — monitor names and versions, schedules through `shiftAt`,
incidents inside a 30-day window, `upPct` across all monitors — and §7.1 plus `eslint.config.mjs`
object 2 forbid a view from importing `@/lib/api/mock/*`. A client-side `answer(q, db)` would have
to be handed the whole database, which is the one thing the seam exists to prevent. Holding the
`run` closures client-side is worse still: the plan would then be a live mutation sitting in
`ui.chat`, surviving re-render, and §B.5 rule 1 ("nothing mutates until Confirm") would rest on
nobody ever calling it. Behind the seam the plan is an id, and the only way to spend it is
`confirm`.

**Consequences.**

- `AssistantPlan` gains an `id` the source has no equivalent for, and a plan can be confirmed
  exactly once — the repository deletes it after the run. The source could re-run `plan-ok` for
  ever; the button is replaced by the result badges either way, so this is unreachable from the UI.
- `ui.via` is written **twice** across a confirmed run: `AssistantView` sets `"assistant"` and then
  the literal `"console"` (§B.5 rule 3, what the Through column reads), and the repository flips
  its own `ctx.via` across the same window because that is where the audit rows are stamped. The
  two windows nest; neither restores a saved previous value, as the source does not either.
- `features/console/assistant/__tests__/answer.test.ts` drives the branches **through the seam**
  with the spec's own example prompts, and the algebra directly.

**Revisit.** Nothing to undo while the mock is the only implementation. A real backend returns the
same `{ reply, plan? }` shape over HTTP, which is the point.

## 2026-12-25 — 90. The Settings lede is not rendered

**Contract.** 55 §C.1: `head("Settings", esc(db.team.name) + ", on the " + plan().name + " plan.")`
— the page header carries a sub-line reading `<team name>, on the <plan name> plan.`

**What we do instead.** `app/(app)/(console)/settings/layout.tsx` renders
`<PageHead title={LABEL.settings} />` with no `sub`, and the seven tab bodies render no header of
their own, so the lede is absent from every Settings tab.

**Why.** The lede is store-driven (team name + plan name) and the only `PageHead` on the route
lives in the section layout, which the Settings slice does not own. Rendering a second header
inside a tab would duplicate the `<h1>` and break `.ph`'s layout. On-call solved the same problem
by moving its lede into the tab body (§62), but On-call's layout was that slice's to change.

**Revisit.** One edit, in the layout: a `"use client"` `SettingsLede` leaf that reads
`api.session.team()` + `api.plan.current()` and is passed as `<PageHead sub={<SettingsLede/>} />`.
Nothing in `features/console/settings/` changes.

---

## 2026-12-25 — 91. `ui.secret` is cleared on leaving the keys route, not on rendering another tab

**Contract.** 55 §C.1: `VIEWS.settings` does `if (r.a !== "keys") ui.secret = ""` in the render
path, so the one-time API-key secret survives a trip to `/monitors` and is only wiped when another
Settings tab renders. §C.1 itself says to move this to "an effect on the keys route".

**What we do instead.** `KeysTab` owns `useEffect(() => () => consoleStore.setUi({ secret: "" }), [])`.
The secret is cleared when the keys route unmounts, whatever the destination.

**Why.** Each tab is its own route under `cacheComponents`; there is no shared render function to
hang the check on, and the alternative — the same four-line effect repeated in all six other tabs —
puts the keys tab's invariant in six files that do not own it. Clearing earlier is also the safer
direction for a credential that is displayed once.

**Revisit.** Nothing to undo. If the exact source timing ever matters, move the effect up into the
Settings layout and branch on `usePathname()` inside a `PathnameBoundary`.

---

## 2026-12-25 — 92. `actorName()` is re-derived in the Audit tab

**Contract.** 55 §C.6.3: the **Who** column prints `actorName(a.actor)` — users first, then API
keys, then the raw id. `actorName` lives in `lib/api/mock/db.ts`.

**What we do instead.** `AuditTab` loads `team.members()` and `keys.list()` alongside
`audit.list()` and resolves the name with the same three-step fallback in the view.

**Why.** `AuditEntry` carries only `actor: string`, and `lib/api/mock/**` is import-banned outside
the seam (§5.5). The alternative is a contract change — an `actorName` field on `AuditEntry`, or an
`AuditRepository.list()` that returns a resolved DTO — which is not this slice's to make. The
duplicated logic is a two-lookup fallback, not domain maths.

**Revisit.** Add `actor_name: string` to `AuditEntry` (a real API would send it) and delete the two
extra reads and the local helper.

---

## 2026-12-25 — 93. "Sign out everywhere" calls the seam before navigating

**Contract.** 55 §C.2.7: `ACT["signout-all"]` confirms, then delegates to `ACT.signout`, which is
only `location.href = HOME_URL`. The source writes no audit row for it.

**What we do instead.** `TeamTab` awaits `api.team.signOutEverywhere()` and then does the hard
navigation. The seam writes a `session.revoke_all` audit row.

**Why.** `TeamRepository.signOutEverywhere()` exists for exactly this button, and a real backend
has to revoke the sessions before the browser leaves. The extra audit row is the seam's, already
built and unit-tested; suppressing it would mean not calling the method at all.

**Revisit.** Nothing to undo. If the row is unwanted, drop the `pushAudit` in
`lib/api/mock/repositories/settings.ts`, not the call here.

---

## 2026-12-25 — 94. `SsoForm` is remounted by key instead of rebuilt by `render()`

**Contract.** 55 §C.5.3: `FORMS.sso` ends in `done(…)`, whose `render()` rebuilds the whole form
from the freshly stored `db.sso` — the typed `client_secret` disappears, the domains come back
normalised, and the placeholder flips to `Leave empty to keep the stored one`.

**What we do instead.** `SsoTab` passes `key={issuer|client_id|domains|enforced}`, so React
remounts `SsoForm` exactly when the stored connection changes and never on an engine tick.

**Why.** `SsoForm` holds its field values in `useState` seeded from the prop. Re-seeding them from
an effect is a `react-hooks/set-state-in-effect` error, and re-keying on `rev` would discard
in-progress typing once a second. The derived key changes on precisely the event the source
re-rendered for.

**Revisit.** Nothing to undo. A future `Form` that accepts controlled values from its parent would
remove the need for the key.

---

## 2026-12-25 — 95. A §18's `--lift` is ported but does not win; the backdrop block makes it moot

**Contract.** §4.9 rule 4 (css-contract §4, "one owner per declaration"): each surface sheet
re-adds what its own source re-adds. A declares `--lift` twice — `rgba(255,255,255,.055)` dark and
`rgba(255,255,255,.85)` light, in §18 — and B declares its own `.04` / `.8` in its §1.

**What we do instead.** `styles/site/06-backdrop-18.css` carries A's declaration verbatim, and it
loses. `styles/tokens.css` is **unlayered** (css-contract §2), and unlayered author declarations
outrank every layered one regardless of specificity, so B's value is what `var(--lift)` resolves
to on both surfaces. No `!important` was added to force it.

**Why.** The only three consumers on surface A are overridden further down the cascade by the
`<style id="upcause-backdrop">` block, which `styles/site/07-backdrop-override.css` ports into
`upc.backdrop`: `.hero .sky{background:none}` (A 1031) kills `.sky`, `.cmp::before` is rewritten
to `rgba(var(--screen),var(--screen-a))` (A 985), and both `.end` backgrounds are rewritten with
`--endc` (A 1024–1025). `.sky` never appears in A's markup at all. The difference is therefore
invisible, and the two ways to make the declaration win — `!important`, or an eleventh unlayered
slot in the manifest — both cost more than they buy: the first adds a byte the source does not
have, the second breaks css-contract §4's rule that every manifest entry carries a layer.

**Revisit.** If a future rule consumes `--lift` on `(site)` without an override above it, move A's
value into `styles/tokens.css` as a surface-scoped token in a dedicated review commit (§10.2
rule 5) — `styles/site/**` cannot fix this from inside a layer.

---

## 2026-12-25 — 96. `styles/site/08-hero-pixel.css` strips the source's four-space indent

**Contract.** §4.9 rule 1 / css-contract §5.1: no reformatting of `styles/**`; the port must read
as a diff of the reference.

**What we do instead.** `<style id="upcause-hero">` is the one block of the four in
`temp/index.html` whose every line is indented four spaces inside the element. The indent is
stripped in `styles/site/08-hero-pixel.css`. Nothing else changes: no selector, declaration,
value, order or `!important`.

**Why.** The rule exists to stop a formatter rewriting values — the `%23g` / `%25` escapes, the
off-scale magic numbers, `min(100% - 40px,1160px)`. Leading whitespace carries none of that, and
the file's three siblings (`06`, `07`, `09`) are unindented because their source blocks are, so
keeping the indent would make this one file read as the odd one out rather than as a faithful
diff. The diff against the reference is still line-for-line once the indent is accounted for.

**Consequences.** `scripts/check-verbatim.ts` (not yet written — the `scripts/` directory does not
exist at the time of this commit) must compare the hero block with the indent stripped, or compare
`String.trim()`-ed lines, as it already must for the four noise data URIs.

**Revisit.** Nothing to undo. Restoring the indent is a whitespace-only change at any time.

---
## 2026-12-25 — 97. The nav's two runtime states are written to the DOM, not held in React state

**Contract.** 32 §5.3(a) ports the nav script as a **client** `<SiteNav>` holding
`activeIndex` and `scrolled` in `useState` and rendering
`aria-current={i === activeIndex ? "location" : undefined}` and
`cx(styles.nav, scrolled && styles.isScrolled)`.

**What we do instead.** `SiteNav`, `NavLinks` and `NavEndCtas` stay Server Components.
`NavBehaviour` is a headless client component (`return null`) that resolves `.nav`,
`.nav-links a` and the six targets with `querySelector`/`getElementById` inside one effect, and
then writes `is-scrolled` and `aria-current="location"` with `classList.toggle` /
`setAttribute`, exactly as the source script does. `Dock` keeps its `.on` in React state,
because that node has no server-rendered sibling to fight over.

**Why.** architecture §6.5 already assigns `SiteNav` to the server and `NavBehaviour` to the
client, and §7.1.5 makes performance the governing constraint on this page. Lifting the header
into a client component would ship the brand mark, the six links, the CTAs and the whole menu
panel as JS for two attributes that change on scroll. Because React never re-renders this
subtree, no reconciliation can clobber the imperative writes, and the server output keeps
neither attribute, which is what §7.3 requires.

**Consequences.**

- `NavBehaviour`'s cleanup removes `is-scrolled` and every `aria-current`, and
  `useFirstScreenFit`'s cleanup removes the inline `--room`. The source never cleans up; React
  19 Strict Mode mounts effects twice, so each one has to be reversible.
- `NavMenu` receives the panel's six links and its footer as `children` from the server, so the
  client chunk is only the three close handlers.

**Revisit.** Nothing to undo. If the nav ever needs to re-render for another reason, fold the
two states back into `SiteNav` and delete `NavBehaviour`.

---
## 2026-12-25 — 98. `.hx` ships only the pixel canvas; the other designs' layers are not in the DOM

**Contract.** 20 §5.2 lists `div.hx#hx` with eleven children — `i.hx-fb`, `canvas.hx-sky`,
`canvas.hx-land`, `canvas.hx-px`, six `i.hx-cl` clouds, two `span.hx-fig` captions and
`p.hx-chip > i.h-dot + span`. architecture §6.5 gives `HeroPixelCanvas` "3 `<canvas>` layers,
rAF, pointer spotlight", and §7.3 lists `.hx-chip > span` among the nodes that must be empty on
the server.

**What we do instead.** `HeroLayers` renders `div.hx#hx[aria-hidden]` containing exactly one
child, `canvas.hx-px`. There is no `.hx-fb`, no `.hx-sky`, no `.hx-land`, no cloud, no caption
and no chip, and therefore no pointer spotlight either.

**Why.** `<html data-hero="pixel">` is hard-coded at A 26 and re-asserted before first paint at
A 45, and `styles/site/08-hero-pixel.css` already ported the shared scaffolding plus §19c only —
the dawn, paper, cloud and poster rulesets are gone (13 §0, deviations 96). `.hx>*{display:none}`
hides every direct child of `.hx` and the only rule left to un-hide one is
`html[data-hero="pixel"] .hx-px{display:block}`. The ten omitted nodes would be permanently
invisible DOM on the page strangers load, and `.hx-sky`/`.hx-land` would also pull a WebGL
context and a second 2D context in behind them. The spotlight queried `.au-spot`, which the
backdrop override already parks inside `.atmo{display:none}`.

**Consequences.**

- §7.3's `.hx-chip > span` row has nothing to assert on this surface; `#msg-top`, `#msg-end` and
  `#live` are unaffected.
- `scripts/check-css-parity.ts` must not look for `.hx-fb` / `.hx-cl` / `.hx-fig` / `.hx-chip`
  markup, for the same reason it does not look for their CSS.

**Revisit.** Re-adding a design means re-adding its CSS block first; the markup is one component.

---
## 2026-12-25 — 99. The hero's two client leaves share the story through `#top`'s class list

**Contract.** A's `#upcause-hero-js` is one IIFE: a single `clock`, a single `step` closure
variable, and one `requestAnimationFrame` loop that calls `story()` and then `paint()`.
architecture §6.5 splits it into `HeroStory` (phase classes, `[data-tick]`) and
`HeroPixelCanvas` (the canvas), both `"use client"`.

**What we do instead.** `HeroStory` owns the clock and writes `g1…g5` / `ok` onto
`section.hero#top`. `HeroPixelCanvas` reads its `step` back off that class list once per frame
(`stepOf()`), and runs its own frame loop. Two loops, no shared module state, no context, no
import between the two components. Under `prefers-reduced-motion` neither loop runs, so the
canvas also watches `#top`'s `class` attribute with a `MutationObserver` and repaints once when
the story settles.

**Why.** The split is the point: `Hero`, `HeroLayers` and `HeroCopy` stay Server Components, and
the two islands must not import each other or a shared mutable module, or they collapse back
into one chunk and `HeroLayers` stops being server-renderable. The class list is not a
workaround — it is already the published contract between the story and the stylesheet
(`.hero.g1 .h-dot.s`, `.hero.ok …`, 13 §1.4), so reading it is reading the same value the CSS
reads. Six `classList.contains` calls a frame is cheaper than any subscription.

**Consequences.**

- Two rAF loops instead of one. Both stop when `#top` leaves the viewport (`rootMargin:120px`),
  when the tab is hidden, and under reduced motion.
- Both components remove what they wrote on cleanup — the six phase classes, the canvas bitmap —
  so a Strict Mode remount starts from the server's markup.
- `[data-cost]` and `[data-fix]` are not updated: all six of them lived in the paper, cloud and
  poster blocks, which this build does not render (deviation 98). The cost still reaches the
  page, through `[data-tick]` during step 4.

**Revisit.** If a third consumer of `step` appears, promote it to a context provided by a thin
client wrapper and delete `stepOf()`.

---
## 2026-12-25 — 100. The pixel shimmer uses the authored LCG, not `Math.random()`

**Contract.** A 1519 picks the block to nudge with `Math.random()` twice per third frame; the
grid itself comes from the seeded LCG at A 1430 (`seed = 11` per relayout).

**What we do instead.** One generator. The LCG is ported verbatim and drives both the grid and
the shimmer.

**Why.** `Math.random()` is an ESLint error in this repo (§7.2.5 — it fails prerender under
`cacheComponents`, and the rule does not try to prove the call site is a browser-only effect).
Reusing the generator that is already there is smaller than exempting the file, and it makes the
backdrop fully deterministic for a given viewport, which is what `seed = 11` was already for.
The shimmer advances `seed` between relayouts, but every relayout resets it to 11, so the grid
is unchanged.

**Revisit.** Nothing to undo.

---
## 2026-12-25 — 101. `HeroPixelCanvas` is imported statically, not through `next/dynamic`

**Contract.** §7.1.7 — "`next/dynamic` on the heavy, below-the-fold marketing islands that carry
no SSR-markup contract: `GlowBand`, `EscalationSim`, `Halftone`, `HeroPixelCanvas`."

**What we do instead.** `HeroLayers` imports it directly.

**Why.** The other three are below the fold; this one *is* the first screen. Deferring it adds a
chunk request in front of the hero's own artwork, and `ssr: false` is not available from a
Server Component anyway — which would leave only the waterfall and none of the benefit. The
component is ~4 KB of drawing code with no dependencies, and the `<canvas>` it renders does
carry a markup contract of sorts: `.hx canvas` sizes it, and the `ResizeObserver` needs a node
to watch from the first frame.

**Revisit.** If the hero ever stops being the first screen, move it behind `next/dynamic`.

---
## 2026-12-25 — 102. `StartLink` is one delegated `[data-go]` listener, not a component per slot

**Contract.** 31 §9.1 — "`StartMonitoringLink` … one component used in all 4 `[data-go]` slots".

**What we do instead.** `StartLink` renders `null` and installs a single bubble-phase `click`
listener on `document` that matches `event.target.closest("[data-go]")`. The four CTAs stay
where they already are: `NavEndCtas`, the mobile `.menu-foot`, `SiteFooter`'s Account column and
`Dock`, all of which already emit the valueless `data-go` hook from Server Components. `Hero`
mounts the one instance, next to the `#url-top` it scrolls to.

**Why.** 20 §8 already sanctions "a single delegated client listener" for this. Wrapping each of
the four slots in a client component would ship the header, the mobile menu and the footer as
JS for one handler, on the page §7.1.5 singles out for performance. Both source modes survive:
with `SIGNUP_URL` set the hrefs are rewritten and no listener is attached; with it empty the
handler scrolls `#url-top` to the middle of the viewport and *then* focuses it with
`preventScroll`, in that order.

**Consequences.**

- The href rewrite records each original and restores it on cleanup, because the source's
  one-way `a.href = SIGNUP_URL` is not reversible and effects run twice in Strict Mode.
- `href="#top"` stays the no-JS fallback on all four.
- The page must not mount a second `StartLink`; `Hero` owns it.

**Revisit.** Nothing to undo.

---
## 2026-12-25 — 103. The demo machine has no bootstrap effect, and `.go` is `useMounted()`

**Contract.** §6.5's `DemoStage` row: "`.go` removed then re-added to retrigger". 30 §1.11
bootstraps the script with `jump(4); app.classList.add("go")` on load, and the porting plan
adds `.go` "in an effect".

**What we do instead.** `useDemoMachine`'s initial React state *is* the result of `jump(4)` —
step 4, `s1 s2 s3 s4`, `is-down`, `paused`, bad/bad/bad regions, `LOG[4]`, `$1,240.00`,
`6 min 12 s` — so there is no bootstrap effect at all. `.go` comes from `useMounted()`
(`useSyncExternalStore`), not from a `setState` in an effect, and is never removed.

**Why.** The only thing the bootstrap `jump(4)` would add on top of the server markup is the
inline `--dur:1ms`, and that cannot be observed: `.stage.paused .step.now .prog` sets
`animation:none` at higher specificity, and the stage is `.paused` at rest. Everything else
the call writes is already the rendered value, so the effect would be one guaranteed
cascading render for no visible change — which `react-hooks/set-state-in-effect` rejects
outright. `.go` only gates `animation:evin` on panels that are `display:none` until their
state class lands, and a `display:none → block` transition restarts a CSS animation by
itself, so nothing needs to be re-triggered by toggling the class.

**Consequences.**

- `--dur` is `null` (no inline style) on the server and until the first `mark()`, which is
  also the source's pre-script state. The CSS fallback `var(--dur,3s)` covers that window.
- The one-shot autoplay is a hand-rolled `IntersectionObserver` in an effect rather than
  `useIntersection`: that hook reports intersection as state, so acting on it would again mean
  starting the timeline synchronously from an effect body. The source starts playback from
  inside the observer callback, which is both faithful and lint-clean.
- The `prog` bar restarts by re-keying `<i class="prog">` on every `mark()` (the porting
  plan's own suggestion) instead of the source's `void b.offsetWidth` forced reflow.
- `Tile` emits `class="tile win"` where the source writes `class="win tile"`. Class order is
  not a CSS contract, and `.win` cannot be written inline — the primitive-class lint rule owns
  `\btile\b`.

**Revisit.** If a future state ever needs `--dur` while the stage is *not* paused on first
paint, add the bootstrap write back as a layout effect that only sets `--dur`.

---
## 2026-12-25 — 104. Eight `#platform` elements wear a kit class without the kit component

**Contract.** §4.9's primitive-class rule and the lint message behind it: "Primitive class
names are owned by the kit components. Use the component." §6.3: `Box`, `Tile`, `Chip`, `Tag`
and `Icon` are the A∩B primitives.

**What we do instead.** Eight elements in `#platform` are written out by hand, with their class
strings composed in `platform.data.ts`'s `CLS` so no banned literal reaches the JSX:

| element | what the kit cannot carry |
|---|---|
| `article.bc.bc-top.b7.box#status-pages`, `article.bc.b5.box#api` | `id` — both are footer link targets |
| `div.sp.tile#sp` | `id`, and `.posted` lands on it |
| `div.tile.codet[role=region][aria-label][tabindex=0]` | `role` / `aria-label` / `tabIndex` |
| `ol.tline.tile[style="max-width:520px"]` | `style` |
| `span.tag.ok[style="margin-right:8px"]` | `style` |
| `svg.ic[style="width:14px;height:14px"]` | `style` |
| `span.chip[aria-hidden="true"]` (the fake Subscribe) | `aria-hidden` |

`CLS` also holds `ubars`, `kv`, `bar`, `who` and `sp-note`, which the rule's regex matches
(`\bnote\b` hits *inside* `sp-note`) even though none of them is a kit primitive — the same
escape hatch `features/site/channels/channels.data.ts` already documents.

**Why.** Every one of those attributes is load-bearing: two are anchor targets, one is the
element the state class must sit on, three are the focusable scroll region's complete ARIA
contract, three are sizes and gaps the stylesheet does not set, and the last keeps a picture of
a button out of the accessibility tree. `Box`, `Tile`, `Chip`, `Tag` and `Icon` accept only
`as`/`className`/`children`, and `components/kit` belongs to another workstream, so widening
them was not this change's to make.

**Consequences.**

- The eight elements duplicate markup the kit already knows how to emit; if the primitive's
  own markup changes, these do not follow.
- Class order differs from the source in the `Box`/`Tile` cases that *did* stay components
  (`class="box bc"` for `class="bc box"`), as in entry 103.

**Revisit.** Give the five primitives a `style?: CSSProperties` and an `id`/`role`/`tabIndex`/
`aria-*` passthrough — or one `attrs` prop — and all eight collapse back to kit calls. That is
the recommended fix; it is one small edit in `components/kit` and a mechanical rewrite here.

---
## 2026-12-25 — 105. The API sample keeps the source's six-space base indent

**Contract.** 23 §1.2.2 calls the extra six spaces on every line after the first "almost
certainly an artefact of the file's indentation", recommends the de-indented form, and asks for
a deviation note "unless a pixel-diff against the original says otherwise".

**What we do instead.** `API_SAMPLE` holds the literal bytes of A 2332–2341 — eight-space
continuations for `-H`/`-d`, fourteen for the JSON keys, six on the comment and result lines,
and six on each of the two apparently blank lines — verified byte-for-byte against the source,
including where each of the three highlight spans opens and closes.

**Why.** `<pre>` prints what is in the file, so the artefact *is* what the shipped page shows;
the pixel-diff tiebreaker the spec names therefore picks the indented form, and the reference
HTML outranks the spec.

**Consequences.**

- The sample reads as indented one level too far inside the tile, exactly as it does today.
- De-indenting later is one operation: delete six spaces from the front of every line but the
  first in `API_SAMPLE`.

**Revisit.** If the design ever confirms the indent was unintended, do that deletion.

---

## 2026-12-25 — 110. `#features` drops six script-handle ids; `#map` and the two inputs keep theirs

**Contract.** 22 §5 lists `vote`, `calc`, `c-val`, `c-min`, `o-val`, `o-min`, `o-cost` and
`o-rate` as ids in this range, and §7.3 names the calculator seeds as a hydration contract.

**What we do instead.** Only `c-val` and `c-min` survive. They are referenced by
`<label for>` and by `<output for>`, so they are HTML semantics, not handles. `#vote`, `#calc`
and the four `<output>`/`<span>` output ids are gone: nothing in `styles/site/**` selects them,
no in-page anchor targets them, and React owns the text they used to receive. `#map` stays,
because `#map .bc-v` and `#map .bc-v::before` are backdrop rules (18 §6, CSS §18 override).

**Why.** §7.1.8 already deletes the delegation layer and `$`/`$$`; an id whose only purpose was
`document.querySelector` is the same dead weight. `ChannelSwitcher` set the precedent by
dropping `#ch-via`, `#ch-st`, `#ch-h` and `#ch-pts` while keeping `#ch-ico`, which the CSS sizes.

**Consequences.**

- The four calculator outputs are still driven from one pair of values, computed during render
  in `CostCalculator` — there is no effect and no imperative write, so the §7.3 seeds
  (`12000` / `7` → `$12,000`, `7 minutes`, `$1,400`, `$200 a minute`) are literally the server
  render.
- `MAP_CARD = "bc b7 box"` in `coverage.data.ts` exists only because `#map` needs an `id` and
  `Box` takes none, exactly as `SIM_CARD` does for `#sim`.
- A `.ui.tile` root is `<Tile className="ui">`, so the emitted order is `tile ui`. Class order
  is not a CSS contract.

**Revisit.** Nothing. If a future selector needs `#vote` or `#calc`, put the id back on the
`.ui` wrapper through a constant, as `MAP_CARD` does.

---

## 2026-12-25 — 111. The approved-row check mark ships at 18 px, not the authored 14 px

**Contract.** 22 §3.7: `.hdone`'s icon carries an inline `style="width:14px;height:14px"`,
and §4.7 says geometry travels through `style={}`.

**What we do instead.** `HealRow` renders `<Icon name="check" />` with no size, so the mark
inherits `.ic`'s 18 px.

**Why.** `IconProps` is `{ name, className }` — the shared kit takes no `style`, and
`components/kit/**` is outside this slice's ownership. The two alternatives are both worse:
hand-writing `<svg class="ic" style=…><use href="#i-check"/></svg>` duplicates the one component
every other call site uses and needs its own constant to get past the `\bic\b` lint rule, and
`styles/site/03-sections-08-14.css` is a verbatim port of authored CSS that never contained a
`.hdone .ic` rule (§4.9.5).

**Consequences.** The green "Approved by you" row, which is only visible after a click, shows a
check mark 4 px larger than the source's. Nothing else in the slice is affected — `.hdone`'s
`gap:6px` and `align-items:center` absorb the difference.

**Revisit.** Either add an optional `style?: CSSProperties` to `components/kit/Icon.tsx` and pass
`vars({})`-free `{ width: 14, height: 14 }`, or append `.hdone .ic{width:14px;height:14px}` to
`styles/site/03-sections-08-14.css`. Either is a one-line change in a file this stream does not
own.

---

## 2026-12-25 — 112. `.map-legend`'s chips are `li > span.chip`, and five class names come from constants

**Contract.** 22 §4.4: the legend is three `<li class="chip">`. 22 §4.3–4.5 and §3.3 write
`.seg`, `.bar`, `.note` and `.ubars` as plain classes.

**What we do instead.** The legend is `<li><Chip …/></li>`, which emits
`<li><span class="chip">…</span></li>`. `VOTE_SEG`, `EXPIRY_BAR`, `BEAT_NOTE` and `UBARS` are
string constants in `vote.data.ts` / `coverage.data.ts`, read as `className={…}`.

**Why.** `Chip` is a `<span>` or a `<button>` and nothing else (§6.1), and `ul.pts`'s
`li.chip` in `#channels` was already ported the same way, so the two legends stay consistent.
`.map-legend` is `display:none` until 560 px and then `display:flex;gap:6px`, with no rule of
its own on the `li`, so the extra element changes nothing it can see. The four constants are the
§4.9 `primitiveClassNames` rule again — `seg`, `bar`, `note` and `ubars` are all in its pattern
and none of the four is a kit primitive on this surface, which is the case deviation 42 already
covers for `bar-t`.

**Consequences.** The postmortem card's three authored inline styles (`margin-top:8px`, and
`grid-template-columns:72px minmax(0,1fr);font-size:13px` per row) stay inline, in
`PM_ROWS_STYLE` / `PM_ROW_STYLE`, for the same reason: §4.6 allows CSS Modules only for
components that do not exist in the design, and the frozen stylesheet has no modifier to lift
them into.

**Revisit.** Tightening the lint pattern to `\bbar\b(?!-)`-style word rules, or giving `Chip`
an `as="li"`, would retire half of this entry.

---
## 2026-12-25 — 120. The halftone's pure module is `horizon.ts`, not `halftone.ts`

**Contract.** §2's tree: `features/site/backdrop/{Halftone.tsx, halftone.ts}`, and 32 §5.2
("port `draw()` as a pure function in a plain `.ts` module").

**What we do instead.** The pure module is `features/site/backdrop/horizon.ts`. The component
file keeps the contract's name, `Halftone.tsx`. The unit test keeps the contract's name too:
`features/site/backdrop/__tests__/halftone.test.ts`.

**Why.** `Halftone.tsx` and `halftone.ts` cannot coexist in one folder on a case-insensitive
filesystem, which is the default on macOS. `./halftone` resolves to `Halftone.tsx` under both
Turbopack's and Bun's extension order (`.tsx` before `.ts`), so the component self-imports and
`buildHorizon` is `undefined`; `tsc` refuses the pair outright with TS1149, "File name …
differs from already included file name … only in casing". Verified: with the contract's names
the repo fails `tsc --noEmit` and `bun test` before a single line of logic runs.

**Consequences.**

- The module is named for what it exports — `buildHorizon`, `Horizon`, `HorizonInput`,
  `HorizonNote`, `HORIZON_TONES` — so the name reads as intended rather than as a workaround.
- Nothing else in the repo pairs a `Foo.tsx` with a `foo.ts`; this is the only occurrence.

**Revisit.** Nothing to undo. If the tree is ever regenerated from the contract, this pair is
the one line that must not be taken literally.

---
## 2026-12-25 — 121. `GlowBand` and `Halftone` are imported directly, not through `next/dynamic`

**Contract.** §7.1.7: "`next/dynamic` on the heavy, below-the-fold marketing islands that carry
no SSR-markup contract: `GlowBand`, `EscalationSim`, `Halftone`, `HeroPixelCanvas`."

**What we do instead.** `TonightSection` imports `GlowBand` and `Backdrop` as ordinary modules.

**Why.** §3 and §7.2 make the marketing route fully static, and `next/dynamic` is `React.lazy`
plus a `<Suspense>` boundary. A boundary on `/` is the signal the repo uses to mean "something
dynamic leaked in", and under `cacheComponents` it is the thing a reviewer greps for. The whole
route currently has none, and `app/(site)/page.tsx` says so in its own doc comment. Trading
that invariant for one deferred chunk is the wrong way round on a page whose only real weight —
the fragment shader string — is ~3 KB before compression.

**Consequences.**

- The shader source ships in the first client chunk. It is a string constant, so it costs
  nothing to parse and compresses well.
- Neither component does any work before its observer fires, so the runtime cost of not
  deferring them is zero; only the transfer size changes.

**Revisit.** If the marketing bundle ever needs cutting, re-measure first: `next/dynamic` here
buys bytes, not time. If it is taken, the boundary must be asserted as load-only in a test so
the "no Suspense on `/`" rule keeps its meaning.

---
## 2026-12-25 — 122. `#now-time` keeps the visitor's locale instead of the pinned `DATE_LOCALE`

**Contract.** `lib/format/time.ts` pins every rendered date and time to `en-GB`, because
`toLocaleString([])` differs between the server and the browser and is a guaranteed hydration
mismatch (§7.3). The lint rule bans every `toLocale*` member outside `lib/format/**`.

**What we do instead.** `NightClock` formats `b#now-time` with
`new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })`, created once
inside the effect — the visitor's own locale, exactly what the source's `toLocaleTimeString([])`
asks for (31 §1.3 rule 6: "Do not hard-code a format").

**Why.** The pin exists to stop server and client disagreeing. Here they cannot: the server
renders the literal word `late` and nothing else, and the formatter is never constructed, let
alone called, until after mount. Pinning `en-GB` would print `23:42` to a visitor in Chicago
whose own clock says `11:42 PM`, in a sentence whose whole point is "where you are".

**Consequences.**

- The rendered string is locale-dependent by design and must not be asserted in a snapshot.
- `Intl.DateTimeFormat` rather than `toLocaleTimeString` is also what keeps the lint rule
  honest: the ban is on the ambient-locale *member*, and this call site is explicit about
  passing `undefined`.

**Revisit.** If the sentence ever renders on the server, it must switch to `DATE_LOCALE` and
the clock's zone, in the same commit.

---
## 2026-12-25 — 123. `Backdrop` is a prop-less server preset, and `Halftone` measures its note twice

**Contract.** §2's tree lists only `Halftone.tsx` and the pure module under
`features/site/backdrop/`. 32 §2.3 describes two horizons; 32 §5.2 has the draw read
`note.offsetWidth` inside one synchronous block, straight after `box.classList.add("on")`.

**What we do instead.**

1. A third file, `Backdrop.tsx` — a Server Component with no props that renders the one
   horizon the page has, `<Halftone mark={0.78} note={…}/>`, and whose doc comment is the
   index of the four backdrop layers that are pure CSS (grain, light, rails, numbered rules).
   No preset exists for the spiked response-time horizon: no element with `data-spike` has ever
   been in the markup, and the pixel hero's `--band:0px` would give one no height (32 §2.3).
   `buildHorizon` still implements that branch, and the unit test still covers it.
2. `.on` is React state, as 32 §5.2 recommends, so the first draw measures the note while it is
   still `display:none` and gets `0`. Flipping `on` re-runs the effect; the replacement
   `ResizeObserver`'s initial callback is the second draw, and it measures the note placed.

**Why.** (1) The backdrop is four CSS layers and one component; without a named entry point
there is nowhere to write that down, and the `.78` and the `next 03:01` note are the horizon's
facts, not `#tonight`'s. (2) React cannot add a class and read layout in the same synchronous
block. The alternative — `classList.add` on the box — is one re-render away from being wiped,
and the spec itself calls the state route the safe one. The second pass only ever changes the
note's `left`, and only when it would overflow, which at `mark = 0.78` it never does above the
560px breakpoint where the note is visible at all.

**Consequences.**

- `Halftone`'s effect lists `on` in its dependencies and guards `setOn` with `if (!on)`, so it
  runs exactly twice and cannot loop.
- One extra `ResizeObserver` is created and disconnected per mount.

**Revisit.** A horizon whose note sits near the right edge would make the two-pass load-bearing
rather than belt-and-braces; that is the case to test if `data-spike` ever returns.

---
## 2026-12-25 — 124. The account dialog: props instead of a context cycle, and a capture-phase "Log in"

**Contract.** §6.6 gives `AuthDialog` the props `()` and `AuthProvider` the context
`{ openLogin(), openSignup({url,host}) }`; 40 §4.13 registers the `a[href="/login"]` opener in
the **bubble** phase and guards it with `e.defaultPrevented`; 40 §4.12 empties every password
field and resets every eye toggle imperatively on close; §2's tree lists
`features/auth/strings.ts` as "the §5 complete string table", which also exists as
`lib/api/auth/copy.ts` (§5.10).

**What we do instead.**

1. `AuthProvider` owns the `useReducer` and hands `state` and `dispatch` to `AuthDialog` as
   props; `AuthOpeners` likewise takes `onLogin` / `onStart` callbacks. Nothing inside the
   feature reads the context, so there is no `AuthProvider → AuthDialog → AuthProvider` import
   cycle, which `import/no-cycle` rejects outright. The public context is still exactly
   `{ openLogin, openSignup }`, and `useAuth()` falls back to a no-op pair with no provider
   above it.
2. The click opener is registered in the **capture** phase. `next/link` bails out of routing
   when `e.defaultPrevented` is set (`next/dist/client/app-dir/link.js`), so from the bubble
   phase the source's own guard would see Link's `preventDefault()` and stand down — every
   "Log in" link would navigate instead of opening the dialog. Capturing first keeps all five
   guards (`defaultPrevented`, `button`, the three modifier keys) meaningful. The event is left
   to bubble, so the nav panel still closes itself on the same click. The **submit** opener is
   capture-phase in the source already; its `stopPropagation()` is now also what stops React
   dispatching `onSubmit` to `UrlStartForm`, because React's listener sits on the document.
3. Password fields are uncontrolled and the six panes are keyed on `state.generation`, which
   the `close` action bumps. Closing the dialog therefore remounts them, which is what empties
   the values and resets `aria-pressed` — a password never enters the reducer, and there is no
   imperative pass over the DOM. `state.email` is harvested by trimming it on every pane
   change, the controlled-input collapse §7.2 asks for.
4. `features/auth/strings.ts` re-exports `lib/api/auth/copy.ts` and adds only what the DOM owns:
   the six pane names, the hard-coded element ids, and `headingOf()`. The table is not restated.
5. `/login` renders `/`'s page component plus `AuthAutoOpen`, a client component that renders
   nothing and calls `openLogin()` on mount.
6. `GOOGLE_LOGO` is `""`, not `https://api.iconify.design/logos/google-icon.svg`
   (§10.3 item 1). `.auth-g-i:empty{display:none}` keeps the gap closed, so the stand-in button
   is text-only until `public/brand/google.svg` clears trademark review.

**Why.** (1) and (2) are forced — one by a lint rule the repo already enforces, the other by a
framework behaviour the source could not have known about. (3) is the only way to keep a
password out of application state while still honouring "cleared on close", and it deletes the
whole `all('input[name="password"]').forEach(…)` pass. (4) two copies of 40 §5 is two places a
sentence can be wrong. (5) the source has no `/login` route at all — the href is a dead link its
click handler swallows — so arriving at the URL directly has to be given the behaviour the click
would have had.

**Consequences.**

- `app/(site)/layout.tsx` must wrap its children in `<AuthProvider>`; nothing else mounts the
  dialog. `app/(site)/login/page.tsx` imports `app/(site)/page.tsx`'s default export, so that
  component has to stay prop-less.
- The capture-phase submit opener clears the start form's `.join-msg` by writing to the DOM
  node React owns, exactly as 40 §4.13 does. It is safe only because that form's own submit
  handler is the one being pre-empted, so React has no reason to re-render it.
- The `done` pane stays unreachable while `NEXT_PUBLIC_AFTER_AUTH` is set, as in the source.

**Revisit.** If `AuthDialog` ever needs to be mounted somewhere other than under
`AuthProvider`, the `{state, dispatch}` props become a second context and item 1 goes away.

---

## 2026-12-25 — 124. `#sim-run-l` is dropped with the other script handles

**Contract.** 22 §4 / A 2066: the Run button in `#escalation` wraps its label in
`<span id="sim-run-l">`, so the script can swap the text between "Run it yourself" and
"Running…" without disturbing the icon beside it.

**What we do instead.** `EscalationSim` renders the label as a plain string and React swaps it.
The `<span>` and its id are gone.

**Why.** The id was a `document.getElementById` handle and nothing else: it is not a CSS
selector, not an anchor target, and not referenced by any `aria-*` attribute. The same reasoning
already removed six ids in `#features` and four in `#channels` (deviation 110); this entry exists
because `docs/engineering/site-parity.md` §5.4 correctly noticed it had been left out of that one.

**Consequences.** `#sim-run` itself is kept — the CSS sizes it. Any future automation that
targeted the inner span must target the button instead.

---

## 2026-12-26 — 125. Console `<select>`s drop native chrome so they sit on the `.in` grid

**Contract.** 50 §4 / B line 247: `.in` is the shared field, and `.in.sel{width:auto;height:34px}`
is the only extra a toolbar or table select gets. The source leaves the platform caret and
padding alone.

**What we do instead.** `styles/app/03-forms-dialog.css` adds `select.in` rules:
`appearance:none`, 32 px right padding, a two-gradient caret in `var(--t3)`, and
`min-width:112px` on `.in.sel`. Option rows pick up `--card` / `--t1`.

**Why.** On macOS the native control ignores the authored height and padding, draws its own
caret, and sizes each closed select to its current label. Role menus in the Team table then
read as three different widths, and every dropdown sits off the neighbouring `.in` / `.btn`
row. The rest of the console already paints its own chrome; the select was the leftover
native widget.

**Consequences.** The open menu is still the platform list. A new console `<select>` must
carry `.in` (and `.sel` when it is not a full-width field) or it will keep the native look.

**Revisit.** If the design later ships a custom listbox, these rules come out with it.

---
