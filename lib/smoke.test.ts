import { describe, expect, it } from "vitest";
import { gridSize, isIdle, pointerSplat, splatRadius, SMOKE } from "./smoke";

describe("gridSize", () => {
  it("keeps the short side at the resolution and scales the long side", () => {
    expect(gridSize(1600, 800, 128)).toEqual({ w: 256, h: 128 });
    expect(gridSize(800, 1600, 128)).toEqual({ w: 128, h: 256 });
  });
  it("is square for a square box", () => expect(gridSize(500, 500, 64)).toEqual({ w: 64, h: 64 }));
  it("never returns zero for a collapsed box", () => {
    const g = gridSize(0, 0, 128);
    expect(g.w).toBeGreaterThan(0);
    expect(g.h).toBeGreaterThan(0);
  });
});

describe("pointerSplat", () => {
  const box = { w: 1000, h: 500 };
  it("maps the pointer to uv with y pointing up", () => {
    const s = pointerSplat({ x: 0, y: 0 }, { x: 250, y: 125 }, box);
    expect(s.u).toBeCloseTo(0.25, 9);
    expect(s.v).toBeCloseTo(0.75, 9);
  });
  it("pushes the fluid the way the pointer moved", () => {
    const s = pointerSplat({ x: 500, y: 250 }, { x: 510, y: 240 }, box);
    expect(s.dx).toBeGreaterThan(0);
    expect(s.dy).toBeGreaterThan(0); // moved up on screen = +y in uv
  });
  it("does not push when the pointer is still", () => {
    const s = pointerSplat({ x: 10, y: 10 }, { x: 10, y: 10 }, box);
    expect(s.dx).toBe(0);
    expect(s.dy).toBe(0);
  });
  it("scales the push by SMOKE.force", () => {
    const s = pointerSplat({ x: 0, y: 250 }, { x: 10, y: 250 }, { w: 500, h: 500 });
    expect(s.dx).toBeCloseTo((10 / 500) * SMOKE.force, 9);
  });
});

describe("splatRadius", () => {
  it("widens with a landscape aspect so splats stay round", () =>
    expect(splatRadius(2)).toBeCloseTo((SMOKE.splatRadius / 100) * 2, 12));
  it("is the base radius for portrait or square", () =>
    expect(splatRadius(0.5)).toBeCloseTo(SMOKE.splatRadius / 100, 12));
});

describe("isIdle", () => {
  it("is busy just before idleMs and idle at it", () => {
    expect(isIdle(0, SMOKE.idleMs - 1)).toBe(false);
    expect(isIdle(0, SMOKE.idleMs)).toBe(true);
  });
});
