# CSS contract — the frozen-artifact rules for `styles/`

**Status:** binding. Derived from `architecture.md` §4. Where this file and §4 disagree, §4 wins
and this file is wrong — fix it in the same commit.

`styles/**` is a **port**, not a design system. ~1,540 lines of hand-authored CSS whose order,
`!important`s, byte-exact data URIs and `:not()` chains are features of the design. The job is
fidelity. Refactoring is the failure mode this document exists to prevent.

---

## 1. The one invariant

`styles/globals.css` opens with a single `@layer` statement:

```css
@layer upc.reset, upc.primitives, upc.text, upc.surface, upc.section, upc.backdrop,
       theme, utilities, upc.motion;
```

Every `@import … layer(x)` line in the repo must appear **in the same order as `x` appears in
that statement**. Tailwind rewrites the `@layer` statement into fragments as it inlines imports;
the emitted order comes out right *only* because of that invariant. Verified emitted order:

```
properties → upc.reset → upc.primitives → upc.text → upc.surface → upc.section
           → upc.backdrop → theme → utilities → upc.motion
```

Consequences you are allowed to rely on, and must not break:

- `upc.section` (ported section CSS) beats `upc.primitives` (the shared kit).
- `upc.backdrop` (the four `<style id="upcause-*">` blocks) beats `upc.section`.
- Tailwind `utilities` beat everything except `upc.motion`.
- `upc.motion` is last **and keeps its `!important`**. Do not remove it on the theory that layers
  now suffice — the marketing reduced-motion block only works because of `!important`.

## 2. What is deliberately unlayered

| File | Why it has no layer |
|---|---|
| `styles/tokens.css` | `@custom-variant` cannot be nested, so a layered `@import` of it is a hard build error. Custom properties do not cascade by layer anyway. |
| `styles/keyframes.css` | `@keyframes` are not cascaded, and all 21 names must stay global and unhashed (`.hc` reuses `hp-bob` across sheets). |

## 3. Tailwind

- `tailwindcss/theme.css` and `tailwindcss/utilities.css` are imported **individually**, into
  `layer(theme)` and `layer(utilities)`. **Never** `@import "tailwindcss"` — that pulls in
  preflight, and preflight disagrees with the design's own reset on `button`, `svg`, `ul/ol` and
  heading margins. Importing preflight is a silent, repo-wide visual regression.
- There is exactly **one** `@theme` block in the repo, in `tokens.css`, and it is
  `@theme inline` because every value is a `var()`.
- **Never in `@theme`:** `--upc --warnc --downc --ink --bgc --endc --hl --lift --ph-sh
  --glow-band --land`. They are bare RGB triples and composite values consumed as
  `rgba(var(--x), .n)`; Tailwind cannot make a sane utility from them. `--land` is a
  4-component list used as `rgba(var(--land))` with no extra alpha.
- There is **no `dark:` variant**, on purpose. `:not([data-theme="light"])` matches every
  element, not just `<html>`, so a `dark:` variant written that way is live in both themes. Use
  `light:` or plain CSS.
- Utilities are permitted only for layout/spacing/sizing in code with no authored CSS
  counterpart (skeletons, the dev gallery, new console scaffolding). **Zero authored
  declarations are converted.** `13.5px`, `2.6px`, `translateX(-102%)`,
  `clamp(-28px,100vh - 875px,200px)` and `gap:1px` over `background:var(--ol)` are off-scale;
  rewriting them as arbitrary-value utilities is lossy and unreviewable against the spec.

## 4. The two surface sheets

`styles/site/index.css` and `styles/app/index.css` are **pure `@import` manifests** — no
declarations of their own. Entries carry `layer(upc.surface)`, `layer(upc.section)` or
`layer(upc.backdrop)` and are listed **in authored source order**.

- Each manifest reserves **all** of its slots up front (commit 18 for site, commit 8 for app),
  each pointing at a file that already exists — empty if need be.
- **No work stream ever adds a line to a manifest.** A stream fills an already-reserved file.
- Exactly one surface sheet is imported per root layout, after `globals.css`. The two surfaces
  share 71 class names with different geometry; they must never be in the same document.

## 5. Editing rules

1. **Order is a declaration.** No auto-sorter, no formatter, no minifier, no autoprefixer ever
   touches `styles/**`. It is in `.prettierignore` and in `.editorconfig` as `unset`. ESLint's
   `sort-imports` and `import/order` are **off** repo-wide for the same reason.
