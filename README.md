# Upcause

Uptime monitoring that tells you why it broke. This repo is the Next.js frontend: the marketing site and the signed-in console.

Failures are confirmed from three regions, explained in plain language, and followed through incidents, on-call, and status pages.

## Stack

- Next.js 16.5.3 (App Router, `cacheComponents`, `partialPrefetching`)
- React 19.3.1
- TypeScript (strict)
- Tailwind CSS 4.3.3
- bun 1.3.7

## Getting started

```bash
bun install
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

| Surface   | URL         | What it is                      |
| --------- | ----------- | ------------------------------- |
| Marketing | `/`         | Homepage, account dialog, login |
| Console   | `/monitors` | Signed-in product               |
| Plans     | `/plans`    | Four plans, checkout, downgrade |

`/login` opens the homepage with the account dialog already on the login pane. In demo mode any valid email and password work. No account is created and no email is sent. After login the app goes to `/monitors`.

The console seed is **Example Shop** on the Pro plan, signed in as Priya Nair (`priya@example.com`).

## Demo

With no backend configured, the app runs on an in-memory mock:

- `NEXT_PUBLIC_API_URL` empty → mock API
- `NEXT_PUBLIC_AUTH_API` empty → demo auth

Use **Demo** in the console top bar to break a monitor, take a group down, start a storm, exhaust texts and calls, fail a payment, or reset the sample data. `Ctrl+K` / `⌘K` opens the command palette.

## Console

| Area         | Routes                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------ |
| Monitors     | `/monitors`, `/monitors/sites`, `/monitors/[id]`                                           |
| Incidents    | `/incidents`, `/incidents/[id]`                                                            |
| Maintenance  | `/maintenance`                                                                             |
| On-call      | `/on-call`, `/on-call/policies`, `/on-call/contacts`                                       |
| Integrations | `/integrations`                                                                            |
| Status pages | `/status-pages`                                                                            |
| Insights     | `/insights`, `/insights/trends`, `/insights/map`, `/insights/reports`                      |
| Assistant    | `/assistant`                                                                               |
| Settings     | `/settings`, `/settings/you`, `/settings/billing`, `/settings/security`, `/settings/audit` |

Public pages outside the shell: `/plans`, `/status/[slug]`, `/ack/[id]`.

Old settings URLs still resolve: `/settings/plan` → Billing, `/settings/keys` and `/settings/sso` → Security, `/settings/code` and `/settings/groups` → Team.

## Plans

Prices are placeholders in rupees.

| Plan     | Monthly | Yearly  | Monitors | Fastest check |
| -------- | ------- | ------- | -------- | ------------- |
| Free     | ₹0      | ₹0      | 10       | 5 min         |
| Starter  | ₹799    | ₹7,990  | 50       | 1 min         |
| Pro      | ₹2,499  | ₹24,990 | 200      | 30 s          |
| Business | ₹7,999  | ₹79,990 | 1,000    | 10 s          |

Moving up opens a Razorpay stand-in. A declined card leaves the plan alone. Moving down pauses monitors over the new limit and deletes nothing.

## Environment

All of these are optional. Empty values keep the demo.

| Variable                       | Empty means                    |
| ------------------------------ | ------------------------------ |
| `NEXT_PUBLIC_API_URL`          | In-memory mock API             |
| `NEXT_PUBLIC_AUTH_API`         | Demo auth                      |
| `NEXT_PUBLIC_AFTER_AUTH`       | After login, go to `/monitors` |
| `NEXT_PUBLIC_SIGNUP_URL`       | Start forms stay in demo mode  |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google stand-in button         |

Set `NEXT_PUBLIC_API_URL` to point the console at a real backend. `lib/api/index.ts` is the only file that chooses mock vs HTTP.

## Scripts

```bash
bun dev            # development server
bun run build      # production build
bun start          # serve the production build
bun test           # unit tests
bun run lint       # ESLint
bun run typecheck  # Next typegen + tsc
bun run format     # Prettier
bun run verify     # format, lint, typecheck, tests
```

`css:parity`, `verbatim`, and `smoke` are also declared. They need `scripts/` and the untracked reference HTML in `temp/`.

## Layout

```
app/                 routes and the two root layouts
features/site/       marketing page
features/console/    console views, shell, kit
features/auth/       account dialog
lib/api/             UpcauseApi seam, mock engine, HTTP client
lib/constants/       routes, nav, plans, domain tables
styles/              ported design CSS
docs/design/         product and UI specs
docs/engineering/    architecture, CSS contract, deviations
```

Marketing and console are separate root layouts, so their stylesheets never share a document. Crossing between them is a full navigation.

## Docs

- [`docs/engineering/architecture.md`](docs/engineering/architecture.md) — stack, seams, and directory contract
- [`docs/engineering/css-contract.md`](docs/engineering/css-contract.md) — frozen stylesheet rules
- [`docs/engineering/deviations.md`](docs/engineering/deviations.md) — deliberate departures from the contract
- [`docs/engineering/site-parity.md`](docs/engineering/site-parity.md) — homepage vs the marketing reference
- [`styles/README.md`](styles/README.md) — source section → stylesheet map
