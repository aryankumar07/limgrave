import { describe, expect, it } from "vitest";
import { cutFamily } from "./cuts";
import {
  blurFor,
  fitScale,
  greetingSchedule,
  helloFont,
  WORDS_MS,
  HELLO_HOLD_MS,
  WIPE_MS,
} from "./greetings";

describe("greetingSchedule", () => {
  const d = greetingSchedule(12, 1500);
  it("one duration per word", () => expect(d).toHaveLength(12));
  it("sums to the total", () => expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1500, 6));
  it("never slows down", () => d.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(d[i])));
  it("ends about 5.5x faster than it starts", () => expect(d[0] / d[11]).toBeCloseTo(5.5, 6));
  it("blurs the opening words fully and the last ones not at all", () => {
    expect(blurFor(d[0])).toBe(12);
    expect(blurFor(d[11])).toBe(0);
  });
  it("handles an empty list", () => expect(greetingSchedule(0, 1500)).toEqual([]));
  it("handles one word", () => expect(greetingSchedule(1, 1500)).toEqual([1500]));
  it("never yields NaN or non-positive durations", () =>
    [1, 2, 3, 30].forEach((n) => greetingSchedule(n, 1500).forEach((v) => expect(v).toBeGreaterThan(0))));
});

describe("time budget", () => {
  it("finishes well inside the 4000 ms fail-safe", () =>
    expect(WORDS_MS + HELLO_HOLD_MS + WIPE_MS).toBeLessThanOrEqual(2500));
});

describe("helloFont (final review #1: no system-serif flash on a cold first visit)", () => {
  it("uses a degraded cut once it has loaded", () => expect(helloFont(6, () => true)).toBe(cutFamily(6)));
  it("stays on Regular while the cut is still loading", () => expect(helloFont(6, () => false)).toBe(""));
  it("Regular (cut 0) is always the inherited font", () => expect(helloFont(0, () => true)).toBe(""));
});

describe("blurFor (smooth seam)", () => {
  it("full blur for slow words", () => expect(blurFor(250)).toBe(12));
  it("none for the fastest", () => expect(blurFor(50)).toBe(0));
  it("halfway in between", () => expect(blurFor(150)).toBeCloseTo(6, 6));
  it("never increases as words speed up", () => {
    const b = greetingSchedule(12, WORDS_MS).map(blurFor);
    b.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(b[i]));
  });
});

describe("fitScale (steady width)", () => {
  it("scales toward the target", () => expect(fitScale(100, 110)).toBeCloseTo(1.1, 6));
  it("caps growth at 1.25", () => expect(fitScale(40, 200)).toBe(1.25));
  it("caps shrink at 0.8", () => expect(fitScale(400, 100)).toBe(0.8));
  it("unmeasured (0 px) words stay unscaled", () => expect(fitScale(0, 100)).toBe(1));
});

