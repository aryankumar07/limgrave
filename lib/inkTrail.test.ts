import { describe, expect, it } from "vitest";
import { alphaAt, fillGap, LIFE_MS, prune, radiusForSpeed, R_MAX, R_MIN, type InkPoint } from "./inkTrail";

const pt = (x: number, y: number, r = 6, t = 0): InkPoint => ({ x, y, r, t });

describe("radiusForSpeed", () => {
  it("is R_MIN at rest", () => expect(radiusForSpeed(0)).toBe(6));
  it("is R_MAX when fast", () => expect(radiusForSpeed(10)).toBe(28));
  it("never shrinks as speed rises", () => {
    let prev = -Infinity;
    for (let v = 0; v <= 3; v += 0.05) {
      const r = radiusForSpeed(v);
      expect(r).toBeGreaterThanOrEqual(prev);
      expect(r).toBeGreaterThanOrEqual(R_MIN);
      expect(r).toBeLessThanOrEqual(R_MAX);
      prev = r;
    }
  });
  it("treats bad input as rest", () => expect(radiusForSpeed(Number.NaN)).toBe(6));
});

describe("alphaAt", () => {
  it("is fully opaque at birth", () => expect(alphaAt(0)).toBe(1));
  it("is gone at LIFE_MS", () => expect(alphaAt(LIFE_MS)).toBe(0));
  it("eases out: a quarter left at half life", () => expect(alphaAt(300)).toBeCloseTo(0.25, 9));
});

describe("fillGap", () => {
  it("bridges a fast flick with no step over a third of the radius", () => {
    const a = pt(0, 0);
    const b = pt(300, 0, 6, 16);
    const pts = fillGap(a, b);
    expect(pts.at(-1)).toEqual(b);
    let prev = a;
    for (const p of pts) {
      expect(Math.hypot(p.x - prev.x, p.y - prev.y)).toBeLessThanOrEqual(2 + 1e-9);
      prev = p;
    }
  });
  it("interpolates radius and time", () => {
    const pts = fillGap(pt(0, 0, 6, 0), pt(12, 0, 12, 100));
    expect(pts[0].r).toBeGreaterThan(6);
    expect(pts[0].t).toBeGreaterThan(0);
    expect(pts.at(-1)).toEqual(pt(12, 0, 12, 100));
  });
  it("returns just b for identical points", () => {
    const b = pt(5, 5, 6, 10);
    expect(fillGap(pt(5, 5, 6, 0), b)).toEqual([b]);
  });
});

describe("prune", () => {
  it("keeps live points and drops expired ones", () => {
    const live = pt(0, 0, 6, 1);
    const dead = pt(0, 0, 6, 0);
    expect(prune([dead, live], 600)).toEqual([live]);
  });
});
