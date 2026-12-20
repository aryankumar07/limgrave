import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { markIntroDone, onIntroDone, resetIntroForTests, shouldShowPreloader } from "./intro";

describe("shouldShowPreloader", () => {
  it("shows on a fresh session", () => expect(shouldShowPreloader(null, false)).toBe(true));
  it("skips once the session flag is set", () => expect(shouldShowPreloader("1", false)).toBe(false));
  it("skips with reduced motion", () => expect(shouldShowPreloader(null, true)).toBe(false));
});

describe("onIntroDone", () => {
  const g = globalThis as unknown as { window?: EventTarget };
  beforeEach(() => {
    g.window = new EventTarget();
    resetIntroForTests();
  });
  afterEach(() => {
    delete g.window;
  });

  it("fires a callback registered before markIntroDone exactly once", () => {
    let n = 0;
    onIntroDone(() => n++);
    markIntroDone();
    markIntroDone();
    expect(n).toBe(1);
  });

  it("fires immediately when registered after the intro is done", () => {
    markIntroDone();
    let n = 0;
    onIntroDone(() => n++);
    expect(n).toBe(1);
  });

  it("never fires once unsubscribed", () => {
    let n = 0;
    const off = onIntroDone(() => n++);
    off();
    markIntroDone();
    expect(n).toBe(0);
  });
});
