# Upcause Frontend — Architecture

**Status:** contract. Implementation follows this document. Deviations go in
`docs/engineering/deviations.md` with a reason, never silently.

**Stack (fixed):** Next.js 16.5.3 · React 19.3.1 · TypeScript strict · Tailwind v4.3.3 via
`@tailwindcss/turbopack` · bun 1.3.7 · `cacheComponents: true` · `partialPrefetching: true`.

**Source of truth for the design:** `docs/design/00-…55-….md` and the two reference files
`docs/reference/index.html` (A, marketing) and `docs/reference/index-3.html` (B, console).
**Source of truth for the framework:** `docs/engineering/nextjs-16-notes.md`.

Everything marked **[verified]** below was executed against this repo (`bun run build`,
`bun run start` + curl, and inspection of the emitted CSS) before this document was written.
Everything marked **[measured]** was counted from the two reference files.

---

## 1. Principles

1. **The design is a frozen artifact.** ~1,540 lines of hand-authored CSS whose *order*,
   `!important`s, byte-exact data URIs and `:not()` chains are features. We port it, we do not
   refactor it. A parity script, not discipline, keeps it honest.
2. **Two surfaces, two documents.** Marketing (A) and console (B) share 71 class names
   **[measured]**, at least ten of which are different geometry on the same selector
   (`.app`, `.side`, `.plot`, `.strip`, `.beats`, `.map`, `.tline`, `.ubars`, `.chat`, `.bub`).
   They also ship two different 28-symbol sprites and two different base typography blocks.
   Therefore: **two root layouts**, so the two stylesheets are never in the same document.
   Crossing surfaces is a hard navigation — which the source already does
   (`signout → location.href = HOME_URL`, `AFTER_AUTH = "index-3.html"`).
3. **One seam.** Every component reaches data through `UpcauseApi`. `lib/api/index.ts` is the
   only file that changes when the backend arrives. Lint enforces it.
4. **The wall clock is a parameter, never an ambient read.** One `Clock` interface, injected.
   `Date.now()` / `new Date()` / `Math.random()` are lint-banned outside three directories.
   This is simultaneously the `cacheComponents` fix, the hydration fix, and what makes the
   engine unit-testable.
5. **Server by default, client at the leaf.** `app/` is a thin, readable sitemap. All view code
   lives in `features/`. `"use client"` goes on the smallest node that needs it.
6. **Fidelity beats cleverness.** Deliberate inconsistencies in the source
   (`$96.67` vs `"$97"`, `1 tries left`, `DOWN` vs `down`, ungated `del-key`) are reproduced
   with a one-line comment citing the spec, not "fixed".

---

## 2. Directory tree

```
frontend/
├── AGENTS.md                                  # committed; next dev rewrites its managed blocks
├── README.md
├── .editorconfig
├── .env.example                               # NEXT_PUBLIC_* contract, documented values
├── .gitignore                                 # + .next/dev
├── .prettierrc.json
├── .prettierignore
├── bun.lock
├── eslint.config.mjs
├── next.config.ts                             # + redirects(); turbopack rule UNTOUCHED
├── next-env.d.ts
├── package.json
├── tsconfig.json
│
├── docs/
│   ├── design/                                # 00-…55-…  (existing, unchanged)
│   ├── engineering/
│   │   ├── nextjs-16-notes.md                 # (existing)
│   │   ├── architecture.md                    # ← this file
│   │   ├── css-contract.md                    # the frozen-artifact rules for styles/
│   │   └── deviations.md                      # every deliberate departure, with reason
│   └── reference/
│       ├── index.html                         # moved from temp/ — the port's diff target
│       └── index-3.html
│
├── scripts/
│   ├── check-verbatim.ts                      # bun: asserts byte-exact artifacts survived
│   ├── check-css-parity.ts                    # bun: every reference selector exists in styles/
│   └── smoke.ts                               # bun: curls every route against `next start`
│
├── public/
│   ├── brand/                                 # self-hosted logo SVGs; api.iconify.design is FORBIDDEN
│   │   ├── README.md                          #   trademark-clearance log, one entry per mark
│   │   ├── slack.svg  discord.svg  telegram.svg  whatsapp.svg  gmail.svg
│   │   └── google.svg
│   └── og/
│       └── upcause-og.png
│
├── styles/                                    # ═══ PORTED DESIGN CSS — FROZEN (see §4) ═══
│   ├── globals.css                            # the manifest; imported by BOTH root layouts
│   ├── tokens.css                             # :root union + light block + @theme inline + @custom-variant
│   ├── reset.css                              # layer(upc.reset)
│   ├── primitives.css                         # layer(upc.primitives) — only the A∩B byte-identical kit
│   ├── text.css                               # layer(upc.text) — .ok .bad .warn .mono (byte-identical only)
│   ├── keyframes.css                          # UNLAYERED — all 21 @keyframes, global, unhashed
│   ├── motion.css                             # layer(upc.motion) — the !important kill switch, LAST
│   │
│   ├── site/                                  # surface A — imported by app/(site)/layout.tsx
│   │   ├── index.css                          #   @imports 01→08 in SOURCE ORDER
│   │   ├── 01-base.css                        #   A §1 base + A-only primitives     → upc.surface
│   │   ├── 02-sections-03-07.css              #   nav · hero · demo · phones · wells → upc.section
│   │   ├── 03-sections-08-14.css              #   channels…end + footer             → upc.section
│   │   ├── 04-motion-15.css                   #   §15 animation consumers           → upc.section
│   │   ├── 05-responsive-16-17.css            #   §16 breakpoints + §17 light phones → upc.section
│   │   ├── 06-backdrop-18.css                 #   §18 grain/horizons/dot-canvas     → upc.section
│   │   ├── 07-backdrop-override.css           #   <style id="upcause-backdrop">     → upc.backdrop
│   │   ├── 08-hero-pixel.css                  #   <style id="upcause-hero">, pixel + shared only
│   │   ├── 09-nav.css                         #   <style id="upcause-nav">
│   │   └── 10-auth.css                        #   <style id="upcause-auth"> (§21)
│   │
│   └── app/                                   # surface B — imported by app/(app)/layout.tsx
│       ├── index.css                          #   @imports 01→07 in order
│       ├── 01-base.css                        #   B §1 base + B-only primitives     → upc.surface
│       ├── 02-shell.css                       #   §3 shell                          → upc.section
│       ├── 03-forms-dialog.css                #   §4 forms/dialog/toasts/palette    → upc.section
│       ├── 04-outside.css                     #   §5 bare/plans/public/chat/map/wbars → upc.section
│       ├── 05-document.css                    #   kbd, dialog, dialog::backdrop, #toasts, #dlg
│       ├── 06-responsive.css                  #   R1–R5                             → upc.section
│       └── 07-animations.css                  #   §"Animations" block               → upc.section
│
├── lib/                                       # ═══ PURE / ISOMORPHIC ═══
│   ├── cx.ts                                  # 8-line class joiner (no clsx)
│   ├── css-vars.ts                            # CSSVars type + vars() helper (see §4.6)
│   ├── clock.ts                               # Clock, systemClock, frozenClock, quantise
│   ├── env.ts                                 # typed NEXT_PUBLIC_* reader
│   ├── config.ts                              # HOME_URL, AFTER_AUTH, SIGNUP_URL, GOOGLE_CLIENT_ID
│   ├── url.ts                                 # normaliseStartUrl — the ONE shared hostname regex
│   ├── a11y/
│   │   └── ids.ts                             # "main" "live" "toasts" "dlg" "side" "pal-q" "pal-l" "dlg-t"
│   ├── format/
│   │   ├── time.ts                            # two dur ago dt hms dayS ymd  (all take `now`)
│   │   ├── number.ts                          # pct every money usd  (locale PINNED)
│   │   ├── text.ts                            # cap first initials hostOf causeWords errWord
│   │   └── __tests__/{time,number,text}.test.ts
│   ├── constants/
│   │   ├── domain.ts                          # REGIONS TYPES LIGHT WEB CAUSE REASON PLANS PLAN_ROWS IVS
│   │   ├── channels.ts                        # KIND_CH KIND_LABEL CH_ICON PROVIDER PAID PCH
│   │   ├── roles.ts                           # RANK VIA
│   │   ├── nav.ts                             # NAV, LABEL  ← one of two files a new console feature edits
│   │   ├── tone.ts                            # TONE map + Tone type
│   │   ├── routes.ts                          # every route literal + href builders
│   │   └── world-map.ts                       # the ~4KB LAND `d` string, byte-for-byte, never edited
│   ├── hooks/
│   │   ├── useMounted.ts       useInterval.ts       useEventListener.ts
│   │   ├── useMediaQuery.ts    useReducedMotion.ts  useIntersection.ts
│   │   ├── useRafLoop.ts       useHotkey.ts         useLiveDuration.ts
│   │   └── useAnnounce.ts
│   ├── theme/
│   │   ├── theme-boot.ts                      # the pre-paint script, as ONE string (single source)
│   │   └── theme.ts                           # THEME_KEY="upcause-theme", META_*, setTheme()
│   ├── store/
│   │   ├── createStore.ts                     # 50-line useSyncExternalStore core, zero deps
│   │   ├── ui-state.ts                        # the `ui` object, typed, same key names
│   │   ├── consoleStore.ts                    # snapshot {db, ui, rev}; getServerSnapshot → null
│   │   ├── useConsole.ts                      # selector hook
│   │   ├── permissions.ts                     # can() pure; need() side-effecting, handler-only
│   │   ├── toastStore.ts                      # framework-free; 5200 ms
│   │   └── dialogStore.ts                     # {title, node, wide} | null + ask() → Promise<boolean>
│   └── api/                                   # ═══ THE SEAM ═══
│       ├── index.ts                           # createApi() / api  — THE ONE FILE THAT CHANGES
│       ├── server.ts                          # 'server-only' + 'use cache' read wrappers
│       ├── codecs.ts                          # Infinity ⇄ null and every other wire conversion
│       ├── contracts/
│       │   ├── index.ts        result.ts        scalars.ts       queries.ts
│       │   ├── monitor.ts      check.ts         incident.ts      notification.ts
│       │   ├── policy.ts       schedule.ts      integration.ts   maintenance.ts
│       │   ├── status-page.ts  team.ts          audit.ts         plan.ts
│       │   ├── report.ts       assistant.ts     wire.ts
│       │   └── api.ts                          # UpcauseApi + ApiCapabilities
│       ├── http/
│       │   ├── createHttpApi.ts                # written in full, inert until env var is set
│       │   ├── transport.ts                    # Result-returning fetch, never throws
│       │   └── endpoints.ts                    # /v1/... path constants
│       ├── mock/
│       │   ├── createMockApi.ts                # implements UpcauseApi over the engine
│       │   ├── db.ts                           # the Db object, one owner, seeded-once guard
│       │   ├── seed.ts                         # verbatim seed(), clock injected
│       │   ├── repositories/
│       │   │   ├── monitors.ts   incidents.ts   oncall.ts      integrations.ts
│       │   │   ├── maintenance.ts statusPages.ts insights.ts   assistant.ts
│       │   │   ├── settings.ts   session.ts     demo.ts
│       │   └── engine/
│       │       ├── ids.ts                      # nid(), incN — mutating, handler-only
│       │       ├── rng.ts                      # hash (FNV-1a), noise
│       │       ├── oncall.ts                   # dayNo rota shiftAt
│       │       ├── escalation.ts               # stepsFor targetsFor fire recover seedLedger
│       │       ├── incidents.ts                # openIncident acknowledge fixAll breakMonitors tick
│       │       ├── checks.ts                   # checkAt checksOf beats
│       │       ├── uptime.ts                   # downMs upPct uptime dayBars (data, not HTML)
│       │       ├── chart.ts                    # RANGES + chart geometry (data, not HTML)
│       │       ├── windows.ts                  # winNow covers scopeText
│       │       └── __tests__/
│       │           ├── oncall.test.ts      escalation.test.ts   incidents.test.ts
│       │           ├── checks.test.ts      uptime.test.ts       chart.test.ts
│       │           └── windows.test.ts
│       └── auth/
│           ├── client.ts                       # AuthResult + login/signup/verify/resend/forgot/reset/google
│           └── copy.ts                         # the §5 string table, verbatim
│
├── components/                                # ═══ USED BY BOTH SURFACES ═══
│   ├── kit/                                   # only the A∩B byte-identical primitives (00 §6.3)
│   │   ├── Icon.tsx        Tile.tsx      Chip.tsx     Tag.tsx
│   │   ├── Spinner.tsx     Box.tsx       Button.tsx   LinkButton.tsx
│   │   └── index.ts                           # the ONLY barrel in the repo
│   ├── brand/
│   │   ├── Mark.tsx                           # 2 svg, viewBox="10 4 28 42", paths byte-exact
│   │   └── Brand.tsx                          # a.brand > Mark + span.word[translate=no]
│   ├── theme/
│   │   ├── ThemeScript.tsx                    # SERVER — inline pre-paint <script>
│   │   ├── ThemeToggle.tsx                    # client — renders BOTH .t-sun and .t-moon, always
│   │   └── index.ts
│   ├── a11y/
│   │   ├── SkipLink.tsx       SrOnly.tsx      LiveRegion.tsx
│   └── feedback/
│       ├── Skeleton.tsx       Skeleton.module.css
│       └── ErrorPanel.tsx     ErrorPanel.module.css
│
├── features/
│   ├── site/                                  # ═══ SURFACE A ═══
│   │   ├── sprite/SiteSprite.tsx              # 28 <symbol>s, A's set (20 §2)
│   │   ├── kit/
│   │   │   ├── Wrap.tsx  Section.tsx  SectionHead.tsx  Body.tsx  Ticks.tsx
│   │   │   ├── FakeButton.tsx  JoinField.tsx
│   │   │   └── index.ts
│   │   ├── chrome/
│   │   │   ├── SiteNav.tsx           NavLinks.tsx       NavEndCtas.tsx
│   │   │   ├── NavMenu.tsx                              # client — native <details> + auto-close
│   │   │   ├── NavBehaviour.tsx                         # client — is-scrolled, scroll-spy, fit()
│   │   │   ├── useFirstScreenFit.ts                     # the two-step --room measure
│   │   │   ├── SiteFooter.tsx        footer.data.ts
│   │   │   ├── Dock.tsx                                 # client — IntersectionObserver
│   │   │   └── nav.data.ts                              # the six links, order-locked
│   │   ├── hero/
│   │   │   ├── Hero.tsx  HeroCopy.tsx  HeroLayers.tsx
│   │   │   ├── HeroPixelCanvas.tsx                      # client — .hx-sky/.hx-grid/.hx-px
│   │   │   ├── HeroStory.tsx                            # client — g1–g5/ok, [data-tick]
│   │   │   └── hero.data.ts                             # --i/--y/--r/--d/--w/--o arrays
│   │   ├── start/
│   │   │   ├── UrlStartForm.tsx                         # client — hero + #tonight, novalidate
│   │   │   ├── StartLink.tsx                            # client — every [data-go]
│   │   │   └── start.copy.ts
│   │   ├── how/
│   │   │   ├── HowSection.tsx                           # server shell, #how + #demo
│   │   │   ├── DemoStage.tsx                            # client — s1..s6, IO, timers, #fix, #toggle
│   │   │   ├── useDemoMachine.ts                        # step/fixing/sent/go; elapsed in a REF
│   │   │   ├── DemoSteps.tsx  DemoMonitorCard.tsx  DemoSidePanel.tsx
│   │   │   └── how.data.ts
│   │   ├── why/
│   │   │   ├── WhySection.tsx  PhoneBack.tsx  PhoneFront.tsx  Callouts.tsx  Wires.tsx
│   │   │   └── why.data.ts                              # 100% static, zero client JS
│   │   ├── channels/
│   │   │   ├── ChannelsSection.tsx                      # server shell
│   │   │   ├── ChannelSwitcher.tsx                      # client — 9 buttons matched BY INDEX
│   │   │   ├── ChannelPreview.tsx  ChannelTimeline.tsx
│   │   │   ├── BrandLogo.tsx                            # client — logo swap, no onerror by design
│   │   │   └── channels.data.ts                         # CH[9], order-locked
│   │   ├── escalation/
│   │   │   ├── EscalationSection.tsx
│   │   │   ├── EscalationSim.tsx                        # client — 10 s sim, SPEED=60
│   │   │   ├── sim-classes.ts                           # the five exact className strings
│   │   │   └── escalation.data.ts
│   │   ├── features-grid/
│   │   │   ├── FeaturesSection.tsx
│   │   │   ├── RegionVote.tsx                           # client — SSR case index 2
│   │   │   ├── CostCalculator.tsx                       # client — four [data-cost] from one value
│   │   │   ├── HealRow.tsx                              # client
│   │   │   ├── CauseCard.tsx  DeployCard.tsx  PostmortemCard.tsx     # server
│   │   │   └── {vote,calc,features}.data.ts
│   │   ├── coverage/
│   │   │   ├── CoverageSection.tsx  CheckScreen.tsx  MapCard.tsx
│   │   │   ├── Strip.tsx  AllFeatures.tsx               # native <details>, 55 rows
│   │   │   ├── UptimeBars.tsx                           # server — 90 bare <i>
│   │   │   └── coverage.data.ts
│   │   ├── platform/
│   │   │   ├── PlatformSection.tsx
│   │   │   ├── StatusPagesCard.tsx  ApiCard.tsx  SlaCard.tsx
│   │   │   ├── CommandsCard.tsx     IntegrationsCard.tsx  RolesCard.tsx  SsoCard.tsx
│   │   │   ├── StatusPageDraft.tsx                      # client — #sp / #sp-draft / #sp-post
│   │   │   ├── PlanChat.tsx                             # client — #plan / #plan-ok
│   │   │   └── platform.data.ts
│   │   ├── never/{NeverSection.tsx,never.data.ts}       # server, 6 .rule
│   │   ├── setup/{SetupSection.tsx,setup.data.ts}       # server
│   │   ├── faq/{FaqSection.tsx,faq.data.ts}             # server, 6 <details name="faq">
│   │   ├── tonight/
│   │   │   ├── TonightSection.tsx                       # server shell
│   │   │   ├── NightClock.tsx                           # client — SSR six "0" + literal "late"
│   │   │   ├── GlowBand.tsx                             # client — the only real WebGL canvas
│   │   │   └── clock.ts                                 # next local 03:01, pure
│   │   ├── backdrop/
│   │   │   ├── Halftone.tsx                             # client — 5 imperative SVG paths
│   │   │   └── halftone.ts                              # pure path builder (unit tested)
│   │   └── copy.ts                                      # every non-ASCII / JS-written string, `as const`
│   │
│   ├── auth/                                  # ═══ SURFACE A, the account dialog (spec 40) ═══
│   │   ├── AuthProvider.tsx                             # client — openLogin() / openSignup({url,host})
│   │   ├── AuthDialog.tsx                               # client — <dialog>, showModal via ref
│   │   ├── authReducer.ts                               # the §6 state machine
│   │   ├── useResendCooldown.ts                         # 30 s, "Send a new code in 0:30"
│   │   ├── auth-openers.tsx                             # client — a[href="/login"] + capture form[data-start]
│   │   ├── PasswordField.tsx  CodeInput.tsx  GoogleButton.tsx
│   │   ├── panes/
│   │   │   ├── LoginPane.tsx   SignupPane.tsx  ForgotPane.tsx
│   │   │   └── CodePane.tsx    ResetPane.tsx   DonePane.tsx
│   │   └── strings.ts                                   # the §5 complete string table
│   │
│   └── console/                               # ═══ SURFACE B ═══
│       ├── sprite/ConsoleSprite.tsx                     # 28 <symbol>s, B's set (50 §6.2)
│       ├── providers/
│       │   ├── ConsoleProvider.tsx                      # client — store + seed + 1 s tick + ?url= + ⌘K
│       │   ├── SimulationClock.tsx                      # client — setInterval(tick, 1000)
│       │   └── FirstRunDialog.tsx                       # client — the ?url= "Your first monitor" flow
│       ├── overlays/
│       │   ├── DialogHost.tsx                           # client — the single <dialog id="dlg"> portal
│       │   ├── Dialog.tsx       ConfirmDialog.tsx
│       │   └── Toaster.tsx                              # client — #toasts, 5200 ms
│       ├── shell/
│       │   ├── Sidebar.tsx      Scrim.tsx               # .scrim MUST be .side's next sibling
│       │   ├── TopBar.tsx       Breadcrumbs.tsx         SearchButton.tsx
│       │   ├── CommandPalette.tsx                       # client — 4 sources, cap 9, .pal-i.on
│       │   ├── DemoDialog.tsx                           # client — candidate selection is pure
│       │   └── BareHeader.tsx                           # server — .bare-top (BRAND + ThemeToggle)
│       ├── kit/                                         # B-only primitives (console + bare)
│       │   ├── PageHead.tsx     Card.tsx        Tabs.tsx       Table.tsx
│       │   ├── EmptyState.tsx   Stat.tsx        StatGrid.tsx   Segmented.tsx
│       │   ├── KeyValue.tsx     Meter.tsx       Timeline.tsx   UptimeBars.tsx
│       │   ├── Note.tsx         Avatar.tsx      Row.tsx        Stack.tsx
│       │   ├── Dot.tsx          Strip.tsx       Waterfall.tsx  Plot.tsx
│       │   ├── Beats.tsx        RegionRow.tsx   AlertBanner.tsx CopyRow.tsx
│       │   ├── EventLog.tsx     Shot.tsx        WeeklyBars.tsx WorldMap.tsx
│       │   ├── DayBars.tsx      LiveDuration.tsx IconButton.tsx
│       │   ├── form/
│       │   │   ├── Form.tsx     Field.tsx       TextField.tsx  SelectField.tsx
│       │   │   ├── TextareaField.tsx  CheckGroupField.tsx  FormFooter.tsx
│       │   │   └── useFormErrors.ts
│       │   └── index.ts
│       ├── monitors/
│       │   ├── MonitorsView.tsx        MonitorsSummary.tsx   MonitorsToolbar.tsx
│       │   ├── MonitorsTable.tsx       monitor-columns.tsx
│       │   ├── MonitorDetailView.tsx   MonitorStats.tsx      TypeCard.tsx
│       │   ├── ChecksTable.tsx         LastLine.tsx
│       │   ├── MonitorForm.tsx         readMonitor.ts        useProbeTest.ts
│       │   └── monitors.copy.ts
│       ├── incidents/
│       │   ├── IncidentsView.tsx       IncidentsStats.tsx    IncidentsTable.tsx
│       │   ├── IncidentDetailView.tsx  IncidentTimeline.tsx  Evidence.tsx
│       │   ├── WhoWasTold.tsx          EscalationLadder.tsx
│       │   └── incidents.copy.ts
│       ├── maintenance/{MaintenanceView.tsx,WindowForm.tsx,maintenance.copy.ts}
│       ├── oncall/
│       │   ├── SchedulesView.tsx  ScheduleCard.tsx  NextShift.tsx
│       │   ├── ScheduleForm.tsx   OverrideForm.tsx
│       │   ├── PoliciesView.tsx   PolicyCard.tsx    PolicyEditor.tsx   policy-draft.ts
│       │   ├── ContactsView.tsx   ContactForms.tsx  VerifyCodeForm.tsx
│       │   └── oncall.copy.ts
│       ├── integrations/{IntegrationsView.tsx,IntegrationForm.tsx,NineChannels.tsx,integrations.copy.ts}
│       ├── status-pages/
│       │   ├── StatusPagesView.tsx  StatusPageCard.tsx  PagePreview.tsx
│       │   ├── PageForm.tsx         UpdateForm.tsx      DomainForm.tsx
│       │   └── status-pages.copy.ts
│       ├── insights/
│       │   ├── OverviewView.tsx  HealthByGroup.tsx
│       │   ├── TrendsView.tsx    DetectAckRecover.tsx
│       │   ├── MapView.tsx       ReportsView.tsx   ReportForm.tsx
│       │   ├── insights-math.ts                         # half-open windows, UPPER median
│       │   └── insights.copy.ts
│       ├── assistant/
│       │   ├── AssistantView.tsx  Transcript.tsx  Turn.tsx  PlanBlock.tsx  Composer.tsx
│       │   ├── answer.ts                                # the 6-branch intent parser (pure, tested)
│       │   ├── suggestions.ts
│       │   └── assistant.copy.ts
│       ├── settings/
│       │   ├── TeamTab.tsx  KeysTab.tsx  CodeTab.tsx  SsoTab.tsx
│       │   ├── AuditTab.tsx PlanTab.tsx  GroupsTab.tsx PlanCards.tsx
│       │   ├── InviteForm.tsx  KeyForm.tsx  SsoForm.tsx  GroupForm.tsx  ReportForm.tsx
│       │   ├── code-samples.ts                          # whitespace-exact <pre> payloads
│       │   └── settings.copy.ts
│       ├── missing/MissingView.tsx                      # VIEWS.missing, verbatim copy
│       └── public/
│           ├── PlansView.tsx                            # server
│           ├── PublicStatusPage.tsx  StatusBanner.tsx  ComponentRow.tsx  UpdatesList.tsx
│           ├── UpdatedAt.tsx                            # client — hms(now()) only
│           ├── SubscribeForm.tsx                        # client
│           ├── AcknowledgeView.tsx  AcknowledgeButton.tsx   # client button only
│           └── public.copy.ts
│
└── app/                                       # ═══ ROUTES ONLY — no logic, no markup, no CSS ═══
    ├── icon.svg                               # 48×48 brand mark (replaces app/favicon.ico — DELETE that)
    ├── apple-icon.png
    ├── robots.ts
    ├── sitemap.ts
    ├── not-found.tsx                          # renders its OWN <html>/<body>; server + <Link> only
    ├── global-error.tsx                       # "use client"; own <html>/<body>; React <title>; NO metadata
    ├── fonts.ts                               # the three next/font calls, module scope, shared
    ├── metadata.ts                            # shared Metadata/Viewport fragments (icons, theme-color)
    │
    ├── (site)/                                # ═══ ROOT LAYOUT #1 — surface A ═══
    │   ├── layout.tsx                         # <html>/<body>, ThemeScript, styles/site/index.css,
    │   │                                      #   SiteSprite, SkipLink, LiveRegion, SiteNav,
    │   │                                      #   SiteFooter, Dock, AuthProvider + AuthDialog
    │   ├── error.tsx                          # "use client"; { error: unknown; retry: () => void }
    │   ├── page.tsx                           # "/" — the whole marketing page
    │   ├── opengraph-image.tsx
    │   └── login/page.tsx                     # "/login" — same page, dialog opens on `login`
    │
    └── (app)/                                 # ═══ ROOT LAYOUT #2 — surface B ═══
        ├── layout.tsx                         # <html>/<body>, ThemeScript, styles/app/index.css,
        │                                      #   ConsoleSprite, SkipLink, {children}, <Toaster/>, <NoScript/>
        ├── error.tsx                          # "use client"
        │
        ├── (console)/
        │   ├── layout.tsx                     # ConsoleProvider > div.app > Sidebar + Scrim +
        │   │                                  #   div.main > TopBar + main#main.page > {children}
        │   │                                  #   + DialogHost + SimulationClock + FirstRunDialog
        │   ├── loading.tsx
        │   ├── not-found.tsx                  # MissingView INSIDE the shell (notFound() target)
        │   ├── error.tsx
        │   ├── monitors/
        │   │   ├── page.tsx       loading.tsx
        │   │   └── [id]/page.tsx  [id]/loading.tsx
        │   ├── incidents/
        │   │   ├── page.tsx       loading.tsx
        │   │   └── [id]/page.tsx  [id]/loading.tsx
        │   ├── maintenance/page.tsx
        │   ├── on-call/
        │   │   ├── layout.tsx                 # PageHead + <Tabs base="on-call">
        │   │   ├── page.tsx                   # Schedules
        │   │   ├── policies/page.tsx
        │   │   └── contacts/page.tsx
        │   ├── integrations/page.tsx
        │   ├── status-pages/page.tsx
        │   ├── insights/
        │   │   ├── layout.tsx                 # PageHead + <Tabs base="insights">
        │   │   ├── page.tsx                   # Overview
        │   │   ├── trends/page.tsx
        │   │   ├── map/page.tsx
        │   │   └── reports/page.tsx
        │   ├── assistant/page.tsx
        │   └── settings/
        │       ├── layout.tsx                 # PageHead + <Tabs base="settings">
        │       ├── page.tsx                   # Team
        │       ├── keys/page.tsx   code/page.tsx   sso/page.tsx
        │       └── audit/page.tsx  plan/page.tsx   groups/page.tsx
        │
        └── (bare)/
            ├── layout.tsx                     # div.bare > BareHeader  (NO store, NO shell)
            ├── plans/page.tsx                 # main.bare-in.wide#main
            ├── status/[slug]/
            │   ├── page.tsx       loading.tsx
            └── ack/[id]/
                ├── page.tsx       loading.tsx
```

