# Next.js 16.5.3 — Implementation Rules for this App

> Source of truth: the version-matched docs bundled at `node_modules/next/dist/docs/`.
> Every snippet below is copied from those docs unless marked `PROJECT`.
> **Do not write Next.js from memory.** This release breaks things an engineer with
> Next 14/15 knowledge will get wrong. Read §8 first if you are short on time.

**This project's config** (`next.config.ts`):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: { agentFeedback: true },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
```

React 19.3.1 · TypeScript strict · path alias `@/*` → `./*` · package manager **bun** ·
Tailwind v4.3.3 via `@tailwindcss/turbopack` · `typedRoutes` is **off**.

---

## 1. `cacheComponents: true` — the rendering model

### What the flag does

> Cache Components enables component and function-level caching using the `use cache`
> directive. **Data fetching is dynamic by default**, and you choose what to cache at the
> page, component, or function level. Next.js prerenders a static HTML shell that is served
> immediately while dynamic content streams in when ready, letting you mix static and
> dynamic content within a single route.
> — `app/api-reference/config/next-config-js/cacheComponents.md`

It is the single flag that replaces `experimental.ppr`, `experimental.dynamicIO` and
`experimental.useCache`:

| Version | Change |
| ------- | ------ |
| 16.0.0 | `cacheComponents` stabilized and moved from `experimental.cacheComponents` to the top-level `cacheComponents` option. This flag controls the `ppr`, `useCache`, and `dynamicIO` flags as a single, unified configuration. |

It also turns on **Partial Prerendering (PPR)** as the default App Router behavior, and makes
Next.js use React `<Activity>` so component state is preserved across client navigations
(previous routes go to `mode="hidden"` instead of unmounting; effects are cleaned up when
hidden and recreated when visible).

> **Good to know**: Cache Components requires the Node.js runtime and does not support the
> `runtime` route segment config. Remove any `runtime` export, including `runtime = 'nodejs'`
> and the deprecated `runtime = 'edge'`.

`partialPrefetching` **requires** `cacheComponents`. Without it, `next dev` and `next build`
throw at config validation. Leaving it unset logs a warning.

### The three buckets every component falls into

From `app/getting-started/caching.md#prerendering`:

- `use cache` → result cached and included in the static shell (if its lifetime isn't too short)
- `<Suspense>` → fallback UI in the static shell, content streams at request time
- **Predictable values** (module imports, `fs.readFileSync`, pure computation) → complete during
  prerender automatically
- **Random values and timestamps** → `io()` + `<Suspense>` for a per-request value, or
  `use cache` to share one across users

### When is a `<Suspense>` boundary REQUIRED?

Required whenever a component does something that cannot complete during prerendering and is
not inside a `use cache` scope:

1. **Uncached async data** — `fetch`, DB query, any async IO:

```tsx filename="page.tsx"
import { Suspense } from 'react'

async function LatestPosts() {
  const data = await fetch('https://api.example.com/posts')
  const posts = await data.json()
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.id}>{post.title}</li>
      ))}
    </ul>
  )
}

export default function Page() {
  return (
    <>
      <h1>My Blog</h1>
      <Suspense fallback={<p>Loading posts...</p>}>
        <LatestPosts />
      </Suspense>
    </>
  )
}
```

2. **Runtime APIs** — `cookies()`, `headers()`, `searchParams`, and unknown `params`:

```tsx filename="page.tsx"
import { cookies } from 'next/headers'
import { Suspense } from 'react'

async function UserGreeting() {
  const cookieStore = await cookies()
  const theme = cookieStore.get('theme')?.value || 'light'
  return <p>Your theme: {theme}</p>
}

export default function Page() {
  return (
    <>
      <h1>Dashboard</h1>
      <Suspense fallback={<p>Loading...</p>}>
        <UserGreeting />
      </Suspense>
    </>
  )
}
```

3. **`io()` for per-request random/time values** (see below).

Note the subtlety:

> `<Suspense>` provides a fallback UI while async work completes, but it does not itself opt a
> component into dynamic rendering. If a component only performs synchronous work, it will
> complete during prerendering regardless of whether it is wrapped in `<Suspense>`.

### What throws / errors at build time

- **Uncached data or runtime API outside `<Suspense>`** → the `blocking-prerender-dynamic` /
  `blocking-prerender-runtime` insight. In `next dev` it is an overlay + terminal insight; in
  `next build` the build stops at the first failing route. Terminal shape:

```txt filename="Terminal"
Route "/products/[slug]": Next.js encountered uncached data during prerendering.

`fetch(...)` or `connection()` accessed outside of `<Suspense>` prevents the route
from being prerendered, blocking the page load and leading to a slower user experience.

Ways to fix this:
  - [stream] Provide a placeholder with `<Suspense fallback={...}>` around the data access
  - [cache] Cache the data access with `"use cache"` (does not apply to `connection()`)
  - [block] Set `export const instant = false` to allow a blocking route

Learn more: https://nextjs.org/docs/messages/blocking-prerender-dynamic
```

- **Synchronous IO**: `new Date()` / `Date.now()`, `Math.random()`, `crypto.randomUUID()`
  during prerender → `blocking-prerender-current-time`, `blocking-prerender-random`,
  `blocking-prerender-crypto`. **`instant = false` does NOT silence these.**
- **`dynamic`, `revalidate`, `fetchCache` segment exports** → error as soon as the flag is on.
- **`generateStaticParams` returning `[]`** → `empty-generate-static-params` error.
- **`dynamicParams` export** → not supported; remove it.
- **`runtime` export** (even `'nodejs'`) → not supported.
- **Nesting a short-lived `use cache` inside one without an explicit `cacheLife`** → fails the
  build during prerendering (`nested-use-cache-no-explicit-cachelife`).
- **`cacheLife` / `cacheTag` at module scope** (outside a cache directive scope) → throws.
- **`cookies()`/`headers()` inside `use cache`** → `next-request-in-use-cache`. On a dynamically
  rendered route this surfaces when the route runs, so **it can pass `next build` and fail
  under `next start`**.
- **Build hang (54s timeout)**: passing an unresolved request-specific promise (e.g. `params`,
  `searchParams`, the `cookies()` store) into a cached function:

> Error: Route "/blog/[slug]": A `"use cache"` function took too long during prerendering. The
> most common cause is passing unresolved request-specific arguments, such as `params` or
> `searchParams`, into the cached function. Resolve the data before calling the function and
> pass only the values you need.

Debug tips: `next build --debug-prerender` enables server source maps and keeps checking other
routes. `NEXT_PRIVATE_DEBUG_CACHE=1` gives verbose cache logging.

Escape hatch while migrating a segment:

```tsx filename="app/dashboard/layout.tsx"
export const instant = false
```

> `instant = false` marks a segment as _allowed to block_. It does not force the route to be
> dynamic… It also does not clear synchronous IO build errors. `instant` only works when
> `cacheComponents` is enabled and **cannot be used in Client Components**.

### `use cache`

Mark a route, component, or function cacheable. **Cached functions and components must be
`async`.**

```tsx
// Function level
export async function getData() {
  'use cache'
  const res = await fetch('https://api.example.com/data')
  const data = await res.json()
  return data
}

// Component level
export async function MyComponent() {
  'use cache'
  return <></>
}
```

```tsx
// File level — every exported function becomes cached and must be async
'use cache'

export default async function Page() {
  // ...
}
```

**Cache key** is derived from: function ID (hash of location + signature), serializable
arguments/props, an implementation hash (module + imports + Next.js version), runtime env vars
the code reads, and (dev only) an HMR refresh hash. Variables captured from an outer scope are
automatically bound as arguments and become part of the key.

**Serialization**: arguments use RSC *Server* serialization (more restrictive); return values
use *Client* serialization (can return JSX). Supported: primitives, plain objects, arrays,
Dates, Maps, Sets, TypedArrays, ArrayBuffers. **Unsupported: class instances, functions
(except pass-through), Symbols, WeakMap/WeakSet, URL instances.**

Pass-through composition is allowed as long as you don't introspect the value:

```tsx filename="app/components/cached-wrapper.tsx"
async function CachedWrapper({ children }: { children: ReactNode }) {
  'use cache'
  // Don't read or modify children - just pass it through
  return (
    <div className="wrapper">
      <header>Cached Header</header>
      {children}
    </div>
  )
}
```

**Thrown errors cross a serialization boundary.** `error instanceof CustomError` fails in the
caller; custom props like `code`/`status` are lost. For expected failures return a serializable
value like `{ ok: false, code: 'NOT_FOUND' }`.

**`React.cache` is isolated** inside a `use cache` scope — values stored outside are not
visible inside. Pass data in as arguments.

**Draft Mode** re-executes every cached function on every request and does not save results.
`draftMode().isEnabled` *is* readable inside `use cache`; `cookies()`/`headers()` are not.

### `cacheLife`

Always pair a cache directive with an explicit lifetime. Call it **inside** the cached scope,
never at module scope, and only once per invocation.

```tsx filename="lib/data.ts"
import { cacheLife } from 'next/cache'

async function getData() {
  'use cache'
  cacheLife('hours') // Use built-in 'hours' profile
  const res = await fetch('https://api.example.com/data')
  return res.json()
}
```

| Profile | Use Case | `stale` | `revalidate` | `expire` |
| ------- | -------- | ------- | ------------ | -------- |
| `default` | Standard content | 5 minutes | 15 minutes | never |
| `seconds` | Real-time data | 30 seconds | 1 second | 1 minute |
| `minutes` | Frequently updated content | 5 minutes | 1 minute | 1 hour |
| `hours` | Content updated multiple times per day | 5 minutes | 1 hour | 1 day |
| `days` | Content updated daily | 5 minutes | 1 day | 1 week |
| `weeks` | Content updated weekly | 5 minutes | 1 week | 30 days |
| `max` | Stable content that rarely changes | 5 minutes | 30 days | 1 year |

Prerendering thresholds (matters for what lands in the static shell):

- `revalidate` of `0`, or `expire` under 5 minutes → excluded from prerenders (dynamic hole)
- `stale` under 30 seconds → excluded from prerenders
- `stale` ≥ 30s but < 5 minutes → in prerenders, but excluded from the App Shell

Of the presets, only `seconds` falls under any threshold. The client router enforces a
**minimum 30-second stale time** regardless of configuration.

### `cacheTag` + invalidation

```tsx filename="lib/data.ts"
import { cacheTag } from 'next/cache'

async function getProducts() {
  'use cache'
  cacheTag('products')
  const res = await fetch('https://api.example.com/products')
  return res.json()
}
```

```tsx filename="app/actions.ts"
'use server'

import { updateTag } from 'next/cache'

export async function updateProduct() {
  await db.products.update(...)
  updateTag('products') // Invalidates all 'products' caches
}
```

- `cacheTag` and `cacheLife` are **stable** in 16 — import from `next/cache` with no
  `unstable_` prefix.
- **`revalidateTag` now requires a second argument** (a `cacheLife` profile). Single-argument
  form is deprecated and produces a TypeScript error:

```ts
// Before
revalidateTag('posts')

// After
revalidateTag('posts', 'max')
```

- `updateTag(tag)` is Server-Actions-only and gives **read-your-writes** (expire + refresh in
  the same request). Prefer it after a mutation the user must see immediately.
- `refresh()` from `next/cache` refreshes the client router from a Server Action.

### cookies / headers / searchParams / `Date.now()` / `Math.random()`

| API | Behavior under `cacheComponents` |
| --- | --- |
| `cookies()`, `headers()`, `draftMode()` | **Async only** (`await`). Allowed in Server Components, but must be inside `<Suspense>`. **Forbidden inside `use cache`** (incl. transitively, via any helper the cached fn calls) → `next-request-in-use-cache`. |
| `searchParams` | Promise prop on `page` only. Awaiting it defers that subtree to request time → needs `<Suspense>`. Not available in `layout`. |
| `params` | Promise prop. If not listed by `generateStaticParams`, it's runtime data → await it **inside** a `<Suspense>` boundary to keep a static shell. |
| `Date.now()`, `new Date()`, `Math.random()`, `crypto.randomUUID()` | **Must be explicitly handled.** Either `await io()` + `<Suspense>` for a fresh per-request value, or `use cache` to share one value. `performance.now()` is exempt. |

Per-request unique value:

```tsx filename="page.tsx"
import { io } from 'next/cache'
import { Suspense } from 'react'

async function UniqueContent() {
  await io()
  const uuid = crypto.randomUUID()
  return <p>Request ID: {uuid}</p>
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <UniqueContent />
    </Suspense>
  )
}
```

Shared value instead:

```tsx filename="page.tsx"
export default async function Page() {
  'use cache'
  const buildId = crypto.randomUUID()
  return <p>Build ID: {buildId}</p>
}
```

Use `connection()` instead of `io()` only when the code must wait for a real user request.

### The canonical pattern: extract runtime value → pass to cached function

```tsx filename="app/profile/page.tsx"
import { cookies } from 'next/headers'
import { Suspense } from 'react'

export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProfileContent />
    </Suspense>
  )
}

// Component (not cached) reads runtime data
async function ProfileContent() {
  const session = (await cookies()).get('session')?.value
  return <CachedContent sessionId={session} />
}

// Cached component receives extracted value as a prop
async function CachedContent({ sessionId }: { sessionId: string }) {
  'use cache'
  // sessionId becomes part of the cache key
  const data = await fetchUserData(sessionId)
  return <div>{data}</div>
}
```

### Maximizing the static shell (do this everywhere)

Push `await` as deep in the tree as possible. Don't destructure `params` at the top of a layout:

```tsx filename="app/shop/[slug]/layout.tsx"
import { Suspense } from 'react'

// Not async: this layout never awaits params
export default function Layout({
  children,
  params,
}: LayoutProps<'/shop/[slug]'>) {
  return (
    <div>
      <Sidebar />
      <Suspense fallback={<h1>Loading...</h1>}>
        {/* await happens inside the boundary, so the shell still renders */}
        {params.then(({ slug }) => (
          <SlugHeading slug={slug} />
        ))}
      </Suspense>
      {children}
    </div>
  )
}

