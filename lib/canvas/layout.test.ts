import { describe, expect, it } from "vitest";
import {
  CAPTION_H,
  exploreLayout,
  gridLayout,
  listLayout,
  wrap,
  wrapRange,
  type Layout,
  type View,
  type Viewport,
} from "./layout";

const ASPECTS = Array.from({ length: 12 }, (_, i) => [4 / 3, 3 / 4, 1, 16 / 9][i % 4]);
const VIEWPORTS: Viewport[] = [
  { w: 1440, h: 900, mobile: false },
  { w: 1024, h: 768, mobile: false },
  { w: 390, h: 844, mobile: true },
];
const LAYOUTS: Record<View, (a: number[], vp: Viewport) => Layout> = {
  explore: exploreLayout,
  grid: gridLayout,
  list: listLayout,
};

type Box = { x: number; y: number; w: number; h: number };

function placed(layout: Layout, vp: Viewport, off: { x: number; y: number }): Box[] {
  return layout.slots.map((s) => ({
    x: wrapRange(s.x, off.x, layout.period.x, vp.w, s.w),
    y: wrapRange(s.y, off.y, layout.period.y, vp.h, s.h + CAPTION_H),
    w: s.w,
    h: s.h + CAPTION_H,
  }));
}

/** Points where tiles are expected: whole screen for explore, the content band otherwise. */
function samples(view: View, layout: Layout, vp: Viewport): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  const minX = Math.min(...layout.slots.map((s) => s.x));
  const maxX = Math.max(...layout.slots.map((s) => s.x + s.w));
  for (let i = 0; i <= 8; i++) {
    for (let j = 0; j <= 8; j++) {
      let x = (vp.w * i) / 8;
      let y = (vp.h * j) / 8;
      if (view === "grid") x = minX + ((maxX - minX) * i) / 8;
      if (view === "list" && !vp.mobile) y = vp.h / 2;
      if (view === "list" && vp.mobile) x = vp.w / 2;
      pts.push({ x, y });
    }
  }
  return pts;
}

describe("wrap", () => {
  it("keeps values in [-period/2, period/2)", () => {
    expect(wrap(0, 100)).toBe(0);
    expect(wrap(60, 100)).toBe(-40);
    expect(wrap(-60, 100)).toBe(40);
    expect(wrap(250, 100)).toBe(-50);
  });
  it("passes values through when the period is 0", () => expect(wrap(5, 0)).toBe(5));
});

describe("wrapRange", () => {
  it("re-enters a tile on the far side before it becomes visible", () => {
    // period 2000 on a 1000 viewport, tile 200 wide: centre kept within ±1000 of the screen centre
    const x = wrapRange(0, -1500, 2000, 1000, 200); // centre would be at -1400
    expect(x + 100).toBeGreaterThanOrEqual(-500);
    expect(x + 100).toBeLessThan(1500);
    expect(x).toBe(500);
  });
});

for (const view of ["explore", "grid", "list"] as View[]) {
  describe(`${view} layout`, () => {
    for (const vp of VIEWPORTS) {
      const layout = LAYOUTS[view](ASPECTS, vp);
      const label = `${vp.w}x${vp.h}`;

      it(`has one slot per project at ${label}`, () => {
        expect(layout.slots).toHaveLength(12);
      });

      it(`wraps out of sight at ${label} (period ≥ viewport + largest tile)`, () => {
        const maxW = Math.max(...layout.slots.map((s) => s.w));
        const maxH = Math.max(...layout.slots.map((s) => s.h + CAPTION_H));
        if (layout.period.x) expect(layout.period.x).toBeGreaterThanOrEqual(vp.w + maxW);
        if (layout.period.y) expect(layout.period.y).toBeGreaterThanOrEqual(vp.h + maxH);
      });

      it(`leaves no holes and no overlaps across a sweep of offsets at ${label}`, () => {
        for (let k = 0; k < 40; k++) {
          const off = { x: (layout.period.x * k) / 40, y: (layout.period.y * k) / 40 };
          const boxes = placed(layout, vp, off);
          for (const p of samples(view, layout, vp)) {
            const d = Math.min(...boxes.map((b) => Math.hypot(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y)));
            expect(d, `hole at ${p.x},${p.y} offset ${k}`).toBeLessThanOrEqual(400);
          }
          for (let i = 0; i < boxes.length; i++) {
            for (let j = i + 1; j < boxes.length; j++) {
              const a = boxes[i];
              const b = boxes[j];
              const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
              expect(overlap, `tiles ${i} and ${j} overlap at offset ${k}`).toBe(false);
            }
          }
        }
      });
    }
  });
}

describe("gridLayout order", () => {
  it("fills rows left to right in project order", () => {
    const { slots } = gridLayout(ASPECTS, VIEWPORTS[0]); // 4 columns
    const rowYs = [...new Set(slots.map((s) => Math.round(s.y)))].sort((a, b) => a - b);
    slots.forEach((s, i) => {
      // media is centred on the row axis, so compare row membership via index
      expect(Math.floor(i / 4)).toBe(rowOf(s, slots));
    });
    expect(rowYs.length).toBeGreaterThanOrEqual(3);
    function rowOf(s: (typeof slots)[number], all: typeof slots) {
      const tops = [...new Set(all.map((t) => t.row))].sort((a, b) => a - b);
      return tops.indexOf(s.row);
    }
  });
});

describe("centreOffset", () => {
  it("returns the offset that puts a slot in the middle of the viewport", async () => {
    const { centreOffset } = await import("./layout");
    const vp = VIEWPORTS[0];
    const layout = exploreLayout(ASPECTS, vp);
    for (const start of [{ x: 0, y: 0 }, { x: 900, y: -350 }, { x: -2400, y: 1700 }]) {
      for (const s of layout.slots) {
        const off = centreOffset(s, layout, start, vp);
        const x = wrapRange(s.x, off.x, layout.period.x, vp.w, s.w);
        const y = wrapRange(s.y, off.y, layout.period.y, vp.h, s.h + CAPTION_H);
        expect(x + s.w / 2).toBeCloseTo(vp.w / 2, 5);
        expect(y + (s.h + CAPTION_H) / 2).toBeCloseTo(vp.h / 2, 5);
        // moves by the shortest wrapped distance, never more than half a period
        expect(Math.abs(off.x - start.x)).toBeLessThanOrEqual(layout.period.x / 2 + 1e-6);
        expect(Math.abs(off.y - start.y)).toBeLessThanOrEqual(layout.period.y / 2 + 1e-6);
      }
    }
  });

  it("leaves an axis alone when its period is 0", async () => {
    const { centreOffset } = await import("./layout");
    const vp = VIEWPORTS[0];
    const layout = gridLayout(ASPECTS, vp); // period.x === 0
    const off = centreOffset(layout.slots[2], layout, { x: 37, y: 0 }, vp);
    expect(off.x).toBe(37);
  });
});