**Deleted from the scaffold:** `app/favicon.ico` (so `app/icon.svg` is the only icon),
`app/layout.tsx`, `app/page.tsx`, `app/globals.css`, `public/{file,globe,next,vercel,window}.svg`.
`temp/` is moved to `docs/reference/`.

**No `src/`** — forbidden by `nextjs-16-notes.md` §7. **No `_components/`** — `app/` stays a
sitemap. **Exactly one barrel** per kit directory (`components/kit`, `features/site/kit`,
`features/console/kit`, `lib/api/contracts`); everything else is imported by path so Turbopack
can never pull a marketing section into a console chunk.

---

## 3. Route map

Legend — **Shell** = prerendered static HTML. **Hole** = Suspense-wrapped subtree resolved at
request time.

| Next.js route | Old hash route | Root layout | Nested layout | Rendering strategy | Suspense boundaries |
|---|---|---|---|---|---|
| `/` | `index.html` | `(site)` | — | **Fully static.** No `io()`, no runtime API, no `Date`. Every value is a build-time constant | **None — by design.** A boundary here means something dynamic leaked in |
| `/login` | `a[href="/login"]` → `open("login")` | `(site)` | — | Fully static; the same page, dialog auto-opens on the `login` pane | none |
| `/monitors` | `#`, `#/`, `#/monitors`, `#/login`, `#/signup`, `#/invite` | `(app)` | `(console)` | **Static shell** (header, toolbar chrome, table head). Body is client-store driven | `loading.tsx` |
| `/monitors/[id]` | `#/monitors/{id}` | `(app)` | `(console)` | **Static.** The page does **not** await `params`; `MonitorDetailView` reads `useParams()` | `loading.tsx` |
| `/incidents` | `#/incidents` | `(app)` | `(console)` | Static shell | `loading.tsx` |
| `/incidents/[id]` | `#/incidents/{id}` | `(app)` | `(console)` | Static (`useParams()`) | `loading.tsx` |
| `/maintenance` | `#/maintenance` | `(app)` | `(console)` | Static shell | inherited |
| `/on-call` | `#/on-call` | `(app)` | `(console)` → `on-call` | Static shell + tabs | inherited |
| `/on-call/policies` | `#/on-call/policies` | `(app)` | …same | Static shell | inherited |
| `/on-call/contacts` | `#/on-call/contacts` | `(app)` | …same | Static shell | inherited |
| `/integrations` | `#/integrations` | `(app)` | `(console)` | Static shell | inherited |
| `/status-pages` | `#/status-pages` | `(app)` | `(console)` | Static shell | inherited |
| `/insights` | `#/insights` | `(app)` | `(console)` → `insights` | Static shell + tabs | inherited |
| `/insights/trends` · `/map` · `/reports` | `#/insights/{a}` | `(app)` | …same | Static shell | inherited |
| `/assistant` | `#/assistant` | `(app)` | `(console)` | Static shell | inherited |
| `/settings` | `#/settings` | `(app)` | `(console)` → `settings` | Static shell + tabs | inherited |
| `/settings/{keys,code,sso,audit,plan,groups}` | `#/settings/{a}` | `(app)` | …same | Static shell | inherited |
| `/plans` | `#/plans` (bare, **wide**) | `(app)` | `(bare)` | **Fully static** — `PLANS`/`PRICE`/`PLAN_ROWS` are constants | none |
| `/status/[slug]` | `#/status/{slug}` | `(app)` | `(bare)` | Static shell + **one hole**. The hole calls a `'use cache'` reader keyed on `slug`, `cacheLife("minutes")`, `cacheTag("status-page:"+slug)` | **1** — `loading.tsx` around the `await params` subtree. `<UpdatedAt/>` is a separate client island |
| `/ack/[id]` | `#/ack/{incidentId}` | `(app)` | `(bare)` | Static shell + **one hole**. **Zero side effects on GET** | **1** — `loading.tsx`. Only `<AcknowledgeButton>` mutates, with `via: "link"` |
| `/invite`, `/signup` | `#/invite`, `#/signup` | — | — | `next.config.ts` `redirects()` → `/monitors` | n/a |
| unknown URL (`/wat`, `/monitors/a/b`) | `#/wat` → `VIEWS.missing` in the shell | — | — | Root `app/not-found.tsx`, own `<html>/<body>`, **HTTP 404** **[verified]** | none |
| missing record (`/monitors/nope`) | — | `(app)` | `(console)` | `notFound()` from the client view → `(console)/not-found.tsx` renders `MissingView` inside the shell | inherited |