function SlugHeading({ slug }: { slug: string }) {
  return <h1>{slug}</h1>
}
```

### Runtime caching caveat

Default handler is an in-memory LRU. On serverless, entries typically do **not** persist across
requests; self-hosted they do. `'use cache: remote'` moves entries to a durable handler;
`'use cache: private'` gives a lifetime to runtime-dependent data and lives only in the browser.

---

## 2. Page / layout prop signatures in Next 16

### `params` and `searchParams` are Promises. Always.

Synchronous access was removed in 16 (it was a temporary Next 15 compatibility shim).

```tsx filename="app/blog/[slug]/page.tsx"
export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  return <h1>My Page</h1>
}
```

| Example Route | URL | `params` |
| ------------- | --- | -------- |
| `app/shop/[slug]/page.js` | `/shop/1` | `Promise<{ slug: '1' }>` |
| `app/shop/[category]/[item]/page.js` | `/shop/1/2` | `Promise<{ category: '1', item: '2' }>` |
| `app/shop/[...slug]/page.js` | `/shop/1/2` | `Promise<{ slug: ['1', '2'] }>` |

| Example URL | `searchParams` |
| ----------- | -------------- |
| `/shop?a=1` | `Promise<{ a: '1' }>` |
| `/shop?a=1&b=2` | `Promise<{ a: '1', b: '2' }>` |
| `/shop?a=1&a=2` | `Promise<{ a: ['1', '2'] }>` |

`searchParams` is a plain object, **not** a `URLSearchParams` instance. `searchParams` exists
only on `page`, never on `layout` (layouts don't re-render on navigation).

### Use the generated global helpers — this is the house style

`PageProps`, `LayoutProps`, and `RouteContext` are **globally available, no import needed**.
They are generated by `next dev`, `next build`, or `next typegen` into `.next/types` /
`.next/dev/types` (both already in this repo's `tsconfig.json` `include`).

```tsx filename="app/blog/[slug]/page.tsx"
export default async function Page(props: PageProps<'/blog/[slug]'>) {
  const { slug } = await props.params
  const query = await props.searchParams
  return <h1>Blog Post: {slug}</h1>
}
```

```tsx filename="app/dashboard/layout.tsx"
export default function Layout(props: LayoutProps<'/dashboard'>) {
  return (
    <section>
      {props.children}
      {/* If you have app/dashboard/@analytics, it appears as a typed slot: */}
      {/* {props.analytics} */}
    </section>
  )
}
```

Route-literal rules:

| File | Type helper |
| ---- | ----------- |
| `app/(marketing)/blog/[slug]/page.tsx` | `PageProps<'/blog/[slug]'>` |
| `app/(marketing)/layout.tsx` | `LayoutProps<'/'>` |
| `app/(api)/users/[id]/route.ts` | `RouteContext<'/users/[id]'>` |

- **Route literals exclude route-group folders.**
- Static routes resolve `params` to `{}`.
- `params` values are typed `string | string[] | undefined` — handle all of them.
- If the global type is missing in the editor, run `bunx next typegen`.

Picking one slice of the props:

```tsx
async function Results({
  searchParams,
}: Pick<PageProps<'/search'>, 'searchParams'>) {
  const { q } = await searchParams
  // ...
}
```

### Client Components read the promises with `use()`

```tsx filename="app/page.tsx"
'use client'

