import { describe, expect, it } from "vitest";
import { burst, emitAlong, stepPixels } from "./trail";

function seeded(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

describe("emitAlong", () => {
  it("emits nothing below 40 px/s", () => {
    expect(emitAlong({ x: 0, y: 0 }, { x: 10, y: 0 }, 39, seeded())).toEqual([]);
  });

  it("caps a 120px move at 12 pixels sized within 8.8–28.6px", () => {
    const ps = emitAlong({ x: 0, y: 0 }, { x: 120, y: 0 }, 900, seeded());
    expect(ps.length).toBeGreaterThan(0);
    expect(ps.length).toBeLessThanOrEqual(12);
    for (const p of ps) {
      expect(p.size).toBeGreaterThanOrEqual(8.8);
      expect(p.size).toBeLessThanOrEqual(28.6);
      expect(p.alpha).toBeGreaterThanOrEqual(0.25);
      expect(p.alpha).toBeLessThanOrEqual(0.7);
    }
  });
});

describe("burst", () => {
  it("returns 60 pixels", () => expect(burst(100, 100, seeded())).toHaveLength(60));
});

describe("stepPixels", () => {
  it("removes pixels whose life has run out", () => {
    const ps = burst(0, 0, seeded());
    const maxLife = Math.max(...ps.map((p) => p.maxLife));
    expect(stepPixels(ps, maxLife + 0.01)).toEqual([]);
  });

  it("fades alpha as life runs down", () => {
    const [p] = emitAlong({ x: 0, y: 0 }, { x: 60, y: 0 }, 900, seeded(3));
    const [q] = stepPixels([p], p.maxLife / 2);
    expect(q.alpha).toBeLessThan(p.alpha);
    expect(q.life).toBeCloseTo(p.life - p.maxLife / 2);
  });
});
