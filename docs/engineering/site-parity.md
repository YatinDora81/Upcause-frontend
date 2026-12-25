# Marketing-page parity — `/` against `temp/index.html`

The audit that backs `app/(site)/page.tsx`. It walks the reference top to bottom and records,
for every top-level block, what renders it now and what is missing from it.

**Reference:** `temp/index.html`, the v26 single-file homepage, `<html data-hero="pixel">`.
**Scope:** `<main id="main">` (A 1320–2507) plus the three siblings the root layout owns.
**Method.** Three passes, all mechanical:

1. **Structure.** Every `<section>` / top-level `<div>` between A 1320 and A 2507, in order,
   with its `id` and `data-mark`.
2. **Class tokens.** Every `class="…"` token inside each section's line range, diffed against
   every identifier in the matching `features/site/**` slice. Residue is listed per section
   below; all of it resolves to `components/kit`, `components/brand` or `components/a11y`,
   which emit those class names on the slices' behalf.
3. **Copy.** Every text node of 14 characters or more inside each range, matched as a literal
   substring (typographic quotes, em dashes, U+00B7 and `°` included) against the slice source.
   Residue is listed below; all of it resolves to a string the port wraps across source lines,
   or to `lib/constants/world-map.ts`.

Status values: **complete** — every element, every string, every id the port keeps;
**partial** — something named is absent; **missing** — nothing renders it.

---

## 1. Top-level blocks of `<main id="main">`, in A's order

| # | A lines | `id` | `data-mark` | Element | Renders it now | Status |
|---|---|---|---|---|---|---|
| 1 | 1323–1379 | `top` | — | `section.hero` | `Hero` (`features/site/hero`) | partial — see §2.1 |
| 2 | 1760–1853 | `how` | `How it works` | `section.sec.first` | `HowSection` (`features/site/how`) | complete |
| 3 | 1863–1955 | `why` | `The 3 a.m. alert` | `section.sec` | `WhySection` (`features/site/why`) | complete |
| 4 | 1961–2028 | `channels` | `Alert channels` | `section.sec` | `ChannelsSection` (`features/site/channels`) | complete |
| 5 | 2032–2075 | `escalation` | `Escalation` | `section.sec` | `EscalationSection` (`features/site/escalation`) | complete |
| 6 | 2078–2159 | `features` | `Features` | `section.sec` | `FeaturesSection` (`features/site/features-grid`) | complete |
| 7 | 2164–2299 | `coverage` | `Checks` | `section.sec` | `CoverageSection` (`features/site/coverage`) | complete |
| 8 | 2302–2416 | `platform` | `Platform` | `section.sec` | `PlatformSection` (`features/site/platform`) | complete |
| 9 | 2419–2434 | `never` | `Ground rules` | `section.sec` | `NeverSection` (`features/site/never`) | complete |
| 10 | 2437–2458 | `setup` | `Setup` | `section.sec` | `SetupSection` (`features/site/setup`) | complete |
| 11 | 2461–2476 | `faq` | `Questions` | `section.sec` | `FaqSection` (`features/site/faq`) | complete |
| 12 | 2479–2505 | `tonight` | — | `div.wrap > section.end.box` | `TonightSection` (`features/site/tonight`) | complete |

Twelve blocks, twelve components, same order. `page.tsx` adds no wrapper of its own: `<main>` is
itself the backdrop's host (`counter-reset:sec` for the numbered rules, `main::before` for the
two rails), and `#tonight` carries its own `.wrap` because A puts that wrapper outside the
section element.

`.sec` and `data-mark` are emitted by each slice's own `features/site/kit/Section`, not by the
page — verified string-for-string against the table above. `#how` is the only one with `first`.

## 1b. The three siblings of `<main>` — owned by `app/(site)/layout.tsx`, not by the page

| A lines | Element | Renders it now | Status |
|---|---|---|---|
| 1299–1318 | `header.nav` | `SiteNav` + `NavLinks` / `NavEndCtas` / `NavMenu` / `NavBehaviour` | complete |
| 2509–2526 | `footer.foot` | `SiteFooter` | complete |
| 2528 | `div.dock#dock` | `Dock` | complete |

