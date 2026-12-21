import { describe, expect, it } from "vitest";
import { createFollowers, followFactor, isSettled, stepFollowers } from "./dotTrail";

describe("followFactor", () => {
  it("equals the per-frame ease at 60 fps", () => expect(followFactor(0.35, 1 / 60)).toBeCloseTo(0.35));
  it("covers the same ground in two 120 fps frames as in one 60 fps frame", () => {
    const half = followFactor(0.35, 1 / 120);
    expect(1 - (1 - half) ** 2).toBeCloseTo(0.35);
  });
  it("is 0 for no elapsed time and stays below 1 for long frames", () => {
    expect(followFactor(0.35, 0)).toBe(0);
    expect(followFactor(0.35, 1)).toBeLessThanOrEqual(1);
  });
});

describe("createFollowers", () => {
  it("stacks every follower on the start point", () => {
    expect(createFollowers(3, { x: 5, y: 7 })).toEqual([
      { x: 5, y: 7 },
      { x: 5, y: 7 },
      { x: 5, y: 7 },
    ]);
  });
});

describe("stepFollowers", () => {
  it("moves each follower toward the one in front of it", () => {
    const next = stepFollowers({ x: 100, y: 0 }, createFollowers(3, { x: 0, y: 0 }), 1 / 60, 0.5);
    expect(next[0].x).toBeCloseTo(50);
    expect(next[1].x).toBeCloseTo(25);
    expect(next[2].x).toBeCloseTo(12.5);
  });

  it("strings the followers out behind a moving lead, in order", () => {
    let f = createFollowers(3, { x: 0, y: 0 });
    for (let x = 10; x <= 200; x += 10) f = stepFollowers({ x, y: 0 }, f, 1 / 60, 0.35);
    expect(f[0].x).toBeGreaterThan(f[1].x);
    expect(f[1].x).toBeGreaterThan(f[2].x);
    expect(f[2].x).toBeLessThan(200);
  });

  it("merges every follower into a still lead within half a second", () => {
    let f = createFollowers(3, { x: 0, y: 0 });
    const lead = { x: 300, y: -120 };
    for (let i = 0; i < 30; i++) f = stepFollowers(lead, f, 1 / 60, 0.35);
    expect(isSettled(lead, f)).toBe(true);
    for (const p of f) expect(p).toEqual(lead);
  });

  it("does not mutate its input", () => {
    const f = createFollowers(1, { x: 0, y: 0 });
    stepFollowers({ x: 10, y: 10 }, f, 1 / 60, 0.35);
    expect(f[0]).toEqual({ x: 0, y: 0 });
  });
});

describe("isSettled", () => {
  it("is false while any follower is away from the lead", () => {
    expect(isSettled({ x: 0, y: 0 }, [{ x: 0, y: 0 }, { x: 4, y: 0 }])).toBe(false);
  });
});
