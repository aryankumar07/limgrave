import { describe, expect, it } from "vitest";
import { influence, levelToCut } from "./degrade";

describe("levelToCut", () => {
  it("maps levels to cuts via thresholds 0.18 and 0.55", () => {
    expect(levelToCut(0.1)).toBe(0);
    expect(levelToCut(0.3)).toBe(1);
    expect(levelToCut(0.9)).toBe(2);
  });
});

describe("influence", () => {
  it("is 1 at the cursor", () => expect(influence(0, 40, 0)).toBe(1));
  it("is 0 at the radius", () => expect(influence(40, 40, 0)).toBe(0));
  it("is clamped to 1 when boosted", () => expect(influence(10, 40, 1)).toBe(1));
  it("is 0 beyond the radius", () => expect(influence(80, 40, 1)).toBe(0));
});