All three in-page anchors they point at resolve: `#demo`, `#channels`, `#escalation`,
`#features`, `#coverage`, `#status-pages`, `#platform`, `#setup`, `#api`, `#faq`, `#top`.

---

## 2. Per-section detail, where the status is not a bare "complete"

### 2.1 `#top` — the hero (partial, by instruction)

Present: `div.hx#hx` with `canvas.hx-px`, `div.wrap.hero-copy` (`h1.rise` with its three `<em>`s,
`p.lede.rise`, `form.join[data-start]` with `#url-top`/`#msg-top`, `p.micro.rise`) and
`div.wrap.hv.hv-pixel > p.hp-tick` with the `[data-tick]` seed.

Absent, deliberately:

| A lines | Node | Why |
|---|---|---|
| 1325–1337 | `i.hx-fb`, `canvas.hx-sky`, `canvas.hx-land`, 6 × `i.hx-cl`, 2 × `span.hx-fig`, `p.hx-chip` | deviation 98 — `.hx > *{display:none}` and only `html[data-hero="pixel"] .hx-px` un-hides one, so these are permanently invisible DOM |
| 1353–1362 | `div.wrap.hv.hv-paper` (4 `.hp-c`, `[data-strip]`, `.hp-words`) | dead hero variant |
| 1368–1371 | `div.wrap.hv.hv-cloud` (2 `.hc`) | dead hero variant |
| 1374–1378 | `div.wrap.hv.hv-poster` (`.hp-n`, `[data-bars]`, `.hp-note`) | dead hero variant |

The two caption strings that only the dawn/paper designs show — `N° 25 · Uptime monitoring` and
`sgp · fra · iad` — are therefore the only two text nodes in A's `<main>` that the port does not
contain. Nothing outside the hero reads them.

### 2.2 Class tokens the slice does not contain (pass 2 residue)

| Section | Residue | Resolves to |
|---|---|---|
| `#how` | `chip`, `spin`, `tile` | `components/kit` `Chip`, `Spinner`, `Tile` |
| `#channels` | `bad`, `tile` | `Tag` (`status="down"`), `Tile` |
| `#features` | `chip`, `ic`, `warn` | `Chip`, `Icon`, `Tag` (`status="warn"`) |
| `#coverage` | `ic`, `tag`, `tile` | `Icon`, `Tag`, `Tile` |
| `#setup` | `tile` | `Tile` |
| `header.nav`, `footer.foot` | `btn`, `btn-s`, `ic`, `mark-u`, `mark-hat`, `word`, `sr`, `t-sun`, `t-moon`, `wrap` | `LinkButton`, `Icon`, `components/brand/Mark`, `components/a11y`, `features/site/kit/Wrap` |

Every other section's residue is empty. No class name in A's `<main>` is unaccounted for.

### 2.3 Copy residue (pass 3)

| Match | Where it actually lives |
|---|---|
| hero lede, `#features` calculator lede, `#coverage` ×4 ledes, `#tonight` lede | wrapped across two source lines in the slice's `*.data.ts` / JSX — present, byte-identical once joined |
| the 32 newline-separated fragments of `path.land`'s `d` (`#coverage`) | `lib/constants/world-map.ts` `LAND`, one byte-for-byte string (deviation 13) |
| the three `#platform` API-sample lines | one multi-line template in `platform.data.ts` (deviation 105) |

No other text node of 14 characters or more in A's `<main>` is missing from the port.

---

## 3. Script-handle ids A has and the port drops

None of these is a CSS selector, an anchor target or an ARIA reference; each existed only for
`document.querySelector`, and React owns the value it used to receive.

