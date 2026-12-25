# `styles/` — the ported design CSS

**This directory is a frozen port.** Every rule in it was copied byte-for-byte out of the two
reference files and must keep reading as a diff of them:

| Short name | Reference file | Surface |
| --- | --- | --- |
| **A** | `temp/index.html` | marketing (`app/(site)`) |
| **B** | `temp/index-3.html` | console (`app/(app)`) |

The reference files stay in `temp/` and stay untracked — see `docs/engineering/deviations.md`
entry 1. Every `docs/reference/` path in the architecture doc reads `temp/` here.

Rules, from architecture §4.9:

1. **No reformatting.** `styles/**` is in `.prettierignore`. No formatter, no minifier, no
   autoprefixer, no class sorter. A reformat makes the parity diff unreadable.
2. **No values are "tidied".** `13.5px`, `2.6px`, `gap:1px` over `background:var(--ol)`,
   `clamp(-28px,100vh - 875px,200px)` and the `%23` / `%25` escapes inside the noise data URIs
   are all deliberate. `scripts/check-verbatim.ts` fails CI if they change.
3. **No authored declaration is converted to a Tailwind utility** (§4.8). Utilities are for
   layout/spacing on code that has no authored counterpart.
4. **Nothing is rewritten as a CSS Module.** Modules hash `@keyframes` names and cannot express
   element/id selectors, `html[data-theme=…]` ancestors or the compound state matrices the design
   relies on. Modules are for net-new components only (§4.6).
5. **The table below is the parity contract.** An authored source section with no row here is an
   unported section; `scripts/check-css-parity.ts` fails CI when a selector present in
   `temp/*.html` is missing from `styles/**`.
6. `styles/globals.css` and `styles/tokens.css` are never edited by a feature stream (§10.2
   rule 5). Changes to them are dedicated review commits.

## Layer order

Declared once, in `globals.css`, and load-bearing. The `@import … layer(x)` lines must appear in
the same order as `x` appears in the `@layer` statement.

```
properties → upc.reset → upc.primitives → upc.text → upc.surface → upc.section
           → upc.backdrop → theme → utilities → upc.motion
```

Tailwind is imported **without preflight** (`tailwindcss/theme.css` + `tailwindcss/utilities.css`,
never `tailwindcss`): the design ships its own complete reset and the two disagree on `button`,
`svg`, `ul/ol` and heading margins.

`tokens.css` and `keyframes.css` are **unlayered** on purpose — `@custom-variant` cannot be nested
inside `@layer`, and `@keyframes` names must stay global and unhashed.

## Source section → file

### Shared (imported by both root layouts via `globals.css`)

| Authored source | File |
| --- | --- |
| A §1 `:root` / `html[data-theme="light"]` tokens · B §1 tokens (union) | `tokens.css` |
| A §1 + B §1 base reset (the rules both files agree on) · A §5.5 `.sr` / `.skip` | `reset.css` |
| A §2 + B §2 shared primitives (the A∩B set, 00 §6.3 bottom row) | `primitives.css` |
| A §1 + B §1 `.mono` `.ok` `.bad` `.warn` | `text.css` |
| A §15 keyframes · A backdrop keyframes · A §19 hero keyframes · A §21 `auth-dim` | `keyframes.css` |
| A §15 `prefers-reduced-motion` kill switch · B "Animations" kill switch | `motion.css` |

Not shared, deliberately: `body`, `:focus-visible` offset (3 px site / 2 px app), `h1`–`h3`,
`.lab`, `.lede`, `.lede2`, `.micro` and the inline-`code` rule. A and B genuinely disagree on each,
so every surface keeps its own copy in its `01-base.css`.

### Surface A — marketing, `app/(site)/layout.tsx` → `styles/site/index.css`

| Authored source | File | Layer |
| --- | --- | --- |
| §1 Tokens and base (A-only part: `body`, typography, `:focus-visible`, `:not(pre)>code`) + A-only primitives from §2 (`.wrap` `.sec` `.head` `.body` `.ticks` `.join*` `.ic.logo` `.fake` `.btn:disabled`) | `site/01-base.css` | `upc.surface` |
| §3 Top bar · §4 Hero · §5 The demo · §6 Two phones at 3:01 · §7 Cards with a product screen | `site/02-sections-03-07.css` | `upc.section` |
| §8 Channels · §9 Escalation policy · §10 Six question cards · §11 Checks · §12 Platform · §13 Rules, setup, questions · §14 Final block + footer | `site/03-sections-08-14.css` | `upc.section` |
| §15 Motion — the animation **consumers** (`.rise`, …); keyframes and the kill switch are shared | `site/04-motion-15.css` | `upc.section` |
| §16 Smaller screens · §17 The two phones in the light theme | `site/05-responsive-16-17.css` | `upc.section` |
| §18 The backdrop (grain, light, section rules, halftone horizons, dot canvas) | `site/06-backdrop-18.css` | `upc.section` |
| `<style id="upcause-backdrop">` | `site/07-backdrop-override.css` | `upc.backdrop` |
| `<style id="upcause-hero">` §19 — pixel variant and the shared hero scaffolding only | `site/08-hero-pixel.css` | `upc.backdrop` |
| `<style id="upcause-nav">` §20 | `site/09-nav.css` | `upc.backdrop` |
| `<style id="upcause-auth">` §21 | `site/10-auth.css` | `upc.backdrop` |

The four dead hero variants (`dawn`, `paper`, `cloud`, `poster`) are **not ported** — §10.3 item 5.
Their keyframes (`hp-bob`, `hp-scan`, `hc-drift`, `hp-wave`) are still in `keyframes.css`, because
`hp-bob` is referenced from two blocks and the inventory is checked as a set.

### Surface B — console, `app/(app)/layout.tsx` → `styles/app/index.css`

| Authored source | File | Layer |
| --- | --- | --- |
| §1 Tokens and base (B-only part: `body` radial-gradient, 14 px / 1.55, `h1`–`h3`, `.lab` `.lede` `.lede2` `.micro`, `:focus-visible` 2 px, `code`, `a{text-underline-offset}`) + B-only primitives from §2 (`.row` `.sb` `.stack` `.note` `.dot` `.who` `.kv` `.bar` `.seg` `.tline` `.ubars` `button.chip` `.btn-d`, `.box` top highlight) | `app/01-base.css` | `upc.surface` |
| §3 Console shell | `app/02-shell.css` | `upc.section` |
| §4 Forms, dialog, toasts, palette | `app/03-forms-dialog.css` | `upc.section` |
| §5 Pages outside the console (plans, acknowledge, public status page, assistant, map, `.wbars`) | `app/04-outside.css` | `upc.section` |
| Document-level rules: `kbd`, `dialog`, `dialog[open]`, `dialog.wide`, `dialog::backdrop`, `#toasts`, `#dlg` | `app/05-document.css` | `upc.section` |
| The R1–R5 `@media` cascade | `app/06-responsive.css` | `upc.section` |
| The "Animations" block — consumers only; `turn` / `evin` and the kill switch are shared | `app/07-animations.css` | `upc.section` |
