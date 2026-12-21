import { afterEach, describe, expect, it } from "vitest";
import { exploreLayout, gridLayout, listLayout, CAPTION_H, PARALLAX_MARGIN, wrapRange, type Viewport } from "./canvas/layout";
import { shouldBlockClick, tileSources } from "./canvas/tiles";
import { cancelGateOverlayTimer, introForced, preloaderGateScript } from "./intro";
import { emWidths } from "./emWidths";
import { linkLabel } from "./linkLabel";

describe("shouldBlockClick (I1: keyboard after drag)", () => {
  it("never blocks keyboard-activated clicks (detail 0)", () => expect(shouldBlockClick(50, 0)).toBe(false));
  it("blocks a pointer click that ended a drag", () => expect(shouldBlockClick(50, 1)).toBe(true));
  it("allows a pointer click with a tiny wiggle", () => expect(shouldBlockClick(3, 1)).toBe(false));
});

describe("tileSources (I2: fill the explore pattern)", () => {
  it("is the identity for 12 projects", () => expect(tileSources(12)).toEqual([...Array(12).keys()]));
  it("repeats projects to fill at least 12 tiles in whole rows of 4", () => {
    expect(tileSources(5)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4, 0, 1]);
    expect(tileSources(13)).toHaveLength(16);
    expect(tileSources(9)).toHaveLength(12);
  });

  for (const n of [5, 7, 9]) {
    it(`leaves no holes in explore with ${n} projects`, () => {
      const vp: Viewport = { w: 1440, h: 900, mobile: false };
      const base = [4 / 3, 3 / 4, 1, 16 / 9];
      const aspects = tileSources(n).map((p) => base[p % 4]);
      const layout = exploreLayout(aspects, vp);
      for (let k = 0; k < 20; k++) {
        const off = { x: (layout.period.x * k) / 20, y: (layout.period.y * k) / 20 };
        const centres = layout.slots.map((s) => ({
          x: wrapRange(s.x, off.x, layout.period.x, vp.w, s.w) + s.w / 2,
          y: wrapRange(s.y, off.y, layout.period.y, vp.h, s.h + CAPTION_H) + (s.h + CAPTION_H) / 2,
        }));
        for (let i = 0; i <= 8; i++)
          for (let j = 0; j <= 8; j++) {
            const p = { x: (vp.w * i) / 8, y: (vp.h * j) / 8 };
            const d = Math.min(...centres.map((c) => Math.hypot(c.x - p.x, c.y - p.y)));
            expect(d).toBeLessThanOrEqual(400);
          }
      }
    });
  }
});

describe("parallax margin (re-graded Minor 1: edge blink)", () => {
  const vp: Viewport = { w: 1440, h: 900, mobile: false };
  const aspects = Array.from({ length: 12 }, (_, i) => [4 / 3, 3 / 4, 1, 16 / 9][i % 4]);
  for (const [name, fn] of [["explore", exploreLayout], ["grid", gridLayout], ["list", listLayout]] as const) {
    it(`${name} period leaves room for parallax drift`, () => {
      const l = fn(aspects, vp);
      const maxW = Math.max(...l.slots.map((s) => s.w));
      const maxH = Math.max(...l.slots.map((s) => s.h + CAPTION_H));
      if (l.period.x) expect(l.period.x).toBeGreaterThanOrEqual(vp.w + maxW + PARALLAX_MARGIN);
      if (l.period.y) expect(l.period.y).toBeGreaterThanOrEqual(vp.h + maxH + PARALLAX_MARGIN);
    });
  }
});

describe("preloaderGateScript fail-safes (I3: slow or failed JS)", () => {
  const g = globalThis as Record<string, unknown>;
  afterEach(() => {
    for (const k of ["document", "window", "sessionStorage", "setTimeout", "location"]) delete g[k];
  });
  function run(hydrated: boolean) {
    const timers: (() => void)[] = [];
    const html = { dataset: {} as Record<string, string> };
    g.document = { documentElement: html };
    g.window = { matchMedia: () => ({ matches: false }), __hydrated: false } as Record<string, unknown>;
    g.sessionStorage = { getItem: () => null };
    g.setTimeout = (fn: () => void) => timers.push(fn);
    new Function(preloaderGateScript)();
    html.dataset.js = "1";
    expect(html.dataset.preloading).toBe("1");
    (g.window as Record<string, unknown>).__hydrated = hydrated;
    timers.forEach((t) => t());
    return html.dataset;
  }
  it("drops the overlay and the JS-only hidden states when the app never hydrates", () => {
    const ds = run(false);
    expect(ds.preloading).toBeUndefined();
    expect(ds.js).toBeUndefined();
  });
  it("keeps the JS states once hydrated", () => {
    const ds = run(true);
    expect(ds.js).toBe("1");
  });
  function gate(flag: string | null, search: string, reduced = false) {
    const html = { dataset: {} as Record<string, string> };
    g.document = { documentElement: html };
    g.window = { matchMedia: () => ({ matches: reduced }) } as Record<string, unknown>;
    g.sessionStorage = { getItem: () => flag };
    g.setTimeout = () => 0;
    g.location = { search };
    new Function(preloaderGateScript)();
    return html.dataset.preloading;
  }
  it("gate and introForced agree on which URLs force a replay", () => {
    for (const search of ["", "?intro", "?intro=languages", "?intro=fonts", "?x=1&intro", "?introx=1", "?x=intro"]) {
      const gateForced = gate("1", search) === "1";
      expect([search, gateForced]).toEqual([search, introForced(search)]);
    }
  });
  it("gate replays with ?intro even after the session flag is set", () => expect(gate("1", "?intro")).toBe("1"));
  it("gate ignores other parameters", () => expect(gate("1", "?x=1")).toBeUndefined());
  it("gate respects reduced motion over ?intro", () => expect(gate(null, "?intro", true)).toBeUndefined());
  it("hands the 4 s overlay timer to the app once it hydrates (final review #2: slow hydration)", () => {
    const delays: number[] = [];
    g.document = { documentElement: { dataset: {} } };
    g.window = { matchMedia: () => ({ matches: false }) } as Record<string, unknown>;
    g.sessionStorage = { getItem: () => null };
    g.setTimeout = (_fn: () => void, ms: number) => delays.push(ms);
    new Function(preloaderGateScript)();
    const w = g.window as Record<string, unknown>;
    expect(delays[(w.__preloaderTimer as number) - 1]).toBe(4000);
    const realClear = globalThis.clearTimeout;
    const cleared: unknown[] = [];
    g.clearTimeout = (id: unknown) => cleared.push(id);
    try {
      cancelGateOverlayTimer();
    } finally {
      g.clearTimeout = realClear;
    }
    expect(cleared).toEqual([w.__preloaderTimer]);
  });
});

describe("emWidths (I4: letter widths survive font-size changes)", () => {
  it("converts px widths to em at the given font size", () => {
    expect(emWidths([50, 25.5], 100)).toEqual(["0.5000em", "0.2550em"]);
  });
});

describe("linkLabel (I5: owner links without a scheme)", () => {
  it("shows the bare host for full URLs", () => expect(linkLabel("https://www.example.com/x")).toBe("example.com"));
  it("accepts a link without a scheme", () => expect(linkLabel("example.com/work")).toBe("example.com"));
  it("falls back to the raw text when unparseable", () => expect(linkLabel("not a url")).toBe("not a url"));
});