import { use } from 'react'

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const { slug } = use(params)
  const { query } = use(searchParams)
}
```

Or `useParams()` / `useSearchParams()` anywhere in the client tree.

### Layout constraints

- Root layout **must** render `<html>` and `<body>`; never hand-write `<title>`/`<meta>` there.
- Layouts do **not** re-render on navigation → no `searchParams`, no pathname. Use
  `useSearchParams` / `usePathname` / `useSelectedLayoutSegment(s)` in a Client Component.
- Layouts cannot pass data to `children`. Refetch and rely on `fetch` dedupe or `React.cache`.

### `default.js` (parallel routes) also receives a Promise `params`

```tsx filename="app/[artist]/@sidebar/default.tsx"
export default async function Default({
  params,
}: {
  params: Promise<{ artist: string }>
}) {
  const { artist } = await params
}
```

---

## 3. Server vs Client Components

Default is **Server Component**. Add `'use client'` only at leaf boundaries.

Use **Client Components** when you need state/event handlers, lifecycle (`useEffect`),
browser-only APIs (`localStorage`, `window`), or custom hooks.
Use **Server Components** for data access close to the source, secrets, less JS, better FCP.

> Once a file is marked with `"use client"`, **all of its imports and the components it
> directly renders are included in the client bundle**… It does not apply to Server Components
> passed as children or other props.

Rules that bite:

- `'use client'` goes at the very top of the file, before imports. It applies to the whole
  module and cannot be placed inside a function.
- Props crossing the boundary must be React-serializable. Functions are not (except Server
  Actions).
- React Context is not supported in Server Components — wrap it in a `'use client'` provider
  and render it **as deep as possible**, not around `<html>`.
- `metadata` / `generateMetadata` / `viewport` / `generateViewport` / `instant` / `prefetch`
  exports are **Server-Component only**.
- `error.tsx` / `global-error.tsx` must be Client Components.

### Passing data across the boundary — right way

Pass the **narrowest fields**, not whole objects:

```tsx filename="app/[id]/page.tsx"
import LikeButton from '@/app/ui/like-button'
import { getPost } from '@/lib/data'

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const post = await getPost(id)

  return <LikeButton likes={post.likes} />
}
```

> Props are serialized into the RSC Payload, which is inlined in the page's HTML on the initial
> load and fetched on client-side navigations. Pass Client Components only the fields they use,
> like `post.likes` in this example, instead of the whole `post` object.

**Slot pattern** — render Server Components inside a Client Component via `children`:

```tsx filename="app/page.tsx"
import Modal from './ui/modal'
import Cart from './ui/cart'

