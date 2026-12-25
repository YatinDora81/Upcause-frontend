/**
 * 54 §12.1 — every string the admin side of Status pages renders, verbatim.
 *
 * One module so the port's copy can be diffed against `temp/index-3.html` lines 1154–1180
 * without reading any JSX. The validation messages are **not** here: they live behind the seam
 * (`statusPages.upsertPage` / `postUpdate` / `addDomain`) and arrive as a `fields` map.
 */

import type { UpdateState } from "@/lib/api/contracts";

export const COPY = {
  title: "Status pages",
  lede: "The public side. Served from a snapshot, so it stays up when we are down.",
  newPage: "New page",

  empty: {
    title: "No status page yet",
    description:
      "Give your customers one place to see what is up, with 90 days of history and updates by email.",
  },

  card: {
    published: "Published",
    draft: "Draft",
    address: "Address",
    shows: "Shows",
    nothingYet: "Nothing yet",
    ownDomain: "Own domain",
    noDomain: "None",
    checkRecord: "Check the record now",
    subscribers: "Subscribers",
    confirmed: (n: number): string => `${n} confirmed`,
    updates: "Updates",
    updateFallbackTitle: "Update",
    noUpdates:
      "No update posted yet. Only the component state is automatic. Updates are written by a person.",
    postUpdate: "Post an update",
    edit: "Edit",
    addDomain: "Add a domain",
    remove: "Delete",
  },

  page: {
    newTitle: "New status page",
    editTitle: "Edit status page",
    createSubmit: "Create page",
    saveSubmit: "Save page",
    title: "Title",
    titlePlaceholder: "Example Shop",
    slug: "Address",
    slugPlaceholder: "example-shop",
    slugHint: "Lowercase letters, digits and hyphens. The page is at /status/…",
    shows: "Show these",
    groupOption: (name: string): string => `Group: ${name}`,
    visibility: "Visibility",
    publishedOption: "Published",
    created: "Page created.",
    saved: "Page saved.",
  },

  update: {
    title: "Post an update",
    submit: "Post, and mail subscribers",
    state: "State",
    incident: "About incident",
    noIncident: "None",
    incidentOption: (id: string, name: string): string => `${id}, ${name}`,
    titleField: "Title",
    titlePlaceholder: "Errors at checkout",
    body: "What is happening",
    bodyPlaceholder: "Say what is affected, what you are doing, and when you will write again.",
    posted: (subscribers: number): string =>
      `Posted. ${subscribers} subscribers are being mailed in batches.`,
  },

  domain: {
    title: "Use your own domain",
    submit: "Add domain",
    host: "Hostname",
    hostPlaceholder: "status.example.com",
    dnsTitle: "Create this DNS record",
    dnsLede:
      "We look for it every minute for a day. Then we ask the CDN for a certificate and the domain goes live.",
    type: "Type",
    typeValue: "TXT",
    name: "Name",
    recordName: (host: string): string => `_uptime.${host}`,
    value: "Value",
    copy: "Copy the value",
    done: "Done",
    found: (host: string): string => `Record found. ${host} is live.`,
  },

  confirm: {
    text: "Delete this status page? Its subscribers are removed with it.",
    ok: "Delete page",
  },

  deleted: "Deleted.",
} as const;

/** The four update states, in the source's order; the labels are `cap(x)`. */
export const UPDATE_STATES: readonly UpdateState[] = [
  "investigating",
  "identified",
  "monitoring",
  "resolved",
];

/** `db.incidents.slice(0, 8)` — the incident select never lists more than eight. */
export const UPDATE_INCIDENTS = 8;
