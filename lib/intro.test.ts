import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { markIntroDone, onIntroDone, resetIntroForTests, introForced, shouldShowPreloader } from "./intro";

describe("shouldShowPreloader", () => {
  it("shows on a fresh session", () => expect(shouldShowPreloader(null, false)).toBe(true));
  it("skips once the session flag is set", () => expect(shouldShowPreloader("1", false)).toBe(false));
  it("skips with reduced motion", () => expect(shouldShowPreloader(null, true)).toBe(false));
  it("forced replay ignores the session flag", () => expect(shouldShowPreloader("1", false, true)).toBe(true));
  it("reduced motion beats forced replay", () => expect(shouldShowPreloader(null, true, true)).toBe(false));
});

describe("introForced (?intro replays the intro on every load)", () => {
  it("replays with a bare ?intro", () => expect(introForced("?intro")).toBe(true));
  it("replays with any value, e.g. old ?intro=languages links", () => expect(introForced("?intro=languages")).toBe(true));
  it("replays when other params come first", () => expect(introForced("?x=1&intro")).toBe(true));
  it("doesn't without the parameter", () => expect(introForced("")).toBe(false));
  it("ignores other parameters", () => expect(introForced("?introx=1")).toBe(false));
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