export default function Page() {
  return (
    <Modal>
      <Cart />
    </Modal>
  )
}
```

**Streaming a promise** — don't await in the page, let the client `use()` it:

```tsx filename="app/blog/page.tsx"
import Posts from '@/app/ui/posts'
import { Suspense } from 'react'

export default function Page() {
  // Don't await the data fetching function
  const posts = getPosts()

  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Posts posts={posts} />
    </Suspense>
  )
}
```

```tsx filename="app/ui/posts.tsx"
'use client'
import { use } from 'react'

export default function Posts({
  posts,
}: {
  posts: Promise<{ id: string; title: string }[]>
}) {
  const allPosts = use(posts)
  // ...
}
```

**Preventing environment poisoning**: only `NEXT_PUBLIC_`-prefixed env vars reach the client
(others become `''`). Add `import 'server-only'` at the top of server-only data modules to get
a build-time error if a Client Component imports them. Installing the package is optional —
Next.js handles the import internally and ships its own type declarations.

---

## 4. `next/font` — Geist, Geist Mono, Newsreader with CSS variables

Fonts are self-hosted automatically; no request ever goes to Google at runtime. Declare each
font **once at module scope** in the root layout (or a shared `app/fonts.ts`), never inside a
component.

The documented CSS-variable pattern:

```tsx filename="app/layout.tsx"
import { Inter, Roboto_Mono } from 'next/font/google'

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
})

const roboto_mono = Roboto_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-roboto-mono',
})

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${roboto_mono.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  )
}
```

Then wire into Tailwind v4 with `@theme inline` (CSS-first, no JS config):

```css filename="global.css"
@import 'tailwindcss';

@theme inline {
  --font-sans: var(--font-inter);
  --font-mono: var(--font-roboto-mono);
}
```

### PROJECT — the exact signatures available in this install

Read from `node_modules/next/dist/compiled/@next/font/dist/google/index.d.ts`:

```ts
// Geist
weight?: '100'|'200'|…|'900' | 'variable' | Array<'100'|…|'900'>
style?: 'normal' | 'italic' | Array<…>
subsets?: Array<'cyrillic' | 'cyrillic-ext' | 'latin' | 'latin-ext' | 'vietnamese'>
// NO `axes` option

// Geist_Mono
weight?: '100'|…|'900' | 'variable' | Array<…>
subsets?: Array<'cyrillic' | 'cyrillic-ext' | 'latin' | 'latin-ext' | 'symbols2' | 'vietnamese'>
// NO `axes` option

// Newsreader
weight?: '200'|'300'|'400'|'500'|'600'|'700'|'800' | 'variable' | Array<'200'|…|'800'>
style?: 'normal' | 'italic' | Array<'normal' | 'italic'>
subsets?: Array<'latin' | 'latin-ext' | 'vietnamese'>
axes?: 'opsz'[]      // optical size is the ONLY extra axis
```

PROJECT recipe:

```tsx filename="app/layout.tsx"
import { Geist, Geist_Mono, Newsreader } from "next/font/google";

const geistSans = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist-mono",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  display: "swap",
  style: ["normal", "italic"],
  axes: ["opsz"],                 // opt into the optical-size axis
  variable: "--font-newsreader",
});

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
```

```css filename="app/globals.css"
@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-serif: var(--font-newsreader);
}
```

Gotchas:

- **Don't pass a weight range string** (`weight: '200 800'`). The generated types only accept
  discrete weights or `'variable'`; a range is a TS error here. Omit `weight` entirely to get
  the full variable range — "If loading a variable font, you don't need to specify the font
  weight."
- `axes` defaults to weight-only to keep file size down; you must opt into `opsz` explicitly.
  Requesting a non-listed axis is a type error.
- `subsets` is required in practice: "Failing to specify any subsets while `preload` is `true`
  will result in a warning."
- Every font call is a separate download. "Use multiple fonts conservatively."
- `display` defaults to `'swap'`; set it explicitly so the intent is in the diff.
- `preload` defaults to `true`; "Every font file a call loads shares this setting."
- Never call the font loader inside a component — it must be module scope.

---

## 5. `next/link` prefetching and what `partialPrefetching` changes

### Base behavior

> Next.js automatically prefetches routes linked with the `<Link>` component when they enter
> the user's viewport. … **Prefetching is only enabled in production.**

`prefetch` prop values:

- **`"auto"` / `"shell"` / `null` (default)**: static route → full route prefetched; dynamic
  route → partial route down to the nearest `loading.js` boundary.
- **`true` / `"prefetch"`**: full route. With Partial Prefetching, includes the App Shell **and**
  cached content that depends on the link's URL data.
- **`"navigation"`**: with Partial Prefetching, also renders content deferred with
  `navigation()`.
- **`false`**: never prefetch, not on viewport, not on hover.

### What `partialPrefetching: true` changes (16.3.0+)

> Before Partial Prefetching, Next.js prefetched per visible link: a page with N links to N
> routes produced ~N route prefetches as those links entered the viewport.
>
> With `partialPrefetching: true`, Next.js prefetches **one reusable App Shell per route**
> instead. The App Shell contains rendered output that does not depend on a link's URL.
> URL-specific content, including content that depends on `params` or `searchParams`, resolves
> after navigation by default. App Shells are cached on the client, so links to the same route
> reuse one prefetch.

- Routes reading `cookies()`/`headers()` produce a session-specific App Shell, auto-detected and
  cached per session **on the client**.
- `<Link prefetch={true}>` on a Partial-Prefetching route makes the server render the route
  again at prefetch time with the destination URL resolved, so `use cache` calls keyed on
  `searchParams`/`params` and `use cache: private` results join the prefetch. **It costs a
  server invocation per prefetchable link.**
- Per-segment override: `export const prefetch = 'partial' | 'force-disabled'` (never write
  `'auto'`; it is the default). Only works with `cacheComponents`, never in a Client Component.
- Next 16 also deduplicates shared layouts across prefetches and prefetches only the missing
  parts. **Expect more requests with much lower total bytes.** This is intended.

### Writing links

```tsx filename="app/ui/post.tsx"
import Link from 'next/link'

