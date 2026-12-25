import { test, expect } from "bun:test";
import { every, money, num, pct, usd } from "@/lib/format/number";

test("pct defaults to two decimals", () => {
  expect(pct(0)).toBe("0.00%");
  expect(pct(99.987)).toBe("99.99%");
  expect(pct(100)).toBe("100.00%");
});

test("pct honours an explicit precision", () => {
  expect(pct(99.987, 1)).toBe("100.0%");
  expect(pct(99.4, 1)).toBe("99.4%");
  expect(pct(99.987, 0)).toBe("100%");
});

test("pct renders missing data as the em dash", () => {
  expect(pct(null)).toBe("—");
  expect(pct(undefined)).toBe("—");
  expect(pct(Number.NaN)).toBe("—");
  expect(pct(null)).toBe("—");
});

test("every renders sub-minute intervals in seconds", () => {
  expect(every(30)).toBe("30 s");
  expect(every(59)).toBe("59 s");
});

test("every renders sub-hour intervals in minutes, one decimal, trailing zero dropped", () => {
  expect(every(60)).toBe("1 min");
  expect(every(90)).toBe("1.5 min");
  expect(every(180)).toBe("3 min");
  expect(every(300)).toBe("5 min");
  expect(every(600)).toBe("10 min");
  expect(every(3599)).toBe("60 min");
});

test("every renders up to a whole day in hours", () => {
  expect(every(3600)).toBe("1 h");
  expect(every(5400)).toBe("1.5 h");
  expect(every(86_400)).toBe("24 h");
});

test("every renders beyond a day in days", () => {
  expect(every(86_401)).toBe("1 days");
  expect(every(172_800)).toBe("2 days");
});

test("money is en-US with exactly two decimals", () => {
  expect(money(0)).toBe("$0.00");
  expect(money(1240)).toBe("$1,240.00");
  expect(money(372 * (10 / 3))).toBe("$1,240.00");
  expect(money(391 * (10 / 3))).toBe("$1,303.33");
  expect(money(29 * (10 / 3))).toBe("$96.67");
});

test("usd rounds to whole dollars and groups with en-US separators", () => {
  expect(usd(12_000)).toBe("$12,000");
  expect(usd(12_000 / 60)).toBe("$200");
  expect(usd(0.5)).toBe("$1");
  expect(usd(0.4)).toBe("$0");
});

test("usd matches the escalation simulator's published checkpoints", () => {
  const cost = (t: number): number => ((29 + t) * 12_000) / 3600;
  expect(usd(cost(0))).toBe("$97");
  expect(usd(cost(300))).toBe("$1,097");
  expect(usd(cost(600))).toBe("$2,097");
});

test("num groups integers the en-US way regardless of the host locale", () => {
  expect(num(0)).toBe("0");
  expect(num(100)).toBe("100");
  expect(num(1000)).toBe("1,000");
  expect(num(3000)).toBe("3,000");
  expect(num(1_234_567)).toBe("1,234,567");
});