### Routing rules this codebase follows

1. **No catch-all route anywhere.** A `[...rest]` at a group root swallows every unmatched URL in
   the whole app and returns **200** **[verified]**, making `app/not-found.tsx` dead code and
   serving an authenticated shell to crawlers for `/pricingg`. Recorded deviation: unknown
   *top-level* URLs 404 at the root; unknown *console* sub-paths and missing records still render
   the exact `VIEWS.missing` empty state inside the shell, via `notFound()` +
   `(console)/not-found.tsx`. The `cap(segment) · Upcause` title is dropped.
2. **`notFound()` inside a streamed hole returns HTTP 200** **[verified]** — the static shell has
   already flushed. So `/status/[slug]` with an unknown slug renders the design's own
   "not found" body (spec 54 §12.2) and does **not** call `notFound()`. Same behaviour as the
   source; no status-code promise we cannot keep.
3. **No parallel routes, no intercepting routes, no `default.tsx`.** The source's modals carry no
   URL state (`ask()` is a promise-shaped confirm, `monitorForm()` is a stateful wizard). Every
   parallel slot would need a `default.tsx` or the build fails, for zero behavioural gain.
   (`/monitors/[id]` opened from the list is a legitimate future `(.)` candidate — flagged, not now.)
4. **Legacy `#/…` links**: `<LegacyHashRedirect>` — a zero-render client component in
   `(app)/layout.tsx` that, once on mount, maps `#/x/y` → `/x/y`, maps
   `#/{login,signup,invite}` → `/monitors`, then `history.replaceState`s the hash away.
   `GONE = [login, signup, invite]` therefore still resolves.
5. **`PageProps` / `LayoutProps` literals exclude route groups.** `app/(site)/layout.tsx` and
   `app/(app)/layout.tsx` are **both** `LayoutProps<'/'>` — they compile without collision
   **[verified]**. `app/(app)/(bare)/status/[slug]/page.tsx` is `PageProps<'/status/[slug]'>`.
6. **Metadata.** `(app)/layout.tsx` sets
   `title: { template: "%s · Upcause", default: "Upcause" }`; every console page exports a static
   `metadata = { title: LABEL[page] }` → `Monitors · Upcause`. `(site)/layout.tsx` sets the
   absolute marketing title and description verbatim from 00 §2.1. No `generateMetadata` anywhere
   in v1 — an awaited catch-all/`params` read in `generateMetadata` is a hard build failure under
   `cacheComponents` and `loading.tsx` does not cover it **[verified]**.
7. **`viewport`** is a separate static `export const viewport: Viewport` in both root layouts:
   `{ width:"device-width", initialScale:1, viewportFit:"cover", themeColor:"#0a0a0a",
   colorScheme:"dark light" }`. Never `metadata.themeColor`. **No `generateViewport`** — so the
   "viewport cannot stream" trap never fires. The theme toggle rewrites `theme-color` at runtime.
8. **Prefetch.** Default (`"auto"`) everywhere; `partialPrefetching` gives one reusable App Shell
   per route. **No `<Link prefetch={true}>` anywhere** — it costs a server render per link.
   Table rows use `prefetch={active ? null : false}` via `HoverPrefetchLink`.
9. `app/(site)` and `app/(app)` are separate root layouts, so **`/` → `/monitors` is a full page
   load**. Intended; it is what the source does.

---

## 4. CSS and theming strategy

### 4.1 The decision

> **Port the bespoke CSS verbatim as ordered global sheets, one per surface. Use `@theme inline`
> for tokens only. Use cascade layers to make order a declaration. Use CSS Modules only for
> components that do not exist in the design.**

Why not CSS Modules for the ported CSS: **[measured]** 24 % of marketing rules and 31 % of
console rules use a construct Modules cannot express without `:global()` — element selectors
(`kbd`, `dialog`, `pre .c`), id selectors (`#toasts`, `#dlg`, `#sim`, `#ch-ico`, `#toggle`),
89 `html[data-theme=…]` / `html:not(.js)` / `html[data-hero=…]` ancestors, compound state
matrices (`.demo.s4:not(.s5):not(.fixing):not(.sent) .fix-go`), and cross-component composition
(`<article class="bc bc-top b7 r2 box">`, `.setup .bc-v`, `.b5/.b7/.b12/.r2` which must follow
`.bc` in source order). Modules also hash `@keyframes` names, and there are **21 of them**
**[measured]**, several referenced across sheets (`.hc` reuses `hp-bob` from the paper block).
That is ~250 hand-written escape hatches on 1,540 lines of hand-tuned CSS, for a collision-safety
property we get for free: each surface is one authored stylesheet in its own document, so by
construction it has no internal collisions, and the cross-surface collisions (71 shared names) are
eliminated by the two root layouts.

### 4.2 Cascade layers — verified emitted order

`styles/globals.css` is the whole manifest. It is imported by **both** root layouts.

```css
/* styles/globals.css — order is load-bearing. No auto-sorter may touch this file. */
@layer upc.reset, upc.primitives, upc.text, upc.surface, upc.section, upc.backdrop,
       theme, utilities, upc.motion;

/* Tailwind WITHOUT preflight: the design ships its own complete reset and the two disagree
   on button, svg, ul/ol and heading margins. Importing preflight is a silent regression. */
@import "tailwindcss/theme.css"     layer(theme);
@import "tailwindcss/utilities.css" layer(utilities);

/* UNLAYERED on purpose: `@custom-variant` cannot be nested, so a layered @import of this
   file is a hard build error. Tokens are custom properties; they do not need a layer. */
@import "./tokens.css";

@import "./reset.css"       layer(upc.reset);
@import "./primitives.css"  layer(upc.primitives);
@import "./text.css"        layer(upc.text);

/* UNLAYERED: @keyframes are not cascaded, and the names must stay global and unhashed. */
@import "./keyframes.css";

@import "./motion.css"      layer(upc.motion);
```

Each root layout then imports exactly one surface sheet after `globals.css`:
`app/(site)/layout.tsx` → `styles/site/index.css`; `app/(app)/layout.tsx` → `styles/app/index.css`.
Those files are pure `@import` manifests whose entries carry `layer(upc.surface)`,
`layer(upc.section)` or `layer(upc.backdrop)` and are listed **in source order**.

**[verified]** emitted layer order in the production bundle:

```
properties → upc.reset → upc.primitives → upc.text → upc.surface → upc.section
           → upc.backdrop → theme → utilities → upc.motion
```

with no preflight present, and `bg-card`, `rounded-r4`, `ease-brand`, `light:bg-bg` all generated.
Tailwind rewrites the `@layer` *statement* into fragments as it inlines imports, but the resulting
sequence is exactly the declared one — **provided the `@import … layer(x)` lines appear in the
same order as `x` appears in the statement.** That invariant is the one thing `css-contract.md`
forbids changing.

Consequences:
- `upc.section` (ported section CSS) always beats `upc.primitives` (the shared kit).
- `upc.backdrop` (`<style id="upcause-backdrop">`, `#upcause-hero`, `#upcause-nav`,
  `#upcause-auth`) always beats `upc.section`. This reproduces the source's five-block order
  **without** depending on bundler chunk order, which the Next docs warn can differ dev vs prod.
- Tailwind utilities beat everything except `upc.motion` — the intended escape-hatch semantics.
- `upc.motion` is last. It also keeps its `!important`; do not remove it on the theory that
  layers now suffice (the marketing block only works because of `!important`, per spec 12 §1.3).

### 4.3 `styles/tokens.css` — exact planned contents

```css
/* ── 1. Themed tokens: the UNION of A and B (00 §4.2). Declaration order follows A. ── */
:root{
  --bg:#0a0a0a; --card:#101010; --well:#0c0c0c; --tile:#171717; --float:#1d1d1d;
  --s3:#1e1e1e; --s4:#292929; --ol:#1f1f1f; --ol2:#343434;
  --t1:#f3f3f2; --t2:#c9c9c7; --t3:#9b9b98; --t4:#878784;
  --up:#3dd68c; --warn:#ffc53d; --down:#ff6369;
  --upc:61,214,140; --warnc:255,197,61; --downc:255,99,105; --ink:255,255,255;
  --bgc:10,10,10;
  --hl:rgba(255,255,255,.05); --lift:rgba(255,255,255,.04);
  --tile-sh:0 0 0 1px rgba(255,255,255,.07);
  --float-sh:0 0 0 1px rgba(255,255,255,.1),0 16px 36px -14px rgba(0,0,0,.9);
  --bf:#f3f3f2; --bf-t:#0a0a0a; --bf-h:#fff;
  --ph-sh:rgba(0,0,0,.8);
  --glow-band:linear-gradient(115deg,#071510 0%,#0a3d29 30%,#0f6b49 56%,#1fa766 80%,#9cf06a 100%);
  --endc:61,214,140;
  /* static, never themed */
  --r1:6px; --r2:8px; --r3:10px; --r4:14px;
  --serif:"Newsreader","Iowan Old Style","Palatino Linotype",Georgia,serif;
  --sans:"Geist","Inter",ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;
  --mono:"Geist Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --ios:-apple-system,BlinkMacSystemFont,"SF Pro Text","Geist","Segoe UI",Roboto,sans-serif;
  --ease:cubic-bezier(.23,1,.32,1);
}

/* ── 2. Light is an ATTRIBUTE override, never prefers-color-scheme. Verbatim from 00 §4.2. ── */
html[data-theme="light"]{
  color-scheme:light;
  --bg:#f5f5f4; --card:#fafaf9; --well:#f0f0ee; --tile:#fff; --float:#fff;
  --s3:#ebebe8; --s4:#dfdfdc; --ol:#e4e4e1; --ol2:#c9c9c5;
  --t1:#111110; --t2:#333331; --t3:#5b5b58; --t4:#686865;
  --up:#0a7341; --warn:#946000; --down:#c0272f;
  --upc:10,115,65; --warnc:148,96,0; --downc:192,39,47; --ink:17,17,16;
  --bgc:245,245,244;
  --hl:rgba(255,255,255,.9); --lift:rgba(255,255,255,.8);
  --tile-sh:0 0 0 1px rgba(17,17,16,.09),0 1px 2px rgba(17,17,16,.04);
  --float-sh:0 0 0 1px rgba(17,17,16,.1),0 14px 30px -14px rgba(17,17,16,.28);
  --bf:#111110; --bf-t:#fff; --bf-h:#2e2e2c;
  --ph-sh:rgba(17,17,16,.45);
  --glow-band:linear-gradient(115deg,#f4fbf7 0%,#dff7e8 34%,#b9f0cd 62%,#7fe3a8 84%,#3dd68c 100%);
  --endc:31,167,102;
}

/* ── 3. The ONLY @theme block in the repo. `inline` because every value is a var(). ── */
@theme inline{
  --font-sans:  var(--font-geist-sans);
  --font-mono:  var(--font-geist-mono);
  --font-serif: var(--font-newsreader);
  --font-ios:   var(--ios);

  --color-bg:var(--bg);       --color-card:var(--card);   --color-well:var(--well);
  --color-tile:var(--tile);   --color-float:var(--float);
  --color-s3:var(--s3);       --color-s4:var(--s4);
  --color-ol:var(--ol);       --color-ol2:var(--ol2);
  --color-t1:var(--t1);       --color-t2:var(--t2);
  --color-t3:var(--t3);       --color-t4:var(--t4);
  --color-up:var(--up);       --color-warn:var(--warn);   --color-down:var(--down);
  --color-bf:var(--bf);       --color-bf-t:var(--bf-t);   --color-bf-h:var(--bf-h);

  --radius-r1:var(--r1); --radius-r2:var(--r2); --radius-r3:var(--r3); --radius-r4:var(--r4);
  --shadow-tile:var(--tile-sh); --shadow-float:var(--float-sh);
  --ease-brand:var(--ease);

  --breakpoint-xs:561px;  --breakpoint-sm:721px;  --breakpoint-md:901px;
  --breakpoint-lg:1001px; --breakpoint-xl:1101px; --breakpoint-2xl:1301px;
}

/* ── 4. Dark is the default. Light is the variant. There is deliberately NO `dark:` variant:
       `:not([data-theme="light"])` matches every element, not just <html>, so a `dark:` variant
       written that way is live in BOTH themes. Use `light:` or plain CSS. ── */
@custom-variant light (&:where([data-theme="light"], [data-theme="light"] *));
```

**Never in `@theme`** — bare RGB triples and composite values Tailwind cannot make a sane utility
from, all consumed as `rgba(var(--x), .n)`:
`--upc --warnc --downc --ink --bgc --endc --hl --lift --ph-sh --glow-band --land`.
They stay raw custom properties and every `rgba(var(--ink),.06)` stays hand-written CSS.
**`--land` is a 4-component list used as `rgba(var(--land))` with no extra alpha.**

### 4.4 The rest of the global sheet, exactly

| File | Layer | Contents |
|---|---|---|
| `reset.css` | `upc.reset` | `*,*::before,*::after{box-sizing:border-box}`; `h1,h2,h3,p,ul,ol,dl,dd,figure,pre{margin:0}`; `ul,ol{padding:0;list-style:none}`; `svg{display:block}`; `::selection{background:var(--t1);color:var(--bg)}`; `html{background:var(--bg);color-scheme:dark;-webkit-text-size-adjust:100%}`; `a{color:inherit}`; `button,input,select,textarea{font:inherit;color:inherit}`; `[hidden]{display:none!important}`; `.sr`, `.skip`, `.skip:focus` (A §5.5, used globally) |
| `primitives.css` | `upc.primitives` | **Only the A∩B byte-identical set** (00 §6.3 bottom row): `.box` (base, no shadow), `.tile`, `.chip`, `.tag`, `.tag i`, `.tag.ok/.warn/.bad`, `.ic`, `.ic.solid`, `.chip .ic`, `.btn .ic`, `.spin`, `.btn`, `.btn:active`, `.btn-f(+hover)`, `.btn-t(+hover)`, `.btn-s`, `.brand`, `.mark`, `.mark svg`, `.mark-u`, `.mark-hat`, `.brand:hover .mark-hat`, `.word`, `.theme/.iconb/.x`, `html[data-theme="light"] .t-sun, html:not([data-theme="light"]) .t-moon{display:none}` |
| `text.css` | `upc.text` | **Only the byte-identical text utilities**: `.mono`, `.ok`, `.bad`, `.warn`. `.lab`, `.lede`, `.lede2`, `.micro` are **surface-specific** and live in each surface's `01-base.css` — they have no shared definition, so a shared rule would be dead code |
| `keyframes.css` | — (unlayered) | All 21, global and unhashed: `rise turn prog evin ring ringw dash blink tick dawn au-a au-b au-c twinkle travel alarm hp-bob hp-scan hp-wave hc-drift auth-dim`. **`@keyframes turn{to{transform:rotate(360deg)}}`** — read from both reference files **[verified]**, no longer UNCLEAR |
| `motion.css` | `upc.motion` | `@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}` — keep `!important` |

`.box` keeps A's flat base here. The `box-shadow:inset 0 1px 0 var(--hl)` is added by
`styles/app/01-base.css` (B line 87) **and** by `styles/site/07-backdrop-override.css`
(A line 1013) — both sources arrive at the same computed value **[verified]**, and this way each
sheet is byte-faithful to its own source with no judgement call.

### 4.5 Theming, with no flash

- `lib/theme/theme-boot.ts` exports the boot script as **one string** — the single source of
  truth, shared by both root layouts through `<ThemeScript hero="pixel" | undefined />`.
- Rendered as a raw `<script dangerouslySetInnerHTML>` as the **first child of `<head>`**, before
  the stylesheet. **Never** a `useEffect`. `(site)` passes `hero="pixel"` so the script also sets
  `data-hero="pixel"` and `classList.add("js")`; `(app)` does not.
- `<html lang="en" data-theme="dark" suppressHydrationWarning>` — SSR'd dark, rewritten pre-paint.
  `suppressHydrationWarning` is **required** on `<html>` because the script mutates attributes and
  classes React owns.
- `(site)` also carries `data-scroll-behavior="smooth"` (Next 16 no longer overrides a global
  smooth scroll).
- `localStorage` key is exactly `"upcause-theme"`, read in `try/catch`, honouring only the
  literals `"dark"` and `"light"`.