export default async function Posts() {
  const posts = await getPosts()
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.slug}>
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </li>
      ))}
    </ul>
  )
}
```

Hover-only prefetch for long lists (`prefetch={active ? null : false}`):

```tsx filename="app/ui/hover-prefetch-link.tsx"
'use client'

import Link from 'next/link'
import { useState } from 'react'

function HoverPrefetchLink({ href, children }) {
  const [active, setActive] = useState(false)

  return (
    <Link
      href={href}
      prefetch={active ? null : false}
      onMouseEnter={() => setActive(true)}
    >
      {children}
    </Link>
  )
}
```

Pending feedback while a transition runs:

```tsx filename="app/ui/loading-indicator.tsx"
'use client'

import { useLinkStatus } from 'next/link'

export default function LoadingIndicator() {
  const { pending } = useLinkStatus()
  return (
    <span aria-hidden className={`link-hint ${pending ? 'is-pending' : ''}`} />
  )
}
```

`typedRoutes` is **off** in this project. If you turn it on, non-literal `href`s need
`as Route`, and wrapper components should be generic: `function Card<T extends string>({ href }: { href: Route<T> | URL })`.

---

## 6. Metadata API

`metadata` / `generateMetadata` are **Server Component only**. Two `<meta>` tags are always
emitted (`charset`, `viewport`).

### Static metadata

```tsx filename="app/blog/layout.tsx"
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'My Blog',
  description: '...',
}

export default function Layout() {}
```

### `generateMetadata`

```tsx filename="app/blog/[slug]/page.tsx"
import type { Metadata, ResolvingMetadata } from 'next'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export async function generateMetadata(
  { params, searchParams }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const slug = (await params).slug

  const post = await fetch(`https://api.vercel.app/blog/${slug}`).then((res) =>
    res.json()
  )

  return { title: post.title, description: post.description }
}
```

You can also type it with the route helper: `generateMetadata(props: PageProps<'/blog/[slug]'>)`.
Prefer the static `metadata` object whenever the value doesn't depend on the request.
Dedupe shared reads with `React.cache`:

```ts filename="app/lib/data.ts"
import { cache } from 'react'
import { db } from '@/app/lib/db'

// getPost will be used twice, but execute only once
export const getPost = cache(async (slug: string) => {
  const res = await db.query.posts.findFirst({ where: eq(posts.slug, slug) })
  return res
})
```

### Metadata + Cache Components (this app)

If `generateMetadata` reads runtime data or does an uncached fetch while the rest of the page is
fully prerenderable, **Next.js raises an error** and makes you choose. Either cache it:

```tsx filename="app/page.tsx"
export async function generateMetadata() {
  'use cache'
  const { title, description } = await db.query('site-metadata')
  return { title, description }
}
```

…or add an explicit dynamic marker to the page:

```tsx filename="app/page.tsx"
import { Suspense } from 'react'
import { cookies } from 'next/headers'
import { connection } from 'next/server'

export async function generateMetadata() {
  const token = (await cookies()).get('token')?.value
  return { title: 'Personalized Title' }
}

const Connection = async () => {
  await connection()
  return null
}

async function DynamicMarker() {
  return (
    <Suspense fallback={null}>
      <Connection />
    </Suspense>
  )
}

export default function Page() {
  // DO NOT place await connection() here
  // doing so prevents the article tag content from
  // being included in the static shell
  return (
    <>
      <article>Static content</article>
      <DynamicMarker />
    </>
  )
}
```

Metadata **merges shallowly** root → leaf; nested objects like `openGraph` are replaced
wholesale by the last segment that defines them. `other` merges by tag name.

### theme-color and viewport — the Next 16 way

`metadata.themeColor`, `metadata.colorScheme`, and `metadata.viewport` are **deprecated since
Next 14**. Use the separate `viewport` export / `generateViewport`:

```tsx filename="layout.tsx | page.tsx"
import type { Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: 'black',
}
```

With media queries:

```tsx filename="layout.tsx | page.tsx"
import type { Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'cyan' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}
```

```html filename="<head> output"
<meta name="theme-color" media="(prefers-color-scheme: light)" content="cyan" />
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="black" />
```

Other viewport fields: `width`, `height`, `initialScale`, `minimumScale`, `maximumScale`,
`userScalable`, `viewportFit` (`'auto' | 'contain' | 'cover'`), `interactiveWidget`,
`colorScheme`. Defaults are `width: 'device-width'`, `initialScale: 1`; an export overrides
only the fields it sets. To remove `initial-scale`, set `initialScale: undefined`.

**Viewport cannot stream.** If `generateViewport` touches runtime data you must either
`use cache` it, wrap the document `<body>` in `<Suspense fallback={null}>`, or set
`instant = false` on that segment. You cannot export both `viewport` and `generateViewport`
from the same segment.

### Icons, including a `data:` URI SVG favicon

```jsx filename="layout.js | page.js"
export const metadata = {
  icons: {
    icon: [
      { url: '/icon.png' },
      { url: '/icon-dark.png', media: '(prefers-color-scheme: dark)' },
    ],
    shortcut: '/shortcut-icon.png',
    apple: '/apple-icon.png',
    other: { rel: 'mask-icon', url: '/mask-icon.svg', color: '#000000' },
  },
}
```

```html filename="<head> output"
<link rel="shortcut icon" href="/shortcut-icon.png" />
<link rel="icon" href="/icon.png" />
<link rel="icon" href="/icon-dark.png" media="(prefers-color-scheme: dark)" />
<link rel="apple-touch-icon" href="/apple-icon.png" />
<link rel="mask-icon" href="/mask-icon.svg" color="#000000" />
```

| Category | Default `rel` |
| -------- | ------------- |
| `icon` | `icon` |
| `shortcut` | `shortcut icon` |
| `apple` | `apple-touch-icon` |
| `other` | `icon` |

Descriptor fields: `url` (`string | URL`, required), plus `type`, `sizes`, `color`, `rel`,
`media` (all `string`) and `fetchPriority` (`'high' | 'low' | 'auto'`).

Because `url` is just a string, a **data: URI SVG favicon** is expressed as a descriptor with
an explicit `type` (PROJECT pattern — keep the SVG single-quoted-attribute free and
URL-encode `#`, `<`, `>`, and spaces):

