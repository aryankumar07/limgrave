import { describe, expect, it } from "vitest";
import { NAME_BLUR, nextBlur } from "./blur";

const run = (blur: number, speed: number, frames: number) => {
  for (let i = 0; i < frames; i++) blur = nextBlur(blur, speed, 1 / 60);
  return blur;
};

describe("nextBlur", () => {
  it("stays at 0 when nothing moves", () => expect(nextBlur(0, 0, 1 / 60)).toBe(0));
  it("grows with speed", () => expect(run(0, 1500, 60)).toBeGreaterThan(run(0, 500, 60)));
  it("never exceeds the maximum", () => {
    expect(run(0, 1e6, 600)).toBeLessThanOrEqual(NAME_BLUR.max);
    expect(run(0, 1e6, 600)).toBeCloseTo(NAME_BLUR.max);
  });
  it("clears gradually, then fully, after movement stops", () => {
    expect(nextBlur(4, 0, 1 / 60)).toBeGreaterThan(3);
    expect(run(4, 0, 60)).toBe(0);
  });
});