- `html{color-scheme:dark}` is hard-coded; the light block re-declares `color-scheme:light`.
- `ThemeToggle` renders **both** `.t-sun` and `.t-moon`, always. Toggle rule verbatim: next value
  is `"dark"` **only** when the current attribute is literally `"light"`; every other case
  (absent, garbage) → `"light"`. It writes `<meta name="theme-color">` (`#f5f5f4` / `#0a0a0a`) and
  `localStorage` in `try/catch`.
  SSR `aria-label`: `(site)` = `"Switch to the light theme"` (rewritten on mount);
  `(app)` = `"Switch between the dark and the light theme"` (static). One component,
  `labelMode: "rewriting" | "static"`.
- `html:not(.js)` rules therefore keep working verbatim on the marketing surface — no
  `hasMounted` hack needed, because `.js` really is added before first paint.

### 4.6 CSS Modules — convention (for NEW components only)

Modules are used **only** for components that do not exist in the design: `Skeleton`,
`ErrorPanel`, the dev kit gallery, and any future net-new console UI.

- File name `Component.module.css`, co-located with the component.
- Class names `camelCase`, accessed as `s.wrapper` (`import s from "./Component.module.css"`).
- Every module wraps its contents in `@layer upc.section { … }`. **[verified]**: layers inside a
  CSS Module work under the `@tailwindcss/turbopack` `*.css` rule and class names are still
  hashed (`.j0B_pW_hero.j0B_pW_s1:not(.j0B_pW_s2)`), including `:global()` escapes.
- **No `@apply`, no `@reference`, no `@theme`** inside a module. Modules consume tokens as plain
  `var(--t1)`. Tailwind is emitted exactly once, from `styles/globals.css`.
- `next.config.ts`'s turbopack rule stays exactly `{ loaders: ["@tailwindcss/turbopack"],
  as: "*.css" }`. `as: '*.css'` on a `'*.css'` rule leaves `*.module.css` unchanged. Changing
  `as` silently kills CSS Modules.

### 4.7 Inline custom properties

Geometry is data, not CSS: `--w --h --p --d --i --y --r --o --s --room`, `.mk-l` left/top,
`.fall i` widths, `.wbars i` heights, `.ebars i` heights, `.plot` viewBox/paths. All come from a
`*.data.ts` array through `style={}`.

**Do not write `style={{ "--p": .143 } satisfies CSSVars}`** — `satisfies` preserves
object-literal freshness, so excess-property checking still rejects `--p` (TS2353). Use the
helper:

```ts
// lib/css-vars.ts
import type { CSSProperties } from "react";
export type CSSVars = CSSProperties & Record<`--${string}`, string | number>;
/** The only sanctioned way to pass custom properties through React's style prop. */
export const vars = (v: CSSVars): CSSProperties => v;
```

```tsx
<li className="wire" style={vars({ "--p": 0.143 })} />
<i style={vars({ "--w": "71%" })} />
```

Units stay as authored: `--s` is a **length** (`.86px`), `--p` defaults to `0` in CSS only.

### 4.8 Tailwind utilities — policy

Utilities are permitted **only** for layout/spacing/sizing in code that has no authored CSS
counterpart (skeletons, the dev gallery, new console scaffolding). **Zero authored declarations
are converted.** The design's numbers (`13.5px`, `2.6px`, `translateX(-102%)`,
`clamp(-28px,100vh - 875px,200px)`, `gap:1px` over `background:var(--ol)`) are off-scale;
rewriting them as arbitrary-value utilities is lossy and unreviewable against the spec.

### 4.9 Visual-consistency enforcement

1. Nobody outside `components/kit/**` and `features/*/kit/**` may write a primitive class name in
   JSX. ESLint `no-restricted-syntax` on `className` literals matching
   `/\b(btn|box|tile|chip|tag|dot|kv|seg|spin|ic|who|note|bar|tline|ubars)\b/`.
2. No raw hex and no raw px font-size in `features/**`. Exceptions (`.sh-*` light hexes, the
   phone's pinned iOS palette) carry a one-line `eslint-disable` with a reason.
3. `styles/README.md` is a two-column table: authored source section → file. A section with no row
   is an unported section. `scripts/check-css-parity.ts` fails CI when a selector present in
   `docs/reference/*.html` is missing from `styles/**`.
4. `scripts/check-verbatim.ts` asserts the byte-exact artifacts survived: the four noise data URIs
   (`--grain`/`--grain2`, dark/light — `%23g` and `%25` must not be unescaped), the `LAND` path,
   the `\2002\2002` EN-SPACE separator, the hero copy strings, and the curly quotes.
5. `styles/**` is in `.prettierignore`. No formatter, no minifier, no autoprefixer.
6. A dev-only `/__kit` route (gated on `NODE_ENV !== "production"`) renders every primitive in
   every variant in both themes.

### 4.10 Accessibility, as a system property

| Mechanism | Where enforced |
|---|---|
| `:focus-visible` | global `2px solid var(--t1)`; offset **3px** on `(site)`, **2px** on `(app)`. Never overridden |
| Skip link | `<SkipLink href="#main">Skip to content</SkipLink>` in both root layouts; `#main` owned by `lib/a11y/ids.ts`. Uses `:focus`, not `:focus-visible` |
| Live regions | `(site)`: `<p class="sr" id="live" role="status">`, SSR-empty. `(app)`: `#toasts` `role="status" aria-live="polite"`. `#clock-sr` keeps **no** role/aria-live — adding one is a deviation |
| Selected state | `aria-pressed` on `.seg`, channel tabs, vote tiles. Never a class, never upgraded to `role="tab"` |
| Current page | `aria-current` matched on **presence**. Site scroll-spy uses `"location"` and *removes* the attribute when inactive; console nav/tabs use `"page"`. Never `"false"` |
| Validation | `aria-invalid="true"` only; every form `noValidate`; `.errm` always rendered and **truly empty** (`:empty` depends on it — no whitespace inside the tag) |
| Dialogs | native `<dialog>` + `showModal()` via ref. **Never** `open` as a JSX prop |
| Disclosure | native `<details>/<summary>` for the mobile menu, FAQ (`name="faq"` exclusive) and "All 55 features" |
| Landmarks | `aria-label="Main"` / `"Menu"` kept distinct; `nav.crumbs[aria-label="Breadcrumb"]`; `nav.tabs[aria-label="Sections"]` |
| Decorative | `aria-hidden="true"` on both sprites, `#hx`, `.hv-pixel`, `.mark`, every `.ic`, every `.bc-v` **except** `#map`'s, `.dc-plot`, `.hz` |
| Fake controls | `span.btn.fake[aria-hidden="true"]`, `pointer-events:none`, non-focusable |
| Reduced motion | one global `!important` kill switch per surface + `useReducedMotion()` for JS paths. The 10 s escalation simulator **ignores** it, as in the source |
| Forced colors | both `@media (forced-colors:active)` blocks ported; the hidden set is the **union** of their selector lists |

---

## 5. The data layer

```
React component
   └─ useConsole(selector)        features/** never touch `api` directly in the console
        └─ consoleStore           lib/store — framework-free, useSyncExternalStore
             └─ api: UpcauseApi   ◄────────── THE SEAM (one file)
                  ├─ createMockApi({ clock })      lib/api/mock      (today)
                  └─ createHttpApi({ baseUrl })    lib/api/http      (when the backend exists)

Server Components (/status/[slug], /ack/[id]) call lib/api/server.ts, which calls the same seam
inside a `use cache` scope.
```

Three invariants, all lint-enforced:
- Nothing outside `lib/api/` may import `@/lib/api/mock/*` or `@/lib/api/http/*`.
- The contracts are **transport-free**: no `Response`, no `fetch`, no `Request`, no React.
- `UpcauseApi` is **isomorphic** — safe in a Server Component and in the browser. That is what
  makes "move this route to the server later" a 15-line change.

### 5.1 `lib/api/contracts/result.ts`

```ts
export type ErrorCode =
  | "network"      // the transport itself failed; status === 0
  | "unauthorized" | "forbidden" | "not_found" | "conflict"
  | "validation"   | "rate_limited" | "server" | "not_implemented" | "unknown";

export interface ApiError {
  readonly code: ErrorCode;
  /** HTTP status. 0 means the network failed — this selects FAILED in the auth copy fallback. */
  readonly status: number;
  /** Server-supplied, already user-presentable. "" when absent. Never a stack trace. */
  readonly message: string;
  /** Field-level problems keyed by form field name; "_" is the form-level slot. */
  readonly fields?: Readonly<Record<string, string>>;
}

export type Ok<T> = { readonly ok: true;  readonly data: T };
export type Err   = { readonly ok: false; readonly error: ApiError };
export type Result<T> = Ok<T> | Err;

export const ok  = <T,>(data: T): Ok<T> => ({ ok: true, data });
export const err = (
  code: ErrorCode, status: number, message = "", fields?: Record<string, string>,
): Err => ({ ok: false, error: { code, status, message, fields } });
export const isOk = <T,>(r: Result<T>): r is Ok<T> => r.ok;

export interface Page<T> { readonly items: readonly T[]; readonly cursor: string | null; readonly total: number }
```

**Errors are returned, never thrown.** Three reasons, all from the specs: a thrown error loses its
prototype and custom props crossing a `use cache` / RSC serialization boundary
(`nextjs-16-notes.md` §1); the auth layer requires a three-way, status-dependent message fallback
(`error.message` → endpoint-specific → `FAILED`); and `need('member')` denials are expected
control flow, not exceptions.

### 5.2 `lib/clock.ts`

```ts
export type Ms = number;

export interface Clock {
  now(): Ms;
  /** IANA timezone. seed(), schedules, windows and reports store this. */
  timeZone(): string;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  timeZone: () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
};

export const frozenClock = (at: Ms, tz = "UTC"): Clock => ({ now: () => at, timeZone: () => tz });

/** Floor to the minute so a `use cache` scope produces a stable, cacheable value. */
export const quantise = (c: Clock, ms = 60_000): Clock =>
  ({ now: () => Math.floor(c.now() / ms) * ms, timeZone: c.timeZone });
```

`lib/clock.ts`, `lib/format/**` and `lib/api/mock/**` are the **only** places allowed to touch
`Date.now()` / `new Date()` / `Math.random()`; everywhere else it is an ESLint error.

### 5.3 `lib/api/contracts/wire.ts` + `lib/api/codecs.ts` — the serialization rule

```ts
// contracts/monitor.ts — DOMAIN keeps Infinity, because the engine arithmetic relies on it.
export interface Outage {
  from: Ms;
  /** Infinity while the outage is still open. */
  to: Ms | typeof Infinity;
  cause: CauseCode;
  sev: Severity;
  /** true only for outages created live by the demo engine. */
  live?: boolean;
}

// contracts/wire.ts — WIRE never carries Infinity. JSON, the RSC payload and `use cache`
// all destroy it; `null` is the only representation that survives every boundary.
export interface OutageDto { from: number; to: number | null; cause: string; sev: Severity; live?: boolean }

// codecs.ts — the SINGLE conversion point. Nothing else may know about this.
export const decodeOutage = (d: OutageDto): Outage =>
  ({ ...d, to: d.to ?? Infinity, cause: d.cause as CauseCode });
export const encodeOutage = (o: Outage): OutageDto =>
  ({ ...o, to: Number.isFinite(o.to) ? (o.to as number) : null });
```

Any value that crosses a Server→Client or `use cache` boundary is a `*Dto`. Any value the engine
computes on is a domain type. `codecs.ts` is the border.

### 5.4 `lib/api/contracts/queries.ts` — frozen now so shapes survive the backend

```ts
export interface MonitorQuery {
  q?: string;
  status?: "all" | MonitorStatus;
  type?: "all" | MonitorType;
  group?: "all" | string;
  cursor?: string;
  limit?: number;
}
export interface IncidentQuery { q?: string; state?: "all" | IncidentState; cursor?: string; limit?: number }
export interface CheckQuery    { monitor: string; count: number; region?: "all" | RegionId }
export interface ChartQuery    { monitor: string; range: RangeKey; region: "all" | RegionId }
export interface UptimeQuery   { monitor: string; days: number }
export interface AuditQuery    { via?: "all" | AuditVia; cursor?: string; limit?: number }
export interface InsightsQuery { from: Ms; to: Ms }
```

### 5.5 `lib/api/contracts/api.ts` — the contract that does not change

```ts
import type { Result, Page } from "./result";

export interface MonitorRepository {
  list(q?: MonitorQuery):                      Promise<Result<Page<Monitor>>>;
  get(id: string):                             Promise<Result<Monitor>>;
  create(input: MonitorInput):                 Promise<Result<Monitor>>;
  /** `target` is immutable on edit: the server force-restores old.target. */
  update(id: string, input: MonitorPatch):     Promise<Result<Monitor>>;
  remove(id: string):                          Promise<Result<void>>;
  pause(id: string, paused: boolean):          Promise<Result<Monitor>>;
  /** Synthetic today; a real probe run later. Same contract either way. */
  probe(input: MonitorInput):                  Promise<Result<ProbeOutcome>>;
  checks(q: CheckQuery):                       Promise<Result<readonly Check[]>>;
  beats(id: string, count: number):            Promise<Result<readonly Beat[]>>;
  chart(q: ChartQuery):                        Promise<Result<ChartSeries>>;
  uptime(q: UptimeQuery):                      Promise<Result<number | null>>;
  /** Exactly 90 entries, oldest → newest. */
  dayBars(ids: readonly string[]):             Promise<Result<readonly DayBar[]>>;
}

export interface IncidentRepository {
  list(q?: IncidentQuery):                     Promise<Result<Page<Incident>>>;
  get(id: string):                             Promise<Result<IncidentDetail>>;
  /** POST /v1/incidents/{id}/acknowledge — one ack covers the whole alert group. */
  acknowledge(id: string, via: ViaCode):       Promise<Result<readonly Incident[]>>;
  resolveAll():                                Promise<Result<readonly Incident[]>>;
  ledger(group: string):                       Promise<Result<readonly Notification[]>>;
  evidence(id: string):                        Promise<Result<readonly Check[]>>;
}

export interface OncallRepository {
  schedules():                                        Promise<Result<readonly Schedule[]>>;
  putSchedule(i: ScheduleInput):                      Promise<Result<Schedule>>;
  deleteSchedule(id: string):                         Promise<Result<void>>;
  addOverride(sid: string, o: OverrideInput):         Promise<Result<Schedule>>;
  deleteOverride(sid: string, oid: string):           Promise<Result<Schedule>>;
  /** Computed, never stored. Uses the VIEWER's timezone, not schedule.tz. */
  shiftAt(sid: string, at: Ms):                       Promise<Result<Shift | null>>;
  policies():                                         Promise<Result<readonly Policy[]>>;
  /** Enforces the default-policy invariants (54 §10.3). */
  putPolicy(i: PolicyInput):                          Promise<Result<readonly Policy[]>>;
  deletePolicy(id: string):                           Promise<Result<void>>;
  contacts():                                         Promise<Result<readonly ContactMethod[]>>;
  addContact(c: ContactInput):                        Promise<Result<ContactMethod>>;
  sendCode(contactId: string):                        Promise<Result<void>>;
  verifyContact(contactId: string, code: string):     Promise<Result<ContactMethod>>;
  deleteContact(id: string):                          Promise<Result<void>>;
}

export interface StatusPageRepository {
  pages():                                          Promise<Result<readonly StatusPage[]>>;
  upsertPage(i: StatusPageInput):                   Promise<Result<StatusPage>>;
  deletePage(id: string):                           Promise<Result<void>>;
  postUpdate(pid: string, i: UpdateInput):          Promise<Result<StatusPage>>;
  addDomain(pid: string, i: DomainInput):           Promise<Result<StatusPage>>;
  deleteDomain(pid: string, did: string):           Promise<Result<StatusPage>>;
  /** Must NOT reveal whether the address was already on the list. */
  subscribe(slug: string, email: string):           Promise<Result<void>>;
  /** Public, unauthenticated, server-readable, cacheable. Returns DTOs. */
  publicPage(slug: string):                         Promise<Result<PublicStatusSnapshotDto | null>>;
}

export interface AckRepository {
  /** GET-safe read for /ack/[id]. ZERO side effects — mail scanners open links. */
  snapshot(id: string): Promise<Result<AckSnapshotDto | null>>;
}

/** Demo-only. Present on the real API as a no-op so UI code never branches on `isMock`. */
export interface DemoRepository {
  breakMonitors(ids: readonly string[], cause: CauseCode, sev: Severity): Promise<Result<void>>;
  fixAll(): Promise<Result<{ resolved: number }>>;
  candidates(): Promise<Result<DemoCandidates>>;
}

export interface ApiCapabilities {
  readonly kind: "mock" | "http";
  readonly canBreakThings: boolean;   // the "Demo: break something" button
  readonly realtime: boolean;         // today a 1 s local tick; later SSE/WebSocket
}