```tsx filename="app/layout.tsx"
import type { Metadata } from "next";

const faviconSvg =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#0a0a0a"/></svg>`
  );

export const metadata: Metadata = {
  icons: {
    icon: [{ url: faviconSvg, type: "image/svg+xml" }],
  },
};
```

> **Caveat**: `app/favicon.ico` (file-based metadata) takes precedence and will keep emitting
> its own `<link rel="icon">`. **Delete `app/favicon.ico` if you want the `data:` URI to be the
> only favicon.** The docs recommend the file-based Metadata API for icons generated from image
> files; use the `data:` URI only to avoid the extra network request for a trivial mark.

### File-based metadata available

`favicon.ico`, `icon.*`, `apple-icon.*`, `opengraph-image.*`, `twitter-image.*`, `robots.txt`,
`sitemap.xml` — plus `.js/.ts/.tsx` generators. For generated OG images use `ImageResponse`
from `next/og` (flexbox only, **no `display: grid`**):

```tsx filename="app/blog/[slug]/opengraph-image.tsx"
import { ImageResponse } from 'next/og'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // ...
}
```

---

## 7. Routing conventions and recommended layout for a large app

### Component hierarchy (render order, outermost first)

```
layout.js
  template.js
    error.js        (React error boundary)
      loading.js    (React Suspense boundary)
        not-found.js
          page.js  |  nested layout.js
```

Consequences:
- `loading.js` wraps `page.js` and nested layouts — **it does not cover the layout in its own
  segment.** Runtime data in a layout needs its own `<Suspense>`.
- `error.js` does not wrap the `layout.js`/`template.js` in the same segment → use
  `global-error.js` for root-layout failures.

### Route groups `(name)`

- Folder name in parentheses is stripped from the URL.
- Used for: organizing by team/feature, multiple root layouts, opting a subset of routes into a
  layout, scoping a `loading.tsx` to one page.
- **Route-group folders are excluded from `PageProps`/`LayoutProps` route literals.**
- Routes in different groups must not resolve to the same URL (`(marketing)/about` +
  `(shop)/about` = error).
- Navigating **across different root layouts triggers a full page load**, not a client transition.
- With multiple root layouts and no top-level `layout.js`, make sure `/` lives inside one group.

### `loading.tsx`

```tsx filename="app/dashboard/loading.tsx"
export default function Loading() {
  // You can add any UI inside Loading, including a Skeleton.
  return <LoadingSkeleton />
}
```

Under Cache Components, `loading.js` is treated as a **regular `<Suspense>` boundary**, not a
special prefetch marker. It takes no props. It can be a Client Component with `'use client'`.

### `error.tsx` — note the new `retry` prop

```tsx filename="app/dashboard/error.tsx"
'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'

export default function Error({
  error,
  retry,
}: {
  error: unknown
  retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div>
      <h2>Something went wrong!</h2>
      <button onClick={() => retry()}>Try again</button>
    </div>
  )
}
```

- `error` is typed **`unknown`**, not `Error`. Narrow with `instanceof Error` before reading
  `.message` or `.digest`.
- Use `retry()` (stable in 16.3.0). `reset()` still exists but only clears the error state
  without re-fetching — prefer `retry()`.
- Component-level boundaries use `catchError` from `next/error`:

```tsx filename="app/custom-error-boundary.tsx"
'use client'

import { catchError, type ErrorInfo } from 'next/error'

function ErrorFallback(props: { title: string }, { error, retry }: ErrorInfo) {
  const message = error instanceof Error ? error.message : String(error)
  return (
    <div>
      <h2>{props.title}</h2>
      <p>{message}</p>
      <button onClick={() => retry()}>Try again</button>
    </div>
  )
}

export default catchError(ErrorFallback)
```

- `global-error.tsx` must render its own `<html>`/`<body>`, cannot export `metadata` (use React's
  `<title>`), and does not get your global styles/theme.

### `not-found.tsx` / `template.tsx` / `default.tsx`

- `notFound()` + `not-found.js`. The root `app/not-found.js` ships with **every** route and
  loads any Client Components it imports on every page — keep it Server Components + `<Link>`.
- Status: 404 before streaming starts; 200 + `<meta name="robots" content="noindex">` after.
- `template.js` remounts per segment key on navigation (resets child Client Component state,
  re-runs effects). Search params do not trigger remounts.
- `default.js` is **mandatory for every parallel-route slot in Next 16** — builds fail without it.

### Recommended folder layout (PROJECT)

```
app/
  layout.tsx                 # root layout: html/body, fonts, globals.css
  globals.css
  not-found.tsx
  global-error.tsx
  (marketing)/
    layout.tsx               # LayoutProps<'/'>
    page.tsx                 # PageProps<'/'>
    pricing/page.tsx
  (app)/
    layout.tsx               # LayoutProps<'/'>  (group stripped)
    dashboard/
      layout.tsx             # LayoutProps<'/dashboard'>
      loading.tsx
      error.tsx
      page.tsx
      _components/           # private folder, never routable
      monitors/
        [id]/
          page.tsx           # PageProps<'/dashboard/monitors/[id]'>
          loading.tsx
  api/
    health/route.ts          # RouteContext<'/health'>  (if in a group)
components/
  ui/                        # shared presentational, mostly server
lib/
  data/                      # 'use cache' data access, server-only
  actions/                   # 'use server' mutations
