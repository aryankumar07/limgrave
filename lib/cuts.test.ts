import { describe, expect, it } from "vitest";
import { cutFamily, stepSequence } from "./cuts";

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