/** The one object the whole app depends on. */
export interface UpcauseApi {
  readonly capabilities: ApiCapabilities;
  readonly monitors:     MonitorRepository;
  readonly incidents:    IncidentRepository;
  readonly groups:       GroupRepository;
  readonly oncall:       OncallRepository;
  readonly integrations: IntegrationRepository;
  readonly maintenance:  MaintenanceRepository;
  readonly statusPages:  StatusPageRepository;
  readonly ack:          AckRepository;
  readonly insights:     InsightsRepository;
  readonly reports:      ReportRepository;
  readonly team:         TeamRepository;     // members, invites, roles, switches
  readonly keys:         ApiKeyRepository;
  readonly sso:          SsoRepository;
  readonly audit:        AuditRepository;
  readonly plan:         PlanRepository;
  readonly assistant:    AssistantRepository;
  readonly session:      SessionRepository;  // me(), team(), signOut()
  readonly demo:         DemoRepository;

  /** Bumps when server state may have changed: after every mutation, and on every engine tick
   *  in mock mode. The store subscribes; views never see which implementation they have. */
  subscribe(listener: () => void): () => void;
  getVersion(): number;
}
```

### 5.6 `lib/api/index.ts` — **the seam**

```ts
// ────────────────────────────────────────────────────────────────────────────
//  THE API SEAM. This is the only file that changes when the backend exists.
//
//  Today : NEXT_PUBLIC_API_URL is "" → the in-memory mock.
//  Later : set NEXT_PUBLIC_API_URL → createHttpApi takes over. Nothing else moves,
//          because every caller is typed against UpcauseApi, not against either impl.
//
//  `@/lib/api/mock/*` and `@/lib/api/http/*` are import-banned everywhere else (eslint).
// ────────────────────────────────────────────────────────────────────────────
import type { UpcauseApi } from "./contracts/api";
import { env } from "@/lib/env";
import { systemClock, type Clock } from "@/lib/clock";
import { createMockApi } from "./mock/createMockApi";
import { createHttpApi } from "./http/createHttpApi";

export function createApi(clock: Clock = systemClock): UpcauseApi {
  return env.NEXT_PUBLIC_API_URL
    ? createHttpApi({ baseUrl: env.NEXT_PUBLIC_API_URL, clock })
    : createMockApi({ clock });
}

/** Lazily constructed process-wide instance. Lazy because createMockApi() seeds from the
 *  clock, and that must never happen at module-evaluation time on the server. */
let singleton: UpcauseApi | null = null;
export const api = (): UpcauseApi => (singleton ??= createApi());

export type { UpcauseApi } from "./contracts/api";
export * from "./contracts";
```

### 5.7 `lib/api/server.ts` — the only `use cache` in the app

```ts
import "server-only";                 // Next aliases this internally; no install needed
import { cacheLife, cacheTag } from "next/cache";
import { createApi } from "./index";
import { quantise, systemClock } from "@/lib/clock";
import type { Result } from "./contracts/result";

export async function getPublicStatusPage(slug: string): Promise<Result<PublicStatusSnapshotDto | null>> {
  "use cache";                        // NO cookies()/headers() in here, ever — incl. transitively
  cacheLife("minutes");               // explicit lifetime, always
  cacheTag(`status-page:${slug}`);    // slug is an already-RESOLVED string, never a promise
  // Date.now() inside a `use cache` scope is explicitly allowed under cacheComponents. [verified]
  return createApi(quantise(systemClock)).statusPages.publicPage(slug);
}

export async function getAckSnapshot(id: string): Promise<Result<AckSnapshotDto | null>> {
  "use cache";
  cacheLife("seconds");               // an ack must not be stale
  cacheTag(`incident:${id}`);
  return createApi(quantise(systemClock, 1_000)).ack.snapshot(id);
}
```

Mutation path, when it exists:

```ts
// app/(app)/(bare)/ack/[id]/actions.ts
"use server";
import { updateTag } from "next/cache";
import { api } from "@/lib/api";

export async function acknowledgeAction(id: string) {
  const res = await api().incidents.acknowledge(id, "link");   // data-x="link"
  if (res.ok) updateTag(`incident:${id}`);                     // read-your-writes
  return res;
}
// Background invalidation elsewhere: revalidateTag(`incident:${id}`, "seconds")
//   — the second argument is MANDATORY in Next 16; the single-arg form is a TS error.
```

### 5.8 Where the mock data lives

`lib/api/mock/` is the ported demo engine behind the same interface.

- `db.ts` owns the single mutable `Db`. A module-level `seeded` flag makes React 19 StrictMode's
  double-invoked effects unable to drift `db.seq`, `db.incN` or `db.team.paid_sent`.
- `seed.ts` is `seed()` verbatim with `clock` injected. **The last two lines are load-bearing**:
  denormalise `incident.name` + `incident.policy` and push a matching `Outage` onto each monitor;
  then replay `seedLedger` over `[...db.incidents].reverse()` filtered to `lead` incidents —
  that order determines `db.seq` and `paid_sent`.
- `engine/rng.ts` holds `hash` (FNV-1a) and `noise`. **`Math.random()` appears nowhere.**
- `engine/ids.ts` holds `nid()` (mutates `db.seq`) and the `"inc_" + ++db.incN` counter — note
  `openIncident` uses the latter, **not** `nid`. Both are handler-only, never render.
- In `fire()`, `nid("ntf")` increments `db.seq` **before** `noise(db.seq)` is evaluated in the same
  object literal. Property order is preserved verbatim or `sent_at` jitter changes.
- Every preserved quirk carries a one-line comment citing its spec: warnings contribute no
  downtime; `upPct` excludes `pending` and returns `null` → `"—"`; `checkAt("slow")` keeps
  `ok: true`; `openIncident` backdates a warning by `2 * interval * 1000`; `fire()` records
  `i + 1` for critical and `0` for warnings; `targetsFor` fans `push` out to all contacts while
  every other kind takes `cs.slice(0,1)`; `recover()` never sends on `channel === "call"`;
  `winNow` treats `monthly` as a flat `30 * DAY`; `rota()` uses the **viewer's** timezone.
- `dayBars()` and `chart()` return **data**, not HTML strings. The exact class names
  (`.plot .ymax .axis-row .empty .gl .band .ar .ln`), the `99.95`/`99` thresholds, the
  `W=800 H=180 n=60 max*1.2` constants, `toFixed(1)`, the minimum band width `3`, and the svg
  `aria-label="Response time over the chosen range. Red bands are outages."` move to
  `features/console/kit/Plot.tsx` and `DayBars.tsx`.
- `engine/**` is pure given a `Clock`, so `frozenClock()` makes all ~40 specified behaviours
  unit-testable. That is the single highest-value test surface in the build.

### 5.9 The console store

```ts
// lib/store/consoleStore.ts  ("use client")
type Snapshot = { db: Db; ui: UiState; rev: number };

let state: Snapshot | null = null;             // null until the mount effect seeds
const listeners = new Set<() => void>();

export const consoleStore = {
  subscribe(l: () => void) { listeners.add(l); return () => { listeners.delete(l); }; },
  getSnapshot: () => state,
  getServerSnapshot: () => null,               // ← server AND first client render agree: skeleton
  seedOnce(clock: Clock) { if (!state) state = { db: seed(clock), ui: initialUi, rev: 0 }; },
  mutate(fn: (s: Snapshot) => void) { fn(state!); state = { ...state!, rev: state!.rev + 1 };
                                      listeners.forEach((l) => l()); },
};

export function useDb() {
  return useSyncExternalStore(consoleStore.subscribe, consoleStore.getSnapshot,
                              consoleStore.getServerSnapshot);
}
```

`getServerSnapshot() === null` is the whole hydration story: the server and the first client
render both produce the skeleton, so there is **no mismatch** and no `suppressHydrationWarning`
below `<html>`. Every console view body is `const snap = useDb(); if (!snap) return <Skeleton/>;`.

`ui` keeps the source's key names (`q ms mt mg is range creg days evr av first pendingMon via n
chat code tries draft`) so the `seg`/filter components port one-to-one. Filters stay in the store,
**not** the URL — moving them to `useSearchParams` is a deliberate later improvement, flagged in
`deviations.md`, never done silently.

**The `?url=` first-run hook** reads `window.location` in a mount effect inside
`FirstRunDialog`, **not** `useSearchParams()` — the source's `param()` reads the **hash** query
first (`location.hash.split("?")[1]`), which `useSearchParams` cannot see, and the hash is
stripped by `LegacyHashRedirect`.

### 5.10 The auth seam (second, smaller seam)

```ts
// lib/api/auth/client.ts
export type AuthResult = { ok: true } | { ok: false; status: number; error: string };

const AUTH_API = env.NEXT_PUBLIC_AUTH_API;          // "" in the shipped config → demo mode
export const isDemo = () => !AUTH_API;              // drives the .auth-demo note

/** §4.5 verbatim, including: a 2xx with an unparseable body counts as SUCCESS,
 *  and a network failure returns status 0 (which selects FAILED, not the endpoint message). */
export async function call(path: string, data: unknown): Promise<AuthResult> { /* … */ }

