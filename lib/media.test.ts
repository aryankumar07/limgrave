import { describe, expect, it } from "vitest";
import { isFinePointerDesktop, prefersReducedMotion } from "./media";

describe("media queries on the server", () => {
  it("returns false when window is undefined", () => {
    expect(typeof window).toBe("undefined");
    expect(prefersReducedMotion()).toBe(false);
    expect(isFinePointerDesktop()).toBe(false);
  });
});
