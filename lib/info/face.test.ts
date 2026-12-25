import { describe, expect, it } from "vitest";
import { drop, eye, mouth, nearness, pupil, sweat, toPath, wobble, type Pt } from "./face";

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const area = (points: Pt[]) =>
  Math.abs(points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    return sum + x * ny - nx * y;
  }, 0)) / 2;
const size = (values: number[]) => Math.max(...values) - Math.min(...values);

describe("eye", () => {
  it("is a circle that squeezes into an arc above its centre", () => {
    const idle = eye([100, 100], 50, 0);
    idle.forEach((p) => expect(dist(p, [100, 100])).toBeCloseTo(50));
    const laughing = eye([100, 100], 50, 1);
    expect(laughing).toHaveLength(idle.length);
    laughing.forEach(([, y]) => expect(y).toBeLessThanOrEqual(100.01));
    expect(size(laughing.map((p) => p[1]))).toBeGreaterThan(20);
  });
  it("shuts to a line that hangs below its centre, unless it laughs", () => {
    const shut = eye([100, 100], 50, 0, 1);
    expect(area(shut)).toBeCloseTo(0);
    shut.forEach(([, y]) => expect(y).toBeGreaterThanOrEqual(99.99));
    expect(size(shut.map((p) => p[0]))).toBeCloseTo(100);
    expect(toPath(eye([100, 100], 50, 1, 1))).toBe(toPath(eye([100, 100], 50, 1)));
  });
});

describe("mouth", () => {
  it("is a zigzag line that opens wide", () => {
    const idle = mouth([200, 200], 240, 0, 1.3);
    expect(area(idle)).toBeCloseTo(0);
    expect(size(idle.map((p) => p[1]))).toBeGreaterThan(20);
    const open = mouth([200, 200], 240, 1, 1.3);
    expect(open).toHaveLength(idle.length);
    expect(size(open.map((p) => p[1]))).toBeGreaterThan(80);
    expect(size(open.map((p) => p[0]))).toBeCloseTo(240);
  });
  it("ripples with time", () => {
    expect(mouth([200, 200], 240, 0, 0)).not.toEqual(mouth([200, 200], 240, 0, 0.4));
  });
  it("wiggles harder when nervous", () => {
    const height = (nerves: number) => size(mouth([200, 200], 240, 0, 1.3, nerves).map((p) => p[1]));
    expect(height(1)).toBeGreaterThan(height(0) * 1.3);
    expect(area(mouth([200, 200], 240, 0, 1.3, 1))).toBeCloseTo(0);
  });
});

describe("nearness", () => {
  const box = { left: 100, top: 100, right: 300, bottom: 200 };
  it("grows from 0 to 1 on the way to a box", () => {
    expect(nearness([200, 150], box, 100)).toBe(1);
    expect(nearness([350, 150], box, 100)).toBeCloseTo(0.5);
    expect(nearness([400, 150], box, 100)).toBe(0);
    expect(nearness([900, 900], box, 100)).toBe(0);
  });
});

describe("sweat", () => {
  it("runs down, small at both ends of its way, again and again", () => {
    const way = Array.from({ length: 50 }, (_, i) => sweat([50, 20], 80, i / 50));
    way.forEach(({ at, size }, i) => {
      expect(at[0]).toBe(50);
      expect(size).toBeGreaterThanOrEqual(0);
      expect(size).toBeLessThanOrEqual(1);
      if (i) expect(at[1]).toBeGreaterThan(way[i - 1].at[1]);
    });
    expect(way[0].size).toBe(0);
    expect(way[49].size).toBeLessThan(0.2);
    expect(Math.max(...way.map((d) => d.size))).toBe(1);
    expect(sweat([50, 20], 80, 3.25).at[1]).toBeCloseTo(sweat([50, 20], 80, 0.25).at[1]);
  });
});

describe("drop", () => {
  it("is pointed at the top and round at the bottom", () => {
    const points = drop([0, 0], 10);
    expect(size(points.map((p) => p[1]))).toBeCloseTo(20);
    const width = (from: number, to: number) => size(points.filter(([, y]) => y >= from && y <= to).map((p) => p[0]));
    expect(width(1, 8)).toBeGreaterThan(2 * width(-10, -7));
  });
});

describe("wobble", () => {
  const line = eye([0, 0], 50, 0);
  it("moves every point a little, differently for each seed", () => {
    const drawn = wobble(line, 3, 7);
    drawn.forEach((p, i) => expect(dist(p, line[i])).toBeLessThanOrEqual(3));
    expect(drawn).not.toEqual(line);
    expect(drawn).toEqual(wobble(line, 3, 7));
    expect(drawn).not.toEqual(wobble(line, 3, 8));
  });
});

describe("pupil", () => {
  it("looks at the target without leaving the eye", () => {
    for (const target of [[5000, 100], [-4000, 9000], [103, 101], [100, 100]] as Pt[]) {
      expect(dist(pupil([100, 100], 50, 20, target), [100, 100])).toBeLessThanOrEqual(30);
    }
    expect(pupil([100, 100], 50, 20, [5000, 100])[0]).toBeGreaterThan(115);
  });
});

describe("toPath", () => {
  it("draws a closed line", () => {
    expect(toPath([[0, 0], [10.123, 5], [0, 9]])).toBe("M0 0L10.1 5L0 9Z");
  });
});
