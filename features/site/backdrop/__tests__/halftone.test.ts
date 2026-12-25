import { test, expect } from "bun:test";
import { buildHorizon, type Horizon, type HorizonInput } from "@/features/site/backdrop/horizon";

/** `.end`'s box at the 1160px measure: `--band:clamp(96px,11vw,150px)`. */
const END: HorizonInput = { width: 1160, height: 150, spike: 0, mark: 0.78, noteWidth: 70 };

const drawn = (input: Partial<HorizonInput> = {}): Horizon => {
  const out = buildHorizon({ ...END, ...input });
  if (out === null) throw new Error("expected a horizon");
  return out;
};

/** One dot is `M… a… a…`; counting the move commands counts the dots. */
const dots = (d: string): number => (d.match(/M/g) ?? []).length;

test("a box below the bail-out is not drawn at all", () => {
  expect(buildHorizon({ ...END, width: 59 })).toBeNull();
  expect(buildHorizon({ ...END, height: 39 })).toBeNull();
  expect(buildHorizon({ ...END, width: 60, height: 40 })).not.toBeNull();
});

test("the calm horizon draws the line and the ink under it, and no outage", () => {
  const out = drawn();
  expect(dots(out.line)).toBeGreaterThan(100);
  expect(dots(out.ink)).toBeGreaterThan(100);
  expect(out.hot).toBe("M0 0");
});

test("every coordinate is rounded to one decimal", () => {
  const out = drawn();
  for (const d of [out.ink, out.line, out.mark, out.ring]) {
    expect(d).not.toMatch(/\d\.\d\d/);
  }
});

test("the mark is a dashed stem up to h*0.12 + 5 with a ring on top", () => {
  const out = drawn();
  // xm = 1160 * .78 = 904.8; top = 150 * .12 = 18.
  expect(out.mark).toMatch(/^M904\.8 \d+(\.\d)?V23$/);
  expect(out.ring).toBe("M900.8 18a4 4 0 1 0 8 0a4 4 0 1 0 -8 0");
});

test("the note sits 14px to the right of the mark, at the ring's height", () => {
  expect(drawn().note).toEqual({ left: 918.8, top: 18 });
});

test("the note flips to the other side when it would overflow the box", () => {
  // xm = 1136.8, so 1150.8 + 70 > 1160 - 12 and it moves to 1136.8 - 14 - 70.
  expect(drawn({ mark: 0.98 }).note).toEqual({ left: 1052.8, top: 18 });
});

test("no mark means no mark path, no ring and — with no spike — no note", () => {
  const out = drawn({ mark: 0 });
  expect(out.mark).toBe("");
  expect(out.ring).toBe("");
  expect(out.note).toBeNull();
});

test("a spike stands up out of the line in its own path", () => {
  const out = drawn({ spike: 0.62, mark: 0 });
  expect(out.hot).not.toBe("M0 0");
  expect(dots(out.hot)).toBeGreaterThan(0);
  // Anchored one plateau plus one grid step right of xs = 1160 * .62 = 719.2, at peak = 24.
  expect(out.note).toEqual({ left: 743.4, top: 24 });
});

test("the spike is pinned inside the content column on an ultra-wide box", () => {
  // w * spike = 3600 would land far outside the 1160px measure; w/2 + 470 = 2470 wins.
  const wide = drawn({ width: 4000, spike: 0.9, mark: 0, noteWidth: 70 });
  const half = Math.max(Math.min(12, Math.max(8, 4000 / 120)) * 1.5, 4000 * 0.012);
  expect(wide.note?.left).toBe(Math.round((2470 + half + 12) * 10) / 10);
});

test("the grid pitch is clamped to 8…12px, so a wider box is not a denser one", () => {
  const narrow = dots(drawn({ width: 600, height: 150, mark: 0 }).line);
  const wide = dots(drawn({ width: 2400, height: 150, mark: 0 }).line);
  // 600/120 = 5 → gap 8 → 75 columns; 2400/120 = 20 → gap 12 → 200 columns.
  expect(wide / narrow).toBeGreaterThan(1.5);
  expect(wide / narrow).toBeLessThan(4);
});

test("the same box always produces the same dots", () => {
  expect(drawn()).toEqual(drawn());
});
