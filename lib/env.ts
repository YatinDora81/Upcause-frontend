/**
 * The typed `NEXT_PUBLIC_*` contract.
 *
 * Every read is written as a full `process.env.NEXT_PUBLIC_…` member expression, because that
 * is the only form the bundler statically replaces. Destructuring `process.env` or building the
 * key at runtime yields `undefined` in the browser.
 */
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace NodeJS {
    // Declared, not indexed, so `process.env.NEXT_PUBLIC_…` survives
    // `noPropertyAccessFromIndexSignature` (§8.3) and stays in the literal member-expression
    // form the bundler statically replaces.
    interface ProcessEnv {
      readonly NEXT_PUBLIC_API_URL?: string;
      readonly NEXT_PUBLIC_AUTH_API?: string;
      readonly NEXT_PUBLIC_AFTER_AUTH?: string;
      readonly NEXT_PUBLIC_SIGNUP_URL?: string;
      readonly NEXT_PUBLIC_GOOGLE_CLIENT_ID?: string;
    }
  }
}

export interface PublicEnv {
  /** "" → the in-memory mock API. Any value → `createHttpApi({ baseUrl })` (§5.6). */
  readonly NEXT_PUBLIC_API_URL: string;
  /** "" → auth demo mode; `isDemo()` drives the `.auth-demo` note (§5.10). */
  readonly NEXT_PUBLIC_AUTH_API: string;
  /**
   * Left as `undefined` when unset, because `""` is a *meaningful* value here: it makes the
   * auth dialog's `done` pane reachable. `lib/config.ts` applies the `/monitors` default.
   */
  readonly NEXT_PUBLIC_AFTER_AUTH: string | undefined;
  /** "" → both branches of every `if (SIGNUP_URL)` stay live (31 §3.3). */
  readonly NEXT_PUBLIC_SIGNUP_URL: string;
  /** "" → the GSI script is never injected and the stand-in button stays (40 §…). */
  readonly NEXT_PUBLIC_GOOGLE_CLIENT_ID: string;
}

export const env: PublicEnv = {
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL ?? "",
  NEXT_PUBLIC_AUTH_API: process.env.NEXT_PUBLIC_AUTH_API ?? "",
  NEXT_PUBLIC_AFTER_AUTH: process.env.NEXT_PUBLIC_AFTER_AUTH,
  NEXT_PUBLIC_SIGNUP_URL: process.env.NEXT_PUBLIC_SIGNUP_URL ?? "",
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
};
