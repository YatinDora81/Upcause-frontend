/**
 * 55 §C.4 — the three whitespace-exact blocks the "Monitors as code" tab prints.
 *
 * Every space here is load-bearing: the file is the `JSON.stringify(obj, null, 2)` output of
 * the source's object literal, key order included, and the CLI block is column-aligned.
 */

/** 55 §C.4.1 — rendered inside `card("uptime.json", …)` as a `pre.ev`. */
export const UPTIME_JSON = `{
  "groups": [
    {
      "key": "shop",
      "name": "Shop"
    }
  ],
  "monitors": [
    {
      "key": "nightly-backup",
      "type": "cron",
      "name": "Nightly backup",
      "interval_s": 86400,
      "spec": {
        "grace_s": 1800
      }
    },
    {
      "key": "orders-api",
      "type": "http",
      "name": "Orders API",
      "target": "https://api.example.com/v1/orders",
      "interval_s": 60,
      "group": "shop",
      "policy": "Checkout"
    }
  ]
}`;

// 55 §C.4.2, the source's own comment: kept on one line, with \n for the line breaks, so an
// editor that re-indents this file cannot shift the commands. `…` is U+2026.
export const CLI_SNIPPET =
  "export UPTIME_API_URL=https://app.example.net\nexport UPTIME_API_KEY=upk_…\n\nuptime plan  -f uptime.json    # what would change\nuptime apply -f uptime.json    # do it";

/**
 * 55 §C.4.3 — the dry-run plan. The marker is a space when `m_58` already exists and `+` when
 * it does not; the summary line is hardcoded to "1 to create" even when the marker implies two
 * creations. Reproduced verbatim, not computed.
 */
export const dryRunPlan = (nightlyBackupExists: boolean): string =>
  "  group    shop\n" +
  `${nightlyBackupExists ? " " : "+"} monitor  nightly-backup\n` +
  "+ monitor  orders-api\n" +
  "\n" +
  "1 to create, nothing to change, nothing to delete.";

/** 55 §C.4.3 — the monitor the marker logic asks about. */
export const DRY_RUN_PROBE_ID = "m_58";