| id | A section | Note |
|---|---|---|
| `ch-via`, `ch-st`, `ch-h`, `ch-pts` | `#channels` | deviation 110. `#ch`, `#ch-pv` and `#ch-ico` are kept — the CSS sizes them |
| `vote`, `calc`, `o-val`, `o-min`, `o-cost`, `o-rate` | `#features` | deviation 110. `#c-val`/`#c-min` are kept (`<label for>` / `<output for>`), `#map` is kept (backdrop rule) |
| `sim-run-l` | `#escalation` | the `<span>` label inside `#sim-run`. **Not yet written up as a deviation** — see §5 |

Every other id inside A's `<main>` survives: `top`, `hx`, `url-top`, `msg-top`, `how`, `demo`,
`app`, `status`, `tally`, `log-t`, `log-x`, `fix`, `toggle`, `why`, `channels`, `ch`, `ch-pv`,
`ch-ico`, `escalation`, `sim`, `sim-clock`, `sim-cost`, `sim-v`, `sim-run`, `sim-ack`,
`features`, `c-val`, `c-min`, `coverage`, `map`, `platform`, `status-pages`, `sp`, `sp-draft`,
`sp-post`, `api`, `plan`, `plan-ok`, `never`, `setup`, `faq`, `tonight`, `now-time`, `clock`,
`clock-sr`, `url-end`, `msg-end`, `main`.

---

## 4. Counted inventories

| Thing | A | Port |
|---|---|---|
| Top-level blocks in `<main>` | 12 | 12 |
| Demo steps (`#how`) | 6 | 6 (`HOW_COPY` / `DEMO_IDS`) |
| Channels bento cards (`#channels`) | 3 `article.bc` | 3 (`ChannelSwitcher` ×2 + `ChannelTimeline`) |
| Alert channels (`#channels`) | 9 `button.ch-b` | 9 (`CHANNELS`) |
| Timeline entries (`#channels`) | 3 | 3 (`TIMELINE`) |
| Escalation nodes (`#escalation`) | 3 `.nd` + 2 `.wire` | 3 (`SIM_NODES`, wires derived) |
| Feature cards (`#features`) | 6 | 6 |
| Check screens (`#coverage`) | 4 + map + strip | 4 `CheckScreen` + `MapCard` + `Strip` |
| "All 55 features" groups / items | 7 / 55 | 7 / 55 (`ALL_GROUPS`) |
| Platform bento cards (`#platform`) | 7 | 7 |
| Ground rules (`#never`) | 6 | 6 (`RULES`) |
| Setup steps (`#setup`) | 3 | 3 (`SETUP_STEPS`) |
| FAQ `<details name="faq">` | 6, first `open` | 6, first `open` (`FAQ`) |
| Halftone horizons (`.hz`) | 1 (`#tonight`) | 1 (`Backdrop` → `Halftone`) |

---

## 5. Things in A that no component covers

1. **The four dead hero designs** and the ten non-pixel children of `.hx` — §2.1. By
   instruction (`data-hero="pixel"` is hard-coded at A 26) and deviations 96 and 98.
2. **`.sky`** — a styled selector (A 867, `styles/site/06-backdrop-18.css:54`) with **no element
   anywhere in A's markup**. There is nothing to port; deviation 95 covers why `--lift` does not
   win on this surface anyway.
3. **The response-time halftone horizon under the hero** — described in the file's own header
   comment ("two halftone horizons … the response-time line under the hero with the 3:01 outage
   standing up out of it in red") but never emitted: A contains exactly one `.hz` node, inside
   `#tonight`. Deviation 123. Not a regression; a gap in the reference.
4. **`#sim-run-l`** — dropped with the other script handles (§3) but, unlike them, **not
   recorded in `deviations.md`**. It needs its own appended entry, or a line added to deviation
   110's consequences. This file does not own `deviations.md`.
5. **`app/(site)/opengraph-image.tsx` has no design source.** No spec file and no reference
   markup describes a social card; A ships no `og:*` meta at all. The image restates the first
   screen (mark, the `<h1>`'s three lines with the `<em>`s flattened, and the `[data-tick]` seed)
   in Satori's flexbox subset, with no custom font, so the asset never depends on the network at
   build time. It is an addition, not a port, and should be reviewed as one.