export const login  = (email: string, password: string)               => call("/login",  { email, password });
export const signup = (email: string, password: string, url: string)  => call("/signup", { email, password, url });
export const verify = (email: string, code: string, reason: Reason)   => call("/verify", { email, code, reason });
export const resend = (email: string, reason: Reason)                 => call("/resend", { email, reason });
export const forgot = (email: string)                                 => call("/forgot", { email });
export const reset  = (email: string, code: string, password: string) => call("/reset",  { email, code, password });
export const google = (credential: string, url: string)               => call("/google", { credential, url });
```

The panes only ever see `AuthResult`. The three-way message fallback
(`error` → endpoint-specific → `FAILED`) is a shared helper so no pane can forget it.
`AFTER_AUTH` defaults to `/monitors`; setting `NEXT_PUBLIC_AFTER_AUTH=""` makes the `done` pane
reachable (the spec's unreachable-but-must-build path). `SIGNUP_URL = ""` keeps both branches of
every `if (SIGNUP_URL)` implemented, and `lib/url.ts` holds the **one**
`/^[^\s.]+(\.[^\s.]+)+$/` hostname check shared by the page form and the capture-phase opener.

### 5.11 Swapping in the real API — the checklist, in order

1. Set `NEXT_PUBLIC_API_URL`. The mock stops being constructed. The console keeps working,
   now against HTTP. **No feature file changes.**
2. Fill in `lib/api/http/` against the endpoint list the design already documents
   (`GET /v1/…`, `POST /v1/monitors`, `PATCH /v1/monitors/{id}`,
   `POST /v1/incidents/{id}/acknowledge`, `PUT /v1/schedules`, `PUT /v1/policies`,
   `POST /v1/me/contacts`, `POST /v1/integrations`, `POST /v1/integrations/{id}/test`,
   `POST /v1/maintenance-windows`, `PUT /v1/status-pages`, `POST /v1/status-pages/{id}/updates`,
   `POST /v1/status-pages/{id}/domains`, `POST /status/{slug}/subscribe`, `POST /v1/reports`,
   `POST /v1/assistant/messages`, `POST /v1/assistant/plans/{id}/confirm`, `POST /v1/invites`,
   `PATCH /v1/members/{id}`, `POST /v1/api-keys`, `PUT /v1/sso-connections`, `POST /v1/groups`,
   `POST /v1/apply?dry_run=true`, `POST /v1/logout`, and the seven auth paths).
3. Per route, optionally lift to the server: `page.tsx` becomes `async`, calls the repository
   inside a `'use cache'` reader in `lib/api/server.ts` with `cacheTag`, and passes
   `initialData` into the existing client view. One route at a time; nothing else moves.
4. Mutations become Server Actions calling the same repository, then `updateTag(tag)`.
5. Auth adds `proxy.ts` (**not** `middleware.ts`; the edge runtime is unsupported there) and
   `cookies()` reads — extracted in a **non-cached** component and passed as a resolved argument
   into the cached reader. Never inside `'use cache'` (passes `next build`, dies under
   `next start`), and never as an unresolved promise (hangs the build for 54 s).

---

## 6. Component inventory

`⚠` = `"use client"`. Everything else is a Server Component.

### 6.1 Shared kit — `components/`

| Component | File | Side | Props | Spec |
|---|---|---|---|---|
| `Icon` | `components/kit/Icon.tsx` | server | `{ name: IconName; className?: string }` → `<svg class="ic …" aria-hidden><use href={`#i-${name}`}/>` | 52 §1.1 |
| `Box` | `components/kit/Box.tsx` | server | `{ as?: ElementType; className?: string; children }` | 00 §6.1 |
| `Tile` | `components/kit/Tile.tsx` | server | `{ as?: ElementType; className?: string; children }` | 00 §6.1 |
| `Chip` | `components/kit/Chip.tsx` | server | `{ label: ReactNode; icon?: IconName; as?: "span"\|"button"; onClick? }` | 52 §1.5 |
| `Tag` | `components/kit/Tag.tsx` | server | `{ status: Status\|string; text?: ReactNode }` — empty `<i/>` dot is mandatory | 52 §1.3 |
| `Spinner` | `components/kit/Spinner.tsx` | server | `{ className?: string }` | 00 §6.1 |
| `Button` | `components/kit/Button.tsx` | server | `{ label: ReactNode; kind?: "btn-f"\|"btn-t"\|"btn-d"; small?: boolean; icon?: IconName; fake?: boolean } & ButtonHTMLAttributes` — `type="button"` unless `submit` | 52 §1.6 |
| `LinkButton` | `components/kit/LinkButton.tsx` | server | `{ label; href; kind?; small?; icon? }` → `<a class="btn …">` | 52 §7 |
| `Mark` | `components/brand/Mark.tsx` | server | `()` — 2 svg, `viewBox="10 4 28 42"`, paths byte-exact | 52 §1.24 |
| `Brand` | `components/brand/Brand.tsx` | server | `{ href: string }` → `a.brand > Mark + span.word[translate="no"]` | 52 §1.24 |
| `ThemeScript` | `components/theme/ThemeScript.tsx` | **server** | `{ hero?: "pixel" }` — raw inline `<script>` as the first child of `<head>` | 00 §3 |
| `ThemeToggle` | `components/theme/ThemeToggle.tsx` | ⚠ | `{ labelMode: "rewriting" \| "static" }` — renders BOTH `.t-sun` and `.t-moon`, always | 00 §6.2, 52 §4.5 |
| `SkipLink` | `components/a11y/SkipLink.tsx` | server | `{ href?: string }` default `"#main"` | 20 §1 |
| `SrOnly` | `components/a11y/SrOnly.tsx` | server | `{ as?: ElementType; role?: string; children }` | 00 §5.5 |
| `LiveRegion` | `components/a11y/LiveRegion.tsx` | ⚠ | `()` → `<p class="sr" id="live" role="status">`, SSR-empty | 20 §1 |
| `Skeleton` | `components/feedback/Skeleton.tsx` | server | `{ rows?: number; className?: string }` — **net-new**, CSS Module | — |
| `ErrorPanel` | `components/feedback/ErrorPanel.tsx` | server | `{ title; message; onRetry? }` — **net-new**, CSS Module | — |

### 6.2 Site kit — `features/site/kit/`

| Component | Side | Props | Spec |
|---|---|---|---|
| `Wrap` | server | `{ children }` → `width:min(100% - 40px,1160px)` | 00 §6.1 |
| `Section` | server | `{ id: string; mark?: string; first?: boolean; children }` — keeps `--pad` as a declared custom property | 00 §6.1, 12 §4 |
| `SectionHead` | server | `{ title: ReactNode; lede?: ReactNode }` — grid `1.15fr/.85fr`, `align-items:end` | 00 §6.1 |
| `Body` | server | `{ children }` → the `.body` **class** (not the element) | 00 §6.1 |
| `Ticks` | server | `{ items: readonly ReactNode[] }` — CSS checkmarks | 00 §6.1 |
| `FakeButton` | server | `{ label: string; kind?: "btn-f"\|"btn-t"; small?: boolean }` → `span.btn.fake[aria-hidden]` | 00 §6.1 |
| `JoinField` | server | `{ inputId; msgId; placeholder; cta; labelMode }` — `type="text" inputMode="url"`, form `noValidate` | 00 §6.1, 20 |

### 6.3 Console kit — `features/console/kit/`

| Component | Side | Props | Spec |
|---|---|---|---|
| `PageHead` | server | `{ title: ReactNode; sub?: ReactNode; actions?: ReactNode }` — `.row` always rendered | 52 §1.13 |
| `Card` | server | `{ title: ReactNode; action?: ReactNode; children }` — `header.bh` always emitted | 52 §1.9 |
| `Tabs` | ⚠ | `{ base: string; items: ReadonlyArray<[key: string, label: string]> }` — first key is `""`, `aria-current="page"` from `usePathname()` | 52 §1.12 |
| `Table<R>` | ⚠ | `{ columns: Column<R>[]; rows: readonly R[]; empty: EmptyStateProps; href?: (r:R)=>string; rowKey:(r:R)=>string }`; `Column<R> = { header: ReactNode; cell:(r,i)=>ReactNode; numeric?: boolean; className?: string }` — `href` ⇒ `tr.go tabIndex=0` + `onClick` + `onKeyDown(Enter)`; `.scroll` must stay a DIRECT child of `.box` | 52 §1.11 |
| `EmptyState` | server | `{ text: ReactNode } \| { title: ReactNode; description: ReactNode; action?: ReactNode }` | 52 §1.10 |
| `Stat` | server | `{ label: ReactNode; value: ReactNode; note?: ReactNode; tone?: Tone }` — `<b class="">` even with no tone | 52 §1.14 |
| `StatGrid` | server | `{ children }` → `.stats` auto-fit `minmax(180px,1fr)` | 50 §3.5 |
| `Segmented<T>` | ⚠ | `{ value: T; options: ReadonlyArray<[T,string]>; onChange:(v:T)=>void; label?: string }` — `aria-pressed`, `role="group"` | 52 §1.15 |
| `KeyValue` | server | `{ rows: ReadonlyArray<[ReactNode, ReactNode]> }` — **ReactNode, not escaped text** | 52 §1.8 |
| `Meter` | server | `{ value: string; label?: string }` → `.bar > i style={vars({"--w":value})}` | 00 §6.2 |
| `Timeline` | server | `{ items: Array<{ time: ReactNode; title: ReactNode; body?: ReactNode; tone?: "late"\|"quiet"\|"bad" }> }` | 00 §6.2 |
| `UptimeBars` | server | `{ days: ReadonlyArray<"ok"\|"part"\|"bad"\|""> }` — **exactly 90**, dev-asserted | 00 §6.2 |
| `DayBars` | server | `{ bars: readonly DayBar[] }` — 90 `<i>` with `title` strings, 99.95/99 thresholds | 51 §7.12 |
| `Note` | server | `{ tone?: "bad"; className?: string; children }` | 00 §6.2 |
| `Dot` | server | `{ status: Status\|string }` — `role="img" aria-label={cap(status)}` | 52 §1.4 |
| `Avatar` | server | `{ name: string }` → `.who`, `initials()` | 00 §6.2 |
| `Row` / `Stack` | server | `{ className?: string; between?: boolean; children }` | 00 §6.2 |
| `IconButton` | ⚠ | `{ variant: "theme"\|"icon"\|"close"; icon: IconName; label: string } & ButtonHTMLAttributes` | 00 §6.2 |
| `Strip` | server | `{ checks: ReadonlyArray<"ok"\|"bad"\|"slow"\|""> }` — newest **LAST**; 14 for cron, 30 otherwise | 53 §3.1 |
| `Waterfall` | server | `{ dns; tcp; tls; ttfb }` → `.fall`, 4 inline widths | 53 §3.3 |
| `Plot` | server | `{ series: ChartSeries }` → `.plot` + `.ymax` + `.axis-row`; svg `aria-label` pinned verbatim | 51 §7.13 |
| `Beats` | server | `{ beats: readonly Beat[] }` — exactly 7 `<li>`; only renders correctly on a `var(--card)` background | 50 §3.13 |
| `RegionRow` | server | `{ region: RegionId; children: ReactNode; value: ReactNode }` | 50 §3.13 |
| `AlertBanner` | server | `{ href: string; tone?: "warn"; left: ReactNode; right?: ReactNode }` — always an `<a>` | 50 §3.11 |
| `CopyRow` | ⚠ | `{ value: string; label?: string }` — two toast strings verbatim | 52 §4.5 |
| `EventLog` | server | `{ json: string }` → `pre.ev` | 50 §3.13 |
| `Shot` | server | `{ code: number; why: string; region: RegionId }` — `.sh-*` hard-coded light hexes, do not tokenise | 53 §8.7 |
| `WeeklyBars` | server | `{ values: readonly number[] }` — exactly 12, inline heights | 55 §A.3.2 |
| `WorldMap` | server | `{ markers: readonly Marker[]; labels: readonly MapLabel[] }` — `LAND` from `lib/constants/world-map.ts` | 55 §A.4 |
| `LiveDuration` | ⚠ | `{ since?: Ms; until?: Ms; ssr: string }` — emits `data-since`/`data-until`; 1 s tick | 51 §7.9 |
| `Form` | ⚠ | `{ name; fields: FieldSpec[]; submitLabel; extra?; onSubmit(v): void; onCancel(): void }` — `noValidate`; `.fa` footer with literal **"Cancel"** | 52 §1.17 |
| `Field` | ⚠ | `{ spec: FieldSpec; value; error: string; onChange }` — id `f-{name}`; `<span class="errm">` ALWAYS rendered and truly empty | 52 §1.16 |
| `TextField` / `SelectField` / `TextareaField` | ⚠ | controlled; `value={String(cur)}`, never `selected` on options | 52 §1.16 |
| `CheckGroupField` | ⚠ | `{ … value: readonly string[]; onChange:(v:string[])=>void }` — **ALWAYS an array**, even empty | 52 §1.18 |
| `FormFooter` | server | `{ submitLabel: string; onCancel: () => void }` | 52 §1.17 |
| `useFormErrors` | ⚠ hook | `() => { errors; setErrors; focusFirst() }` — mirrors `fail()`; `aria-invalid` on every `.in` | 52 §1.19 |

### 6.4 Overlays and shell — `features/console/`

| Component | Side | Props | Spec |
|---|---|---|---|
| `ConsoleSprite` / `SiteSprite` | server | `()` — `<svg width="0" height="0" style="position:absolute" aria-hidden="true">` + 28 `<symbol>`s (**different sets per surface**) | 50 §6.2 / 20 §2 |
| `DialogHost` | ⚠ | `()` — the single `<dialog id="dlg" aria-labelledby="dlg-t">`, portaled to `document.body` | 52 §1.21 |
| `Dialog` | ⚠ | `{ title; wide?; keepFocus?; onClose; children }` — `showModal()` via ref; **never** `open` as a prop; backdrop close requires `e.target === dlg` | 52 §1.21 |
| `ConfirmDialog` | ⚠ | `{ text; okLabel; onConfirm }` — title literally "Are you sure?", destructive `btn-d`, **Cancel has `autoFocus`** | 52 §1.21 |
| `Toaster` | ⚠ | `()` — `#toasts`, 5200 ms, inner `<i></i><span>` | 52 §1.22 |
| `ConsoleProvider` | ⚠ | `{ children }` — store + `seedOnce` + ⌘K hotkey; StrictMode-guarded | 51 §8, 52 §8 |
| `SimulationClock` | ⚠ | `()` — `setInterval(tick, 1000)`, cleanup on unmount | 52 §8 |
| `FirstRunDialog` | ⚠ | `()` — the `?url=` flow; reads `window.location` in a mount effect | 52 §4.2 |
| `Sidebar` | ⚠ | `()` — `.side#side`, `aria-current="page"`, open-incident `.cnt` badge, `.open` drawer | 52 §2 |
| `Scrim` | ⚠ | `()` — **MUST be the immediate next DOM sibling of `.side`** (`.side.open+.scrim`) | 50 §3.1 |
| `TopBar` | ⚠ | `()` — menu, breadcrumbs, palette button, Demo, theme | 52 §2 |
| `Breadcrumbs` | ⚠ | `()` — `usePathname()` + store leaf; root label falls back to "Not found" | 52 §2 |
| `SearchButton` | server | `()` — `.kbtn` + `<kbd>Ctrl K</kbd>` | 52 §2 |
| `CommandPalette` | ⚠ | `()` — 4 sources in fixed order, cap 9, `.pal-i.on`, wrap-around arrows | 52 §5 |
| `DemoDialog` | ⚠ | `()` — candidate selection is a pure function over the store | 52 §6 |
| `BareHeader` | server | `()` — `header.bare-top` with Brand + ThemeToggle | 52 §3 |
| `MissingView` | server | `()` — copy verbatim; action is an **anchor** styled as a button | 52 §4.3 |

### 6.5 Site sections — `features/site/`

| Component | Side | Spec |
|---|---|---|
| `SiteNav`, `NavLinks`, `NavEndCtas` | server | 13 §8.3, 20 |
| `NavMenu` | ⚠ | native `<details>`; both `.m-open` ("Menu") and `.m-close` ("Close") stay in the DOM | 20, 31 §2 |
| `NavBehaviour` | ⚠ | `.is-scrolled`, scroll-spy `aria-current="location"` (six desktop links only, `active` starts at `-2`), `fit()` writing `--room` | 32 §3 |
| `Hero`, `HeroCopy`, `HeroLayers` | server | `#hx` and `.hv-pixel` keep `aria-hidden="true"`; `data-hero="pixel"` stays on `<html>` | 13 §4, 20 |
| `HeroPixelCanvas` | ⚠ | 3 `<canvas>` layers, rAF, pointer spotlight | 13 §4, 32 |
| `HeroStory` | ⚠ | g1–g5/ok toggles, rewrites `[data-tick]` (seed `"checkout-api · 3 of 3 regions passing"`) | 13 §4 |
| `UrlStartForm` ×2, `StartLink` | ⚠ | one shared `normaliseStartUrl`; both `SIGNUP_URL` branches; `#msg-top`/`#msg-end` SSR **empty** | 31 §3 |
| `HowSection` | server | section shell; `#how` and `#demo` ids both exist | 21 §1 |
| `DemoStage`, `useDemoMachine`, `DemoSteps`, `DemoMonitorCard`, `DemoSidePanel` | ⚠ | SSR `#app` = `app demo s1 s2 s3 s4` and `#demo` = `stage is-down paused body`, exactly; cumulative `s1..s6`; `elapsed` in a **ref** written to `[data-bind]`; `.go` removed then re-added to retrigger | 21 §1, 30 §1 |
| `WhySection`, `PhoneBack`, `PhoneFront`, `Callouts`, `Wires` | **server** | 100 % static. `.lk-time` is the literal `3:01`. Back phone says `DOWN`, front says `down` | 21 §2 |
| `ChannelsSection` | server | 22 §1 |
| `ChannelSwitcher`, `ChannelPreview`, `ChannelTimeline` | ⚠ | 9 buttons matched **by index**; the first panel and its `aria-pressed` are **server-rendered** (`show()` is never called on load) | 22 §1, 30 §2 |
| `BrandLogo` | ⚠ | logo swap; no `onerror` by design; empty URL keeps the glyph; deliberate 18→22 px shift | 32 §1 |
| `EscalationSection`, `EscalationSim` | ⚠ | 10 s sim, SPEED=60, `#sim-ack` uses the boolean `hidden`; **ignores** reduced motion; five exact className strings | 22 §2, 31 §4 |
| `FeaturesSection` | server | 22 §3 |
| `RegionVote` | ⚠ | self-initialises `showCase(2,false)` → **SSR is case index 2** | 22 §3.3, 30 §3 |
| `CostCalculator` | ⚠ | SSR seeds 12000 / 7; all **four** `[data-cost]` from one value; `[data-note]` keeps its inner span | 22 §3.6, 30 §4 |
| `HealRow` | ⚠ | `data-heal=""`; `.hdone` ships hidden in the DOM | 22 §3.7 |
| `CauseCard`, `DeployCard`, `PostmortemCard` | server | 22 §3 |
| `CoverageSection`, `CheckScreen`, `MapCard`, `Strip`, `AllFeatures`, `UptimeBars` | **server** | `path.land` copy-pasted byte-for-byte; % -positioned HTML labels; native `<details>`; 90 bare `<i>` | 22 §4 |
| `PlatformSection` + 7 cards | server | 23 §1 |
| `StatusPageDraft`, `PlanChat` | ⚠ | both halves of every state pair ship in the DOM | 23 §1, 31 §5 |
| `NeverSection`, `SetupSection`, `FaqSection` | **server** | `.rules` hairline grid; 6 `<details name="faq">`, `open` on the first | 23 §2–4 |
| `TonightSection` | server | `div.wrap` is **outside** `section.end.box#tonight`; `#tonight` has no `sec` class | 23 §5 |
| `NightClock` | ⚠ | **SSR six `0` digits and `#now-time` = literal `late`**; 03:01 minute rests at 00:00:00; `#clock-sr` gets no role/aria-live | 23 §5.2, 31 §1 |
| `GlowBand` | ⚠ | the only real WebGL canvas; `var(--glow-band)` is the CSS fallback | 32 §4 |
| `Halftone` | ⚠ | 5 paths via `setAttribute('d', …)`, never state; DOM order `hz-ink, hz-line, hz-hot, hz-mark, hz-ring`; **never redraw on theme change** | 32 §2 |
| `SiteFooter`, `Dock` | server / ⚠ | `footer.foot` and `div.dock#dock` are siblings of `<main>`; `.dock` node is server-rendered, visibility is a client scroll listener | 23 §6–7 |

### 6.6 Auth — `features/auth/` (spec 40)

| Component | Side | Props |
|---|---|---|
| `AuthProvider` | ⚠ | `{ children }` — context `{ openLogin(), openSignup({url,host}) }` |
| `AuthDialog` | ⚠ | `()` — `<dialog class="auth">`, `showModal()` via ref, `typeof showModal !== "function"` bail-out guard kept |
| `auth-openers` | ⚠ | `a[href="/login"]` + **capture-phase** `form[data-start]` with `stopPropagation`; returns WITHOUT `preventDefault` when the hostname fails, so the page's own error shows |
| `LoginPane` … `DonePane` (6) | ⚠ | all six **always rendered**, toggled with the `hidden` attribute; never conditionally unmounted |
| `PasswordField` | ⚠ | `{ name; value; onChange; invalid }` — label + `.auth-in` + eye toggle |
| `CodeInput` | ⚠ | overlay input + 6 cells; typing the 6th digit auto-submits **in the change handler** (not an effect — StrictMode double-fire) |
| `GoogleButton` | ⚠ | stand-in + GSI host, `suppressHydrationWarning`, never React children; repaints on pane change and open, **not** on a theme toggle while open |
| `useResendCooldown` | ⚠ hook | 30 s, starts at "Send a new code in 0:30"; bypasses `run()` so no `aria-busy`; cleared on unmount **and** on dialog close |

### 6.7 Console views

| View | File | Side | Spec |
|---|---|---|---|
| `MonitorsView` + Summary/Toolbar/Table/columns | `features/console/monitors/` | ⚠ | 53 §4 |
| `MonitorDetailView` + Stats/TypeCard/ChecksTable/LastLine | ″ | ⚠ | 53 §6 |
| `MonitorForm` + `readMonitor` + `useProbeTest` | ″ | ⚠ | 53 §5 |
| `IncidentsView` + Stats/Table | `features/console/incidents/` | ⚠ | 53 §7 |
| `IncidentDetailView` + Timeline/Evidence/WhoWasTold/EscalationLadder | ″ | ⚠ | 53 §8 |
| `MaintenanceView` + `WindowForm` | `features/console/maintenance/` | ⚠ | 54 §11.2 |
| `SchedulesView` + ScheduleCard/NextShift/ScheduleForm/OverrideForm | `features/console/oncall/` | ⚠ | 54 §10.2 |
| `PoliciesView` + PolicyCard/PolicyEditor/`policy-draft` | ″ | ⚠ | 54 §10.3 — **no empty state**; zero policies renders nothing |
| `ContactsView` + ContactForms/VerifyCodeForm | ″ | ⚠ | 54 §10.4 |
| `IntegrationsView` + NineChannels/IntegrationForm | `features/console/integrations/` | ⚠ | 54 §11.1 |
| `StatusPagesView` + Card/Preview/PageForm/UpdateForm/DomainForm | `features/console/status-pages/` | ⚠ | 54 §12.1 |
| `OverviewView` + HealthByGroup | `features/console/insights/` | ⚠ | 55 §A.2 |
| `TrendsView` + DetectAckRecover (**upper** median) | ″ | ⚠ | 55 §A.3 |
| `MapView`, `ReportsView`, `ReportForm` | ″ | ⚠ | 55 §A.4–5 |
| `AssistantView` + Transcript/Turn/PlanBlock/Composer/`answer` | `features/console/assistant/` | ⚠ | 55 §B |
| `TeamTab` `KeysTab` `CodeTab` `SsoTab` `AuditTab` `PlanTab` `GroupsTab` | `features/console/settings/` | ⚠ | 55 §C |
| `PlansView` + `PlanCards` | `features/console/public/` | **server** | 52 §7, 53 §1 |
| `PublicStatusPage` + Banner/ComponentRow/UpdatesList | ″ | **server** | 54 §12.2 |
| `UpdatedAt`, `SubscribeForm` | ″ | ⚠ | 54 §12.2 |
| `AcknowledgeView` | ″ | **server** | 53 §2 |
| `AcknowledgeButton` | ″ | ⚠ | 53 §2.4 — the only mutation on `/ack/[id]` |