docs/engineering/
public/
```

- Colocation is safe: nothing is routable without a `page`/`route` file. Use `_folder` for
  non-routable code you want explicitly excluded.
- Put `use cache` data functions in `lib/data/*` with `import 'server-only'` and an explicit
  `cacheLife` + `cacheTag` on each one.
- With alias `@/*` → `./*`, import as `@/lib/data/monitors`, `@/components/ui/button`.
- A `src/` folder is supported but this project does not use one; don't introduce it.

---

## 8. BREAKING CHANGES vs Next.js 15 — read this twice

### Async Request APIs — synchronous access is fully removed

Version 15 allowed temporary synchronous access. **Next 16 removes it.** These are
`await`-only: `cookies()`, `headers()`, `draftMode()`, `params` (in `layout`, `page`, `route`,
`default`, `opengraph-image`, `twitter-image`, `icon`, `apple-icon`), and `searchParams`
(in `page`). Codemod: `npx @next/codemod@canary next-async-request-api .`

### Image generation functions now receive Promises

```js filename="app/shop/[slug]/opengraph-image.js"
export async function generateImageMetadata({ params }) {
  const { slug } = params          // still sync here
  return [{ id: '1' }, { id: '2' }]
}

// Next.js 16 - asynchronous params and id access
export default async function Image({ params, id }) {
  const { slug } = await params    // params now async
  const imageId = await id         // id is now Promise<string> when using generateImageMetadata
}
```

Same for sitemaps:

```js filename="app/product/sitemap.js"
export default async function sitemap({ id }) {
  const resolvedId = await id      // id is now Promise<string>
  const start = Number(resolvedId) * 50000
}
```

### Turbopack is the default bundler

`next dev` and `next build` use Turbopack with no flag. `--turbopack`/`--turbo` are unnecessary;
`--webpack` opts out. **A custom `webpack` config makes `next build` fail** (even one injected by
a plugin). `experimental.turbopack` moved to top-level `turbopack`. Turbopack does **not** support
the Sass tilde (`~bootstrap/...`) prefix. Filesystem caching is on by default for dev and build.

### `middleware` → `proxy`

Rename `middleware.ts` → `proxy.ts` and the named export `middleware` → `proxy`. **The `edge`
runtime is NOT supported in `proxy`** — its runtime is `nodejs` and cannot be configured.
Config flags renamed: `skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`. Note: Proxy does
not apply directive transforms, so `'use cache'` has no effect there, and calling
`cacheLife`/`cacheTag` inside Proxy throws.

### `revalidateTag` signature changed

```ts
revalidateTag('posts')          // deprecated — TypeScript error
revalidateTag('posts', 'max')   // required second arg: a cacheLife profile
```

### Parallel routes require `default.js`

> All parallel route slots now require explicit `default.js` files. **Builds will fail without
> them.**

```tsx filename="app/@modal/default.tsx"
import { notFound } from 'next/navigation'

export default function Default() {
  notFound()
}
```

### `next lint` removed

`next build` no longer lints. The `eslint` key in next.config is removed. Use the ESLint CLI
(this project already has `"lint": "eslint"` and `eslint.config.mjs`). `@next/eslint-plugin-next`
defaults to **flat config**. `eslint-config-next@16` ships `eslint-plugin-react-hooks` **v7**,
which errors on things that passed in 15 — notably `react-hooks/set-state-in-effect`.

### Removed APIs

- **AMP** entirely (`next/amp`, `useAmp`, `export const config = { amp: true }`, `amp` config).
- **`serverRuntimeConfig` / `publicRuntimeConfig`** and `next/config`. Use env vars; call
  `await connection()` before reading `process.env` if the value must be read at runtime.
- **`unstable_rootParams`** → use `next/root-params`.
- **`experimental.dynamicIO`, `experimental.useCache`, `experimental.ppr`, `experimental_ppr`**.
- `devIndicators.appIsrStatus` / `buildActivity` / `buildActivityPosition`.
- Later 16.x removals: `experimental.viewTransition` (16.3), `experimental.appNewScrollHandler`
  (16.4), `experimental.lockDistDir` (16.5) — **do not add any of these**.
- `next/legacy/image` and `images.domains` are deprecated.

### `next/image` default changes (all breaking)

| Setting | Next 15 | Next 16 |
| ------- | ------- | ------- |
| `images.minimumCacheTTL` | 60s | **4 hours (14400s)** |
| `images.imageSizes` | included `16` | `16` **removed** |
| `images.qualities` | all allowed | **`[75]` only** (other values coerced; direct `/_next/image` with an unsupported `q` returns 400) |
| `images.maximumRedirects` | unlimited | **3** |
| local IPs | allowed | **blocked** (`images.dangerouslyAllowLocalIP`) |
| local `src` with query string | allowed | needs `images.localPatterns[].search` |

### Scroll behavior override removed

Next.js no longer overrides a global `scroll-behavior: smooth` during navigation. To restore the
old behavior add the attribute:

```tsx filename="app/layout.tsx"
<html lang="en" data-scroll-behavior="smooth">
```

### `error.tsx` prop change

`reset` → **`retry`** (stable 16.3.0), and `error` is typed `unknown` rather than `Error`.

### Build output / dev output changes

- `next dev` writes to `.next/dev`; dev and build can run concurrently. A lockfile prevents two
  `next dev` instances. (`tsconfig.json` must include `.next/dev/types/**/*.ts` — it does.)
- `size` and `First Load JS` were **removed** from `next build` output.
- During `next dev`, `process.argv` no longer contains `'dev'` inside next.config. Check
  `process.env.NODE_ENV === 'development'` instead.
- Turbopack tracing: `bunx next internal trace .next-profiles/trace-turbopack.bin`.

### Requirements

Node.js **20.9+** (18 dropped), TypeScript **5.1+**, Chrome/Edge/Firefox 111+, Safari 16.4+.

### Cache-Components-specific breaks (on, in this project)

These error the moment `cacheComponents: true` is set:

| Removed / changed | Replacement |
| ----------------- | ----------- |
| `export const dynamic = 'force-dynamic'` | Remove it. Uncached data + runtime APIs already run at request time. |
| `export const dynamic = 'force-static'` | Remove it, then make caching explicit with `use cache` + `cacheLife`. |
| `export const dynamic = 'error'` | Remove it; use `ensureStatic`. |
| `export const revalidate = 3600` | `'use cache'` + `cacheLife('hours')` |
| `export const revalidate = 0` | Remove it; uncached is the default. |
| `export const fetchCache = ...` | Remove; set caching at the data source with `use cache`. |
| `export const runtime = ...` | Remove (including `'nodejs'`). |
| `export const dynamicParams = ...` | Not supported. Remove. |
| `export const experimental_ppr = true` | Remove; PPR is the default. |
| `unstable_noStore()` | Not needed. Use `connection()` + `<Suspense>` if a component must run per request. |
| `generateStaticParams()` returning `[]` | Must return ≥ 1 param. |
| `unstable_cache` | Still works. Migrate to `'use cache'` + `cacheLife`/`cacheTag` when convenient. |
| `fetch(..., { next: { revalidate } })` route-wide semantics | Fetch is uncached unless inside a `use cache` scope. |

Also: `GET` Route Handlers follow the same prerendering model as pages. Bots/crawlers that
can't handle streamed metadata get a fully dynamic render — data sources available at build
must also be available at request time or they get a 500.

### AI-agent-specific behaviors in this repo

- `next dev` **writes and restores managed blocks in `AGENTS.md`** (`nextjs-agent-rules`,
  `nextjs-agent-upgrade`, and — because `experimental.agentFeedback: true` —
  `nextjs-agent-feedback`). Deleting them from a diff just recreates an uncommitted change;
  commit `AGENTS.md` with your work.
- `agentFeedback` is experimental, requires Next.js Telemetry, and never runs in CI.
- The dev overlay's **Copy prompt** button and the per-error pages under
  `node_modules/next/dist/docs/messages/` are the intended fix workflow.
- `node_modules/next/dist/docs/llms.txt` is the searchable index:
  `grep -i 'modal' node_modules/next/dist/docs/llms.txt`.

---

## 9. CSS: Tailwind v4 + `@tailwindcss/turbopack` + CSS Modules

### The loader rule and why `as: "*.css"` matters

Docs example:

```ts filename="next.config.ts"
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
      },
    },
  },
}
```

This project additionally sets `as: "*.css"`. That is safe and is explicitly documented:

> `as` renames the file for rule matching. The `*` stands for the original file name, so
> `as: '*.js'` makes `icon.svg` be treated as `icon.svg.js`. **When `as` has one leading `*`
> followed by a suffix the file name already ends with, the name is kept as is. For example,
> `as: '*.css'` on a `'*.css'` rule leaves `styles.module.css` unchanged, so it's still handled
> as a CSS Module.**

**Gotcha:** do not "fix" this to `as: '*.js'` or any other extension. That would rename
`*.module.css` and silently break CSS Modules (class-name hashing and the default export).

### CSS Modules

```css filename="app/blog/blog.module.css"
.blog {
  padding: 24px;
}
```

```tsx filename="app/blog/page.tsx"
import styles from './blog.module.css'

