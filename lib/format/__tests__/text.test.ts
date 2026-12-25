import { test, expect } from "bun:test";
import { cap, causeWords, errWord, first, hostOf, initials } from "@/lib/format/text";

test("cap upper-cases the first character only", () => {
  expect(cap("open")).toBe("Open");
  expect(cap("on-call")).toBe("On-call");
  expect(cap("DOWN")).toBe("DOWN");
  expect(cap("")).toBe("");
});

test("first takes the leading word", () => {
  expect(first("Ada Lovelace")).toBe("Ada");
  expect(first("Ada")).toBe("Ada");
  expect(first("")).toBe("");
  expect(first(null)).toBe("");
  expect(first(undefined)).toBe("");
});

test("initials takes first and last word", () => {
  expect(initials("Ada Lovelace")).toBe("AL");
  expect(initials("Ada Byron King Lovelace")).toBe("AL");
  expect(initials("  Ada   Lovelace  ")).toBe("AL");
});

test("initials falls back to the first two letters of a single word", () => {
  expect(initials("Prince")).toBe("PR");
  expect(initials("jo")).toBe("JO");
  expect(initials("a")).toBe("A");
});

test("hostOf strips the scheme and everything from the first delimiter", () => {
  expect(hostOf("https://api.example.com/path?x=1#y")).toBe("api.example.com");
  expect(hostOf("http://example.com")).toBe("example.com");
  expect(hostOf("example.com")).toBe("example.com");
  expect(hostOf("https://example.com?q=1")).toBe("example.com");
  expect(hostOf("https://example.com#top")).toBe("example.com");
});

test("hostOf matches the scheme case-insensitively and does not lower-case the host", () => {
  expect(hostOf("HTTPS://Example.COM/x")).toBe("Example.COM");
});

test("causeWords resolves the known cause codes verbatim", () => {
  expect(causeWords("timeout")).toBe("did not answer in time");
  expect(causeWords("nxdomain")).toBe("its name does not exist");
  expect(causeWords("tls_hostname")).toBe("its certificate is for another name");
  expect(causeWords("keyword_present")).toBe("text that must not appear is there");
  expect(causeWords("perf_budget")).toBe("it is over its performance budget");
});

test("causeWords handles the open-ended http_<status> family", () => {
  expect(causeWords("http_404")).toBe("answered with status 404");
  expect(causeWords("http_502")).toBe("answered with status 502");
});

test("causeWords falls through to the raw code for anything unknown", () => {
  expect(causeWords("something_new")).toBe("something_new");
  expect(causeWords("toString")).toBe("toString");
});

test("errWord prefers the HTTP status", () => {
  expect(errWord({ code: 502, error: "timeout" })).toBe("HTTP 502");
  expect(errWord({ code: 404, error: "" })).toBe("HTTP 404");
});

test("errWord falls back to the raw cause code when there is no status", () => {
  expect(errWord({ error: "timeout" })).toBe("timeout");
  expect(errWord({ code: null, error: "connect" })).toBe("connect");
  expect(errWord({ code: 0, error: "no_reply" })).toBe("no_reply");
});