---

## 7. Client/server split and Suspense / cacheComponents rules

### 7.1 The split rules

1. **A component is a Server Component unless it is listed in §6 with `⚠`.**
2. `"use client"` goes at the top of the smallest file that needs it, never above a section.
   Render providers **as deep as possible**, never around `<html>`: `ConsoleProvider` lives in
   `(app)/(console)/layout.tsx`, not `(app)/layout.tsx`, so `/plans`, `/status/[slug]` and
   `/ack/[id]` never ship the mock store.
3. **Props crossing the boundary are narrowed.** `<MonitorRow name={m.name} status={m.status}
   p95={m.p95}/>`, never `<MonitorRow monitor={m}/>` — the RSC payload is inlined into the HTML.
4. **Server Components reach client trees through `children`**, never by being imported into a
   client module.
5. **Any value crossing the boundary is a `*Dto`** (§5.3). `Outage.to === Infinity` must not leak.
6. `import "server-only"` on `lib/api/server.ts`; `import "client-only"` on
   `lib/store/**` and `lib/api/mock/createMockApi.ts`. Neither package needs installing — Next
   aliases both internally **[verified]**.
7. **Lazy loading.** `next/dynamic` on the heavy, below-the-fold marketing islands that carry no
   SSR-markup contract: `GlowBand`, `EscalationSim`, `Halftone`, `HeroPixelCanvas`.
   **Not** on `DemoStage`, `RegionVote`, `CostCalculator`, `ChannelSwitcher` or `NightClock` —
   their server markup is a hydration contract (`s1 s2 s3 s4`, case index 2, the four `[data-cost]`
   seeds, the first channel panel, six `0`s) and deferring them would be a fidelity regression.
   `AuthDialog` + the six panes + GSI are behind `next/dynamic` from `AuthProvider`, loaded on the
   first `openLogin()`/`openSignup()`.