export default function Page() {
  return <main className={styles.blog}></main>
}
```

Other CSS gotchas:

- **Import order determines cascade order.** `base-button.module.css` is ordered before
  `page.module.css` when `<BaseButton>` is imported first. Keep CSS imports in one entry file
  per area, and **turn off import auto-sorters** (ESLint `sort-imports`) — they reorder CSS.
- Global CSS is **not removed on navigation** (React stylesheet integration + Suspense), so
  truly global CSS only. Tailwind utilities for component styling, CSS Modules for scoped
  custom CSS.
- CSS ordering can differ between dev and prod. **Verify with `bun run build`.**
- `experimental.cssChunking` defaults to `true`; `'graph'` is the Turbopack-only cost-based mode;
  `false`/`'strict'` are webpack-only (don't set them here).
- If you ever add `--webpack`, you must swap `@tailwindcss/turbopack` for `@tailwindcss/postcss`
  plus a `postcss.config.mjs`, and drop the `turbopack.rules` entry.

### Tailwind v4 is CSS-first — there is no `tailwind.config.js`

```css filename="app/globals.css"
@import 'tailwindcss';

@theme inline {
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
  --font-serif: var(--font-newsreader);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
}
```

- `@theme` defines design tokens; **`@theme inline`** is what you want when the value is itself a
  `var(...)` reference (such as a `next/font` variable or a `:root` custom property), so Tailwind
  inlines the reference instead of re-wrapping it.
- Token namespaces map to utilities: `--color-*` → `bg-*`/`text-*`/`border-*`, `--font-*` →
  `font-*`, `--spacing-*`, `--radius-*`, `--breakpoint-*`, etc. Adding `--color-brand: …`
  immediately yields `bg-brand`, `text-brand`.
- Raw runtime values (light/dark switches, `prefers-color-scheme` overrides) belong on `:root`
  in plain CSS; the `@theme inline` block only points at them.
- **Never add `tailwind.config.js`/`.ts`** — the docs only show it under the "Tailwind CSS v3"
  heading. Only fall back to v3 if you need very old browser support
  (`app/guides/tailwind-v3-css.md`).
- The `content` globs are gone; v4 auto-detects sources.
- Import Tailwind once, in `app/globals.css`, imported once from `app/layout.tsx`.
- PROJECT cleanup note: the scaffolded `app/globals.css` ends with
  `body { font-family: Arial, Helvetica, sans-serif; }`, which **overrides** the Geist
  `--font-sans` token. Replace it with `font-family: var(--font-sans);` or delete the rule and
  put `font-sans` on `<body>`.

---

## Quick checklist before opening a PR

- [ ] No `params`/`searchParams`/`cookies()`/`headers()` read synchronously.
- [ ] Pages/layouts typed with `PageProps<'/route'>` / `LayoutProps<'/route'>` (route group
      folders omitted from the literal).
- [ ] Every uncached async read and every runtime API read is inside `<Suspense>` **or**
      inside `use cache`.
- [ ] Every `use cache` scope has an explicit `cacheLife(...)`, and a `cacheTag(...)` if it is
      invalidated on demand.
- [ ] No `cookies()`/`headers()` inside a `use cache` scope — extract the value and pass it in.
- [ ] No `Date.now()` / `Math.random()` / `crypto.randomUUID()` during prerender without
      `await io()` + `<Suspense>` or `use cache`.
- [ ] No `dynamic`, `revalidate`, `fetchCache`, `runtime`, `dynamicParams`, `experimental_ppr`
      segment exports.
- [ ] `revalidateTag(tag, profile)` has both arguments.
- [ ] `error.tsx` uses `retry` and types `error` as `unknown`.
- [ ] Every parallel-route slot has a `default.tsx`.
- [ ] No `tailwind.config.*`; theme tokens live in `@theme inline` in `app/globals.css`.
- [ ] `bun run build` passes (not just `bun run dev`) — prerender validation is strictest there.
