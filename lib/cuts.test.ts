import { describe, expect, it } from "vitest";
import { cutFamily, snapSchedule, spacingToWidth, stepSequence } from "./cuts";

describe("snapSchedule", () => {
  it("starts at the roughest cut, holds it, then steps back to Regular", () =>
    expect(snapSchedule()).toEqual([
      { cut: 6, at: 0 },
      { cut: 5, at: 250 },
      { cut: 4, at: 350 },
      { cut: 3, at: 450 },
      { cut: 2, at: 550 },
      { cut: 1, at: 650 },
      { cut: 0, at: 750 },
    ]));
});

describe("stepSequence", () => {
  it("counts up inclusively", () => expect(stepSequence(0, 3)).toEqual([0, 1, 2, 3]));
  it("counts down inclusively", () => expect(stepSequence(6, 4)).toEqual([6, 5, 4]));
  it("returns a single step when from equals to", () => expect(stepSequence(2, 2)).toEqual([2]));
});

describe("cutFamily", () => {
  it("clamps to the heaviest cut", () => expect(cutFamily(99)).toBe('"Redaction 100", serif'));
  it("returns Regular for 0", () => expect(cutFamily(0)).toBe('"Redaction", serif'));
  it("clamps below 0 to Regular", () => expect(cutFamily(-3)).toBe('"Redaction", serif'));
  it("maps 4 to Redaction 50", () => expect(cutFamily(4)).toBe('"Redaction 50", serif'));
});

describe("spacingToWidth", () => {
  it("tightens a wider cut", () => expect(spacingToWidth(100, 110, 10)).toBe(-1));
  it("loosens a narrower cut on top of the normal spacing", () => expect(spacingToWidth(100, 95, 10, 1)).toBe(1.5));
  it("keeps the normal spacing for empty text", () => expect(spacingToWidth(0, 0, 0, 2)).toBe(2));
});