2. **Byte-exact artifacts.** The four noise data URIs (`--grain`/`--grain2`, dark and light) must
   keep `%23g` and `%25` escaped; the `LAND` path, the `\2002\2002` EN-SPACE separator, the hero
   copy strings and the curly quotes are compared byte-for-byte by `scripts/check-verbatim.ts`.
3. **Port, do not fix.** Source quirks stay (`.atmo{display:none}`, the duplicated
   `box-shadow:inset 0 1px 0 var(--hl)` in both `styles/app/01-base.css` and
   `styles/site/07-backdrop-override.css`). A quirk worth changing is a deviation entry, not an
   edit.
4. **One owner per declaration.** `.box` keeps A's flat base in `primitives.css`; each surface
   sheet re-adds what its own source re-adds. No judgement calls, no shared "improved" base.
5. **`styles/globals.css` and `styles/tokens.css` are frozen after F2.** A change to either is a
   dedicated review commit on `main`, never part of a feature commit.
6. `styles/README.md` is a two-column table: authored source section → file. A section with no
   row is an unported section.

## 6. CSS Modules — new components only

Modules are for components that **do not exist in the design**: `Skeleton`, `ErrorPanel`, the dev
kit gallery, and future net-new console UI.

- `Component.module.css`, co-located. Class names `camelCase`, used as `s.wrapper`.
- Every module wraps its contents in `@layer upc.section { … }`. Layers inside a module work
  under the `@tailwindcss/turbopack` `*.css` rule and class names are still hashed, including
  `:global()` escapes.
- **No `@apply`, no `@reference`, no `@theme`** inside a module. Consume tokens as plain
  `var(--t1)`. Tailwind is emitted exactly once, from `styles/globals.css`.
- `next.config.ts`'s turbopack rule stays exactly
  `{ loaders: ["@tailwindcss/turbopack"], as: "*.css" }`. `as: "*.css"` on a `"*.css"` rule
  leaves `*.module.css` untouched; changing `as` silently kills CSS Modules.

## 7. Geometry is data, not CSS

`--w --h --p --d --i --y --r --o --s --room`, `.mk-l` left/top, `.fall i` widths, `.wbars i` and
`.ebars i` heights, and `.plot` viewBox/paths all come from a `*.data.ts` array through `style={}`.

Pass them through `vars()` from `lib/css-vars.ts`. Do **not** write
`style={{ "--p": .143 } satisfies CSSVars}` — `satisfies` preserves object-literal freshness, so
excess-property checking still rejects `--p` (TS2353).

Units stay as authored: `--s` is a length (`.86px`); `--p` defaults to `0` in CSS only.

## 8. Accessibility invariants that live in CSS

- `:focus-visible` is a global `2px solid var(--t1)`; offset **3px** on `(site)`, **2px** on
  `(app)`. Never overridden anywhere.
- The skip link uses `:focus`, not `:focus-visible`.
- Both `@media (forced-colors:active)` blocks are ported, and the hidden set is the **union** of
  their selector lists.
- `.errm` is always rendered and **truly empty** — `:empty` depends on it. No whitespace inside
  the tag.

## 9. Enforcement

| Gate | What it catches |
|---|---|
| `.prettierignore` + `.editorconfig` | any formatter touching authored bytes |
| `bun run css:parity` (`scripts/check-css-parity.ts`) | a selector present in the reference HTML and missing from `styles/**` |
| `bun run verbatim` (`scripts/check-verbatim.ts`) | a mangled data URI, a straightened curly quote, a lost EN-SPACE |
| ESLint `no-restricted-syntax` on `className` | a primitive class name written outside `components/kit/**` or `features/*/kit/**` |
| `/__kit` (dev only, `NODE_ENV !== "production"`) | every primitive in every variant, both themes, on one page |

**The reference files live in `temp/`, not `docs/reference/`** — see `deviations.md`, entry
2026-12-25 #1. They are deliberately untracked, so `css:parity` and `verbatim` must **skip with a
clear message and exit 0** when `temp/index.html` or `temp/index-3.html` is absent. CI never
breaks on a missing untracked file; it just loses that gate.

No `stylelint`. Its auto-fix mangling the four noise data URIs (`%23g`, `%25`) is a realistic and
hard-to-spot failure, and it buys nothing a parity script does not.
