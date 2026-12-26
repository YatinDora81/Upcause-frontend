/** Sites (§12): one certificate per https host, one domain per registered domain. */

import type { Ms } from "./scalars";

export interface Site {
  readonly host: string;
  readonly domain: string;
  readonly issuer: string;
  readonly cert: Ms;
  readonly monitorIds: readonly string[];
}

export interface RegisteredDomain {
  readonly domain: string;
  readonly expires: Ms;
  readonly hosts: readonly string[];
}

export interface SitesSnapshot {
  readonly sites: readonly Site[];
  readonly domains: readonly RegisteredDomain[];
}