8. **Deleted, not ported**: the `data-act`/`data-in`/`data-form` delegation layer, `esc()`, `$`/`$$`,
   the `input`/`change` split (React's `onChange` already normalises), and the
   focus/`selectionStart` restoration hack in `render()` — controlled inputs keep identity.

### 7.2 cacheComponents rules

1. **No segment exports** of `dynamic`, `revalidate`, `fetchCache`, `runtime` (even `'nodejs'`),
   `dynamicParams` or `experimental_ppr`. Lint-enforced with `no-restricted-exports` on every
   `page.tsx` / `layout.tsx` / `route.ts`.
2. **No `generateStaticParams`** anywhere (it must not return `[]`, and we have no build-time id
   list). **No `unstable_noStore`** (unnecessary).
3. **`params` is never destructured at the top of a page or layout.** Two sanctioned shapes:
   - Console detail routes read the id client-side with `useParams()`, so the page is fully static.
   - Bare public routes keep the shell static and await inside the boundary:
     ```tsx
     export default function Page({ params }: PageProps<"/status/[slug]">) {
       return (
         <Suspense fallback={<StatusSkeleton />}>
           {params.then(({ slug }) => <StatusBody slug={typeof slug === "string" ? slug : ""} />)}
         </Suspense>
       );
     }
     ```
4. **A `<Suspense>` boundary is required** around every uncached async read and every runtime API
   read. `loading.tsx` counts as one, but it sits **below** `layout.tsx` — a layout that reads
   runtime data needs its own boundary. No layout in this app reads runtime data, deliberately.
5. **`Date.now()` / `new Date()` / `Math.random()` / `crypto.randomUUID()` during prerender fail
   the build**, and `instant = false` does **not** silence them. They are permitted in exactly two
   places: inside a `"use client"` module (via `systemClock`), and **inside a `use cache` scope**
   **[verified]**. Anywhere else is an ESLint error naming the fix.
6. **Never `cookies()`/`headers()`/`draftMode()` inside a `use cache` scope**, including
   transitively. This passes `next build` and fails under `next start`, so CI runs `next start` +
   `scripts/smoke.ts`.
7. **Never pass an unresolved `params`/`searchParams`/`cookies` promise into a cached function** —
   it hangs the build for 54 s. Resolve first, pass the string.
8. Every `use cache` scope has an explicit `cacheLife(...)` and, where invalidated,
   a `cacheTag(...)`. `cacheLife`/`cacheTag` are stable in 16 (no `unstable_` prefix) and must be
   called **inside** the scope, never at module scope.
9. `revalidateTag(tag, profile)` — **both arguments**. `updateTag(tag)` in Server Actions for
   read-your-writes.
10. `error.tsx` props are `{ error: unknown; retry: () => void }`; narrow with `instanceof Error`
    before reading `.message`/`.digest`. `global-error.tsx` renders its own `<html>/<body>`, uses
    React's `<title>`, and **cannot export `metadata`**.
11. **`notFound()` from inside a streamed hole returns HTTP 200** **[verified]**. Use it only
    above the boundary, or render the design's own not-found body.
12. No parallel routes → no `default.tsx` requirement. If one is ever added, its `default.tsx`
    ships in the same commit.
13. **No custom `webpack` config, ever** — it makes `next build` fail under Turbopack. No
    `postcss.config.*`. `middleware.ts` is `proxy.ts` in 16 and we ship neither.

### 7.3 Hydration contract

The server output must equal the pre-script state. Specifically:

- `#app` = `class="app demo s1 s2 s3 s4"`, `#demo` = `class="stage is-down paused body"`.
- Vote tile renders **case index 2**. Calculator seeds `12000` / `7`. Channel panel 1 is rendered
  with its `aria-pressed="true"`.
- Clock: six literal `0` digits, `#now-time` = `late`, `#clock-sr` empty.
- Empty on the server: `#live`, `#msg-top`, `#msg-end`, `.hx-chip > span`, `[data-strip]`,
  `[data-bars]`, the `<svg>` inside `.hz`, `#toasts`.
- No `aria-current`, no `.is-scrolled`, no inline `--room`, plain brand glyphs (no logo swap).
- `suppressHydrationWarning` appears on `<html>` **only**, because the pre-paint script mutates
  `data-theme`, `data-hero` and `class`. Nowhere else.
- All `toLocale*` output goes through `lib/format/**`, which pins the locale to `"en-US"` with
  exactly 2 decimals for `money()` and 0 for `usd()`.

---

## 8. Tooling and dependency decisions

### 8.1 Runtime dependencies to add: **zero**

| Declined | Replaced by | Why |
|---|---|---|
| `zustand` / `jotai` / `redux` | `lib/store/createStore.ts` over `useSyncExternalStore` | `getServerSnapshot()` is exactly the hydration primitive this app needs; a library hides it and becomes dead weight once the console is server-rendered |
| `@tanstack/react-query` | the store + the seam | the mock is in-memory; caching it twice is waste. Adoption later touches `lib/store/**` only |
| `react-hook-form` | `useReducer` + ported `vals()`/`fail()` | the spec's validation short-circuits (`const email = emailOf(v), password = email && passOf(v,8)` — one error per submit) and the checkbox-always-array normalisation is a behavioural contract a library would fight |
| `zod` / `valibot` | hand-rolled, byte-specified regexes | the regexes are *specified*, not chosen. **This is the one dep worth adding when the real API lands**, at the `lib/api/http/` boundary only |
| `clsx` / `tailwind-merge` | `lib/cx.ts` (8 lines) | `tailwind-merge` is actively wrong here — we barely emit Tailwind classes |
| `date-fns` / `dayjs` / `luxon` | `Intl` + `lib/format/time.ts` | every output string is specified character-for-character; a date library is a second source of truth |
| `lucide-react` / iconify | the two inline SVG sprites | `api.iconify.design` is **explicitly forbidden at launch** by the source's own top comment |
| `recharts` / `d3` | hand-written SVG from exact formulas | `W=800 H=180 n=60 max*1.2`, `toFixed(1)`, min band width 3 — a library cannot reproduce these |
| `framer-motion` | CSS `@keyframes` + rAF | all 21 animations are authored CSS; the reduced-motion kill switch is `!important` CSS |
| `stylelint` | `scripts/check-css-parity.ts` | auto-fix mangling the four noise data URIs (`%23g`, `%25`) is a realistic, hard-to-spot failure |
| `server-only` / `client-only` | — | `client-only` is already present; Next aliases both internally **[verified]** |
| any PostCSS plugin / autoprefixer | `@tailwindcss/turbopack` | a webpack config (even one a plugin injects) makes `next build` fail |

### 8.2 Dev dependencies to add: **three**

| Package | Justification |
|---|---|
| `prettier` | A ~20k-line port across several workstreams produces formatting churn that swamps the real diff in review. Added in **commit 1**, before any port code exists, so there is never a reformat commit. **Risk acknowledged**: Prettier can insert `{" "}` between adjacent inline elements. The four places where adjacency is load-bearing (desktop nav anchors, menu-panel anchors, `.seg` buttons, map-legend `<li>`) carry `{/* prettier-ignore */}`, and `check-verbatim.ts` asserts no stray whitespace in the built HTML |
| `@types/bun` | `bun test` ships with the package manager, runs TypeScript natively, needs no config and no transform, and does not touch the Next build. `@types/bun` supplies the `describe`/`it`/`expect` types |
| `eslint-plugin-import` | **Already resolved in `node_modules`** as a transitive dependency of `eslint-config-next@16.5.3` **[verified]** — zero install cost. Declaring it is honesty. It supplies `no-restricted-paths` (layer + surface isolation on real file paths, so relative imports cannot dodge it), `no-internal-modules` and `no-cycle` |

### 8.3 `tsconfig.json`

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",                      // was ES2017; the stated floor is Safari 16.4 / Node 20.9
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": false,                        // nothing in this repo is JS
    "strict": true,
    "noUncheckedIndexedAccess": true,        // catches cs[n-1-i], crit[i-1].wait, a[floor(len/2)], db.policies[0]
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "noPropertyAccessFromIndexSignature": true,
    "verbatimModuleSyntax": true,            // forces `import type`; keeps server-only runtime out of client chunks
    "moduleDetection": "force",
    "isolatedModules": true,
    "skipLibCheck": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./*"] }              // exactly ONE alias; a second spelling dodges the boundary globs
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx",
              ".next/types/**/*.ts", ".next/dev/types/**/*.ts", "**/*.mts"],
  "exclude": ["node_modules", "docs/reference", ".next"]
}
```

`noUncheckedIndexedAccess` is affordable for **object** maps because every lookup table is
`as const satisfies Record<Key, …>`. It is **not** free for **array** access, which is where the
ported engine lives (`cs[n-1-i]`, `crit[i-1].wait`, `a[Math.floor(len/2)]`, `failed[0]`,
`cs.slice(0,1)`). Budget for explicit guards there — do not assume it is free.

`exactOptionalPropertyTypes` is **not** enabled: the domain model is spread-heavy
(`mk({...o})`, `{...g, channels: …}`) and dozens of fields are legitimately `undefined`-able.

### 8.4 `eslint.config.mjs` — flat config (there is no `overrides:` key)

```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import importPlugin from "eslint-plugin-import";
import { existsSync, readdirSync } from "node:fs";

/** Slice isolation that auto-covers folders created later. Guarded: the directories do not
 *  exist in commit 1, and readdirSync on a missing path throws ENOENT and kills the config. */
const slices = (root) =>
  existsSync(root)
    ? readdirSync(root, { withFileTypes: true }).filter((d) => d.isDirectory())
        .map((d) => `./${root}/${d.name}`)
    : [];

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "docs/reference/**"]),

  // ── 1. Layer direction + surface isolation, on REAL file paths ────────────────
  {
    plugins: { import: importPlugin },
    rules: {
      "import/no-restricted-paths": ["error", { zones: [
        { target: "./lib",        from: ["./app", "./components", "./features"] },
        { target: "./components", from: ["./app", "./features"] },
        { target: "./features/site",    from: ["./features/console"] },
        { target: "./features/console", from: ["./features/site", "./features/auth"] },
        ...slices("features/console").map((t) => ({
          target: t, from: "./features/console",
          except: [t.replace("./features/console", "."), "./kit", "./overlays", "./providers", "./shell"],
          message: "Cross-slice import. Go down a layer (features/console/kit or lib/) instead.",
        })),
      ]}],
      "import/no-cycle": ["error", { maxDepth: 6, ignoreExternal: true }],
      // Import order IS CSS cascade order. Never auto-sort.
      "sort-imports": "off",
      "import/order": "off",
    },
  },

  // ── 2. The seam ───────────────────────────────────────────────────────────────
  {
    ignores: ["lib/api/index.ts", "lib/api/**/__tests__/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [
      { group: ["@/lib/api/mock/*", "@/lib/api/http/*", "**/api/mock/**", "**/api/http/**"],
        message: "Import the seam: `import { api } from '@/lib/api'`." },
    ]}]},
  },

  // ── 3. The #1 cacheComponents build-breaker + locale hydration ────────────────
  {
    ignores: ["lib/clock.ts", "lib/format/**", "lib/api/mock/**", "scripts/**", "**/__tests__/**"],
    rules: { "no-restricted-syntax": ["error",
      { selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
        message: "Use clock.now(). Date.now() fails prerender under cacheComponents." },
      { selector: "NewExpression[callee.name='Date'][arguments.length=0]",
        message: "Use clock.now()." },
      { selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']",
        message: "Use the seeded noise() PRNG in lib/api/mock/engine/rng." },
      { selector: "CallExpression[callee.object.name='crypto'][callee.property.name='randomUUID']",
        message: "Use nid() in an event handler, never during render." },
      { selector: "MemberExpression[property.name=/^toLocale(String|DateString|TimeString)$/]",
        message: "Unpinned locale → hydration mismatch. Use lib/format/*." },
    ]},
  },

  // ── 4. Primitive class names are owned by the kits ────────────────────────────
  {
    files: ["app/**/*.tsx", "features/**/*.tsx"],
    ignores: ["features/*/kit/**", "components/kit/**"],
    rules: { "no-restricted-syntax": ["error",
      { selector: "JSXAttribute[name.name='className'] Literal[value=/\\b(btn|box|tile|chip|tag|dot|kv|seg|spin|ic|who|note|bar|tline|ubars)\\b/]",
        message: "Primitive class names are owned by the kit components. Use the component." },
    ]},
  },

  // ── 5. Segment exports that ERROR under cacheComponents ───────────────────────
  {
    files: ["app/**/{page,layout,template,default}.tsx", "app/**/route.ts"],
    rules: { "no-restricted-exports": ["error", { restrictedNamedExports:
      ["dynamic", "revalidate", "fetchCache", "runtime", "dynamicParams", "experimental_ppr"] }]},
  },

  { rules: { "react-hooks/exhaustive-deps": "error",
             "@typescript-eslint/consistent-type-imports": "error" } },
]);
```

Note `eslint-config-next@16` ships `eslint-plugin-react-hooks` **v7.1.1** **[verified]**, which
errors on `react-hooks/set-state-in-effect`. That rule is correct for us and must not be disabled:
it is exactly the "don't set state in an effect, derive it" discipline the ported views need
(e.g. `evidenceHTML`'s `ui.evr` clamping becomes a `useMemo`, not setState-in-render).

### 8.5 Prettier

`.prettierrc.json`: `{ "printWidth": 100, "singleQuote": false }`.

`.prettierignore` — every file holding verbatim authored bytes:

```
styles/**
docs/**
public/brand/**
lib/constants/world-map.ts
features/site/**
features/console/settings/code-samples.ts
features/console/assistant/**
**/*.copy.ts
**/*.data.ts
```

Everything else is formatted; CI runs `prettier --check` on exactly that set.

### 8.6 `next.config.ts` — one addition only

```ts
async redirects() {
  return [
    { source: "/invite",      destination: "/monitors", permanent: false },
    { source: "/invite/:p*",  destination: "/monitors", permanent: false },
    { source: "/signup",      destination: "/",         permanent: false },
  ];
},
```

`/signup` redirects to `/` because the source has **no** signup route — the signup path is the
capture-phase `form[data-start]` handler that opens the dialog in place. The
`turbopack.rules["*.css"].as = "*.css"` entry is **not touched**.

### 8.7 `package.json` scripts

```jsonc
"dev":          "next dev",
"build":        "next build",
"start":        "next start",
"typecheck":    "next typegen && tsc --noEmit",
"lint":         "eslint .",
"test":         "bun test",
"format":       "prettier --write .",
"format:check": "prettier --check .",
"css:parity":   "bun scripts/check-css-parity.ts",
"verbatim":     "bun scripts/check-verbatim.ts",
"smoke":        "bun scripts/smoke.ts",
"verify":       "bun run format:check && bun run lint && bun run typecheck && bun test && bun run css:parity && bun run verbatim && bun run build"
```

`typecheck` runs `next typegen` first because `PageProps`/`LayoutProps` only exist after
`next dev` / `next build` / `next typegen`. `verify` ends with `next build`, and **CI additionally
runs `next start` + `bun run smoke`** — the `cookies()`-in-`use cache` class of bug passes the
build, and `/status/nope` returning 200 instead of 404 is invisible to `next build` **[verified]**.

---

## 9. Commit plan

Every commit leaves `bun run verify` green.

| # | Commit | Contents |
|---|---|---|
| 1 | `chore(config): strict tsconfig, lint guards, prettier, scripts, redirects` | tsconfig, the five ESLint config objects (guarded `slices()`), prettier + ignore list, `.editorconfig`, `.env.example`, `next.config` redirects, package scripts, commit `AGENTS.md`. Move `temp/*.html` → `docs/reference/`. Delete `app/favicon.ico` and the five default `public/*.svg`. Add `architecture.md`, `css-contract.md`, `deviations.md` |
| 2 | `feat(styles): tokens, cascade layers, reset, primitives, keyframes, motion` | `styles/globals.css` + the six shared partials (all 21 keyframes, `turn` ported from source), `styles/README.md`. Delete the scaffold's `body{font-family:Arial…}` |
| 3 | `feat(app): two root layouts, fonts, theme bootstrap, error boundaries` | `app/fonts.ts`, `app/metadata.ts`, `app/icon.svg`, `app/(site)/layout.tsx` + placeholder `page.tsx`, `app/(app)/layout.tsx` + `(console)/layout.tsx` + `/monitors` placeholder, `app/not-found.tsx`, `app/global-error.tsx`, per-group `error.tsx`, `robots.ts`, `sitemap.ts`, `components/theme/*`, `components/a11y/*`. Delete `app/layout.tsx`, `app/page.tsx`, `app/globals.css`. **Proves: two root layouts build, root 404 works, no theme flash** |
| 4 | `feat(kit): shared primitives + both sprites` | `styles/primitives.css` content finalised, `components/kit/**`, `components/brand/**`, `features/site/sprite`, `features/console/sprite`, `lib/cx.ts`, `lib/css-vars.ts`, `lib/a11y/ids.ts`, the dev-only `/__kit` gallery |
| 5 | `feat(contracts): typed repositories, the seam, the HTTP client` | `lib/api/contracts/**`, `lib/api/index.ts`, `lib/api/codecs.ts`, `lib/api/http/**` (complete, inert, returns `not_implemented`), `lib/api/server.ts`, `lib/clock.ts`, `lib/env.ts`, `lib/config.ts`, `lib/url.ts`, `lib/format/**` + tests, `lib/constants/**` (incl. the byte-exact `LAND` path). `createMockApi` is a throwing stub |
| 6 | `feat(mock): the demo engine behind the seam` | `lib/api/mock/**` — `db`, `seed`, `engine/*`, `repositories/*` — plus `__tests__/` for oncall, escalation, incidents, checks, uptime, chart, windows. **~45 `bun test` cases against the specs' exact numbers.** This is the commit the test tooling earns its place in |
| 7 | `feat(store): console store, ui state, permissions, toasts, dialogs` | `lib/store/**`, `lib/hooks/**`, `features/console/overlays/**`, `styles/app/05-document.css` |
| 8 | `feat(console/css+shell): app surface sheets, sidebar, top bar, palette, bare shell` | `styles/app/**` (7 partials), `features/console/shell/**`, `features/console/providers/**`, `(console)/layout.tsx`, `(bare)/layout.tsx`, all 22 route files as `MissingView` placeholders, `(console)/not-found.tsx` → **every console URL resolves** |
| 9 | `feat(console/kit): page kit, table, forms, charts` | all of `features/console/kit/**` incl. `Form`/`Field`/`useFormErrors`, `Table`, `Plot`, `WorldMap`, `Strip`, `Waterfall`, `Beats`, `DayBars`, `LiveDuration` |
| 10 | `feat(console/monitors)` | list, summary, filters, table, detail, type cards, chart card, create/edit forms, the 3-state probe machine |
| 11 | `feat(console/incidents)` | list, stats, detail, timeline, evidence, who-was-told, screenshot figure |
| 12 | `feat(console/maintenance + on-call)` | windows; schedules, policies (editor + draft model), contacts (verify flow). Reproduces the source's uneven role gating verbatim |
| 13 | `feat(console/integrations + status-pages)` | nine channels, add/test; admin pages, updates, domains, preview figure |
| 14 | `feat(public): plans, public status page, one-tap acknowledge` | `(bare)` pages; `/status/[slug]` with `use cache` + quantised clock + `loading.tsx`; `/ack/[id]` with **zero** GET side effects + Server Action. **First server-rendered data read — proves the cacheComponents story end to end, including `next start`** |
| 15 | `feat(console/insights)` | overview, trends (upper median), world map, reports (+ the deliberate `preview-report` window inconsistency) |
| 16 | `feat(console/assistant)` | 6-branch intent parser (unit tested), plan/confirm flow, `ui.via='assistant'`, token footer. The single intentional unescaped anchor is isolated in one component |
| 17 | `feat(console/settings)` | team, keys, monitors-as-code, SSO, audit, plan, groups — with the uneven permission gates copied verbatim |
| 18 | `feat(site/css): the ported marketing sheets + parity gate` | `styles/site/**` (10 partials) in exact source order; `scripts/check-css-parity.ts` wired into `verify` |
| 19 | `feat(site/shell): nav, mobile menu, footer, dock, skip link, live region` | `(site)/layout.tsx` complete, `features/site/kit/**`, `features/site/chrome/**` |
| 20 | `feat(site/hero): pixel hero, canvas layers, scroll spy, first-screen fit` | `features/site/hero/**`, `NavBehaviour`, `useFirstScreenFit`. The four dead hero variants are **not** ported (recorded in `deviations.md`) |
| 21 | `feat(site/how+why): the night demo and the two phones` | cumulative `s1..s6`; `#why` fully static, zero client JS |
| 22 | `feat(site/channels+escalation)` | `ChannelSwitcher` (9 by index), `EscalationSim`, `BrandLogo` behind the glyph fallback |
| 23 | `feat(site/features+coverage)` | vote (case 2), calculator (4× `[data-cost]`), heal row, check screens, world map, strip, All 55 |
| 24 | `feat(site/platform+never+setup+faq)` | 7 bento cards incl. `StatusPageDraft` and `PlanChat`; `.rules` hairline grid; native FAQ accordion |
| 25 | `feat(site/tonight+backdrop): clock, glow band, halftone horizon` | `NightClock`, `GlowBand`, `Halftone`, `UrlStartForm`, `Dock` |
| 26 | `feat(auth): the account dialog + /login` | six panes, reducer, cooldown, `CodeInput`, `GoogleButton`, both openers, `lib/api/auth/**`. Marketing surface complete |
| 27 | `feat(brand): self-hosted logo SVGs` | `public/brand/**` + the trademark log. **Blocks on the open legal task**; ships behind the glyph fallback until cleared |
| 28 | `chore(quality): verbatim checker, smoke test, CI` | `scripts/check-verbatim.ts`, `scripts/smoke.ts`, GitHub Actions running `verify` **and** `next start` + smoke |
| 29 | `docs: source-section → file map, deviations register` | `styles/README.md` complete; every spec section accounted for; `deviations.md` final |

---

## 10. Build order and parallel work streams

### 10.1 The foundation — must exist before any stream starts

These files are written **serially, by one person**, in this order. They are the only files more
than one stream touches, and after commit 9 they are frozen (changes go through review as
dedicated commits, not inside a feature commit).

| Order | Deliverable | Files | Why it blocks |
|---|---|---|---|
| F1 | Tooling | `tsconfig.json`, `eslint.config.mjs`, `.prettierrc.json`, `.prettierignore`, `.editorconfig`, `.env.example`, `next.config.ts`, `package.json`, `docs/reference/*` | Every later file is linted and formatted by these. Adding them later means a reformat commit |
| F2 | Cascade + tokens | `styles/globals.css`, `styles/tokens.css`, `styles/reset.css`, `styles/text.css`, `styles/keyframes.css`, `styles/motion.css`, `styles/README.md` | Every stylesheet and every component depends on the layer names and the token names |
| F3 | Document | `app/fonts.ts`, `app/metadata.ts`, `app/icon.svg`, `app/not-found.tsx`, `app/global-error.tsx`, `app/robots.ts`, `app/sitemap.ts`, `components/theme/**`, `components/a11y/**`, `lib/theme/**` | Both root layouts import these |
| F4 | Shared kit | `styles/primitives.css`, `components/kit/**`, `components/brand/**`, `components/feedback/**`, `lib/cx.ts`, `lib/css-vars.ts`, `lib/a11y/ids.ts` | Every view renders these |
| F5 | Contracts + seam | `lib/api/contracts/**`, `lib/api/index.ts`, `lib/api/codecs.ts`, `lib/api/http/**`, `lib/api/server.ts`, `lib/clock.ts`, `lib/env.ts`, `lib/config.ts`, `lib/url.ts`, `lib/format/**`, `lib/constants/**` | Every console view and every public page types against these |
| F6 | Mock engine | `lib/api/mock/**` + its tests | Every console view reads through it |
| F7 | Store + overlays | `lib/store/**`, `lib/hooks/**`, `features/console/overlays/**` | Every console view subscribes to it |
| F8 | Both root layouts | `app/(site)/layout.tsx`, `app/(app)/layout.tsx`, `app/(app)/(console)/layout.tsx`, `app/(app)/(bare)/layout.tsx`, `features/console/providers/**`, `features/console/shell/**`, `features/console/sprite/**`, `features/site/sprite/**`, `styles/app/**`, every console `page.tsx` as a `MissingView` placeholder | Streams B–H each add pages under a layout that must already exist, and each replaces exactly one placeholder file |
| F9 | Console kit | `features/console/kit/**` | Streams C–H all render these |

Foundation = commits **1–9**. After commit 9 the only shared-file edits a stream may make are:
`lib/constants/nav.ts` (+1 NAV row), `lib/api/contracts/api.ts` (+1 repository line),
`features/console/sprite/ConsoleSprite.tsx` (+1 `<symbol>`), and the stream's own
`lib/api/mock/repositories/<x>.ts` / `lib/api/http/<x>.ts`. Everything else is new files in the
stream's own folder.

### 10.2 Independent work streams

After F1–F9, these eight streams share **no files**. Each owns a disjoint folder set.

| Stream | Commits | Owns exclusively | Shared files it may append to |
|---|---|---|---|
| **A — Marketing CSS + shell** | 18, 19 | `styles/site/**`, `features/site/kit/**`, `features/site/chrome/**`, `app/(site)/layout.tsx`, `app/(site)/page.tsx`, `app/(site)/opengraph-image.tsx` | — |
| **B — Marketing hero + how/why** | 20, 21 | `features/site/hero/**`, `features/site/how/**`, `features/site/why/**`, `features/site/start/**` | `features/site/copy.ts` (append-only) |
| **C — Marketing channels + escalation + features + coverage** | 22, 23 | `features/site/channels/**`, `features/site/escalation/**`, `features/site/features-grid/**`, `features/site/coverage/**` | `features/site/copy.ts`, `public/brand/**` |
| **D — Marketing platform + never + setup + faq + tonight** | 24, 25 | `features/site/platform/**`, `features/site/never/**`, `features/site/setup/**`, `features/site/faq/**`, `features/site/tonight/**`, `features/site/backdrop/**` | `features/site/copy.ts` |
| **E — Auth dialog** | 26 | `features/auth/**`, `lib/api/auth/**`, `app/(site)/login/page.tsx`, `styles/site/10-auth.css` | — |
| **F — Console: monitors + incidents** | 10, 11 | `features/console/monitors/**`, `features/console/incidents/**`, `app/(app)/(console)/{monitors,incidents}/**` | `lib/api/mock/repositories/{monitors,incidents}.ts` |
| **G — Console: maintenance + on-call + integrations + status-pages** | 12, 13 | `features/console/{maintenance,oncall,integrations,status-pages}/**`, the matching `app/(app)/(console)/…` pages | `lib/api/mock/repositories/{maintenance,oncall,integrations,statusPages}.ts` |
| **H — Console: insights + assistant + settings** | 15, 16, 17 | `features/console/{insights,assistant,settings}/**`, the matching `app/(app)/(console)/…` pages | `lib/api/mock/repositories/{insights,assistant,settings}.ts` |
| **I — Public bare pages** | 14 | `features/console/public/**`, `app/(app)/(bare)/{plans,status,ack}/**`, `lib/api/mock/repositories/{statusPages(public),demo}.ts` | — |

**Dependency edges between streams (the only ones):**

- A must land before B, C, D can be visually reviewed (they need `styles/site/**` and `Section`/
  `SectionHead`/`Wrap`). They can be *written* in parallel against the spec and merged in order
  A → {B, C, D} in any sequence.
- E depends on A for `styles/site/index.css` having slot 10 reserved, and on `(site)/layout.tsx`
  rendering `<AuthProvider>`. A reserves both in commit 19.
- F, G, H, I depend only on the foundation and are **fully independent of each other and of
  A–E**. They can run concurrently from commit 9 onward.
- Stream C and the logo task (commit 27) both touch `public/brand/**`; C ships against the glyph
  fallback so it never blocks on the trademark review.

**Conflict-avoidance rules, non-negotiable:**

1. `features/site/copy.ts` is **append-only**, one `export const` per section, alphabetised by
   section id. Two streams never edit the same export.
2. `lib/constants/nav.ts` and `lib/api/contracts/api.ts` are edited by **one line per stream**,
   always appended at the documented insertion point marked with a comment.
3. `styles/site/index.css` and `styles/app/index.css` reserve all their `@import` slots in
   commits 18 and 8 respectively, each pointing at a file that already exists (empty if need be).
   **No stream ever adds a line to a manifest** — it fills an already-reserved file.
4. `features/console/sprite/ConsoleSprite.tsx` and `features/site/sprite/SiteSprite.tsx` are
   complete after commit 4 (28 symbols each, both sets already enumerated in the specs). No stream
   needs to touch them.
5. No stream edits `styles/globals.css`, `styles/tokens.css`, `lib/clock.ts`, `lib/api/index.ts`
   or either root layout. A change to any of those is a dedicated review commit on `main`.

### 10.3 Open items, flagged not guessed

1. **Brand-logo trademark review** (commit 27). The source's own top comment forbids
   `api.iconify.design` at launch and each of the five marks has its own rules.
   `public/brand/README.md` is the log. Ships behind the plain-glyph fallback until cleared.
2. **Unknown top-level URLs 404 at the root** instead of rendering `VIEWS.missing` inside the
   console shell, and the `cap(segment) · Upcause` title is dropped. Deliberate (§3 rule 1).
3. **`/signup` is not a route.** The source has only `a[href="/login"]`; signup is the
   capture-phase `form[data-start]` opener. `/signup` redirects to `/`. The `GONE` contract is
   preserved by `LegacyHashRedirect` + the `/invite` redirect.
4. **`#/status` with no slug** renders `VIEWS.status` with `r.a === ""` in the source. In Next
   there is no slug-less route; `/status` 404s. Recorded.
5. **The four dead hero variants** (dawn, paper, cloud, poster) are not ported. The paper variant
   re-defines global theme tokens for the whole page. Re-addable one at a time behind a flag.
6. **`.atmo` ships `display:none`** in the source. Ported as-is, not "fixed".
7. **The `prefers-reduced-motion` gap** flagged in 13 §9 (the infinite `hp-bob`/`hp-scan`/
   `hc-drift`/`hp-wave` animations are not covered by the hero's own block). Verify against §15's
   universal `!important` kill switch during commit 20; if it genuinely leaks, that is an
   accessibility bug worth fixing **and recording**, not a fidelity requirement.
8. **Deliberate source inconsistencies that are reproduced, each with a comment citing the spec:**
   `money()` rendering `$96.67` at 29 s while every channel string says `$97`; `1 tries left`;
   the ungated `del-key` / `del-group` / `del-report`; the ungated first-run "New monitor" button
   next to the gated header one; the hardcoded dry-run summary line; `finish()` dropping focus to
   `<body>`; the 18 px → 22 px logo-swap layout shift (flag to the designer); and
   `ACT['preview-report']` using a strict `>` window with no upper bound and no quiet filter while
   Insights uses a half-open window that excludes quiet incidents.
