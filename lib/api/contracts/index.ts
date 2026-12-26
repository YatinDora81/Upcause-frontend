/**
 * The contract surface. Transport-free: no `fetch`, no `Request`/`Response`, no React.
 * `lib/api/index.ts` re-exports this barrel, so every caller can import the seam and the types
 * it speaks in from one place.
 */

export * from "./result";
export * from "./scalars";
export * from "./queries";
export * from "./monitor";
export * from "./check";
export * from "./incident";
export * from "./notification";
export * from "./policy";
export * from "./schedule";
export * from "./integration";
export * from "./maintenance";
export * from "./status-page";
export * from "./team";
export * from "./audit";
export * from "./plan";
export * from "./billing";
export * from "./site";
export * from "./report";
export * from "./assistant";
export * from "./wire";
export * from "./api";
