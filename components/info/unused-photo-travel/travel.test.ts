import { describe, expect, it } from "vitest";
import { photoBox } from "@/lib/info/flow";
import { travel } from "./travel";

const ASPECT = 976 / 1600;
const screens = [
  { w: 1440, h: 900 },
  { w: 1920, h: 1080 },
  { w: 1024, h: 600 },
  { w: 768, h: 1024 },
];
const homeOn = (view: { w: number; h: number }) => photoBox(view, ASPECT, 72, false);

describe("travel", () => {
  it("starts exactly in the photo's own place", () => {
    const [view] = screens;
    const start = travel(homeOn(view), view, 0, 0);
    expect(start).toMatchObject({ y: 0, scale: 1, shade: 0 });
    expect(start.x).toBeCloseTo(0);
    // The track starts 300 px down, so this is what brings it back up to its place.
    expect(travel(homeOn(view), view, 300, 0)).toMatchObject({ y: -300, scale: 1, shade: 0 });
  });

  it("lands inside the left half, as large as fits", () => {
    for (const view of screens) {
      const home = homeOn(view);
      const { x, y, scale, shade } = travel(home, view, 300, 1);
      const [w, h] = [home.w * scale, home.h * scale];
      const left = home.x + home.w / 2 + x - w / 2;
      expect(left).toBeGreaterThanOrEqual(24 - 0.01);
      expect(left + w).toBeLessThanOrEqual(view.w / 2 - 24 + 0.01);
      expect(h).toBeLessThanOrEqual(view.h * 0.75 + 0.01);
      expect(Math.abs(w - (view.w / 2 - 48)) < 0.01 || Math.abs(h - view.h * 0.75) < 0.01).toBe(true);
      expect(y).toBeCloseTo(0);
      expect(shade).toBe(1);
    }
  });

  it("never covers the links on the way", () => {
    for (const view of screens) {
      const home = homeOn(view);
      for (let p = 0; p <= 1; p += 0.01) {
        const { x, scale } = travel(home, view, 0, p);
        const right = home.x + home.w / 2 + x + (home.w * scale) / 2;
        const bottom = view.h / 2 + (home.h * scale) / 2;
        // Three lines of about 80 px in the middle of a section that is still 1 - p below.
        const linksTop = view.h * (1.5 - p) - 120;
        expect(bottom <= linksTop || right <= view.w / 2).toBe(true);
      }
    }
  });

  it("darkens the mountains in the second half of the way", () => {
    const [view] = screens;
    const shade = (p: number) => travel(homeOn(view), view, 0, p).shade;
    expect(shade(0.45)).toBe(0);
    expect(shade(0.7)).toBeGreaterThan(0);
    expect(shade(0.7)).toBeLessThan(1);
    expect(shade(0.95)).toBe(1);
  });
});
