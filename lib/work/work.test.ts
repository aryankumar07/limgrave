import { describe, expect, it } from "vitest";
import { getProjects } from "@/lib/projects";
import { splitLines } from "./lines";
import { driftRange, fitSlot, MAX_WIDTH_SVH, SECTION_SVH, SLOTS, type Slot } from "./slots";

describe("splitLines", () => {
  const counts = (n: number) => splitLines(Array(n).fill("w").join(" ")).map((l) => l.split(" ").length);

  it("spreads words evenly, longer lines first", () => {
    expect(counts(11)).toEqual([4, 4, 3]);
    expect(counts(10)).toEqual([4, 3, 3]);
    expect(counts(5)).toEqual([3, 2]);
    expect(counts(1)).toEqual([1]);
  });

  it("keeps the words and their order", () => {
    expect(splitLines("A fast, interactive JSON viewer for the terminal.")).toEqual([
      "A fast, interactive JSON",
      "viewer for the terminal.",
    ]);
  });

  it("gives every teaser and tile description lines of 3-4 words", () => {
    for (const p of getProjects()) {
      for (const text of [p.teaser, ...p.details.map((d) => d.body)]) {
        for (const line of splitLines(text)) expect([3, 4]).toContain(line.split(" ").length);
      }
    }
  });
});

describe("driftRange", () => {
  it("adds nothing at normal speed", () => {
    expect(driftRange(1500, 800, 4000, 1).map(Math.abs)).toEqual([0, 0]);
  });
  it("scales the distance from mid-screen by the speed", () => {
    // Centre 1100px below mid-screen at the start; 3200px of scrolling puts it 2100px above.
    expect(driftRange(1500, 800, 4000, 1.5)).toEqual([550, -1050]);
  });
});

describe("fitSlot", () => {
  it("leaves an image of the slot's own shape as it was", () => {
    for (const s of SLOTS) {
      expect(fitSlot(s, s.ratio)).toEqual({ inset: s.inset, width: s.width, maxWidth: MAX_WIDTH_SVH });
    }
  });

  it("makes wide images wider and tall ones narrower, over the same area", () => {
    const area = SLOTS[0].width ** 2 * SLOTS[0].ratio;
    for (const ratio of [0.6, 1.6]) {
      const { width } = fitSlot(SLOTS[0], ratio);
      expect(width ** 2 * ratio).toBeCloseTo(area);
    }
  });

  it("keeps every shape on the page and clear of the text", () => {
    for (const s of SLOTS) {
      for (const ratio of [0.2, 0.5, 1, 2, 4]) {
        const { inset, width } = fitSlot(s, ratio);
        expect(inset).toBeGreaterThanOrEqual(1);
        expect(inset + width).toBeLessThanOrEqual(27);
      }
    }
  });
});

describe("SLOTS", () => {
  /** From a wide screenshot to a phone screenshot. */
  const RATIOS = [0.4, 0.75, 1, 1.2, 2.2];
  /** Top and bottom on screen (in screens) after scrolling `scroll` screens, at the largest size. */
  const onScreen = (s: Slot, scroll: number, ratio: number) => {
    const h = (fitSlot(s, ratio).maxWidth * ratio) / 100;
    // The last one is placed by its bottom edge (see SideImages).
    const y0 = s === SLOTS.at(-1) ? (s.top + MAX_WIDTH_SVH * s.ratio) / 100 - h : s.top / 100;
    const [from, to] = driftRange(y0 + h / 2, 1, SECTION_SVH / 100, s.speed);
    const y = from + ((to - from) * scroll) / (SECTION_SVH / 100 - 1);
    const top = y0 - scroll + y;
    return { top, bottom: top + h };
  };
  const end = SECTION_SVH / 100 - 1;

  it("has six images, using both sides", () => {
    expect(SLOTS).toHaveLength(6);
    expect(new Set(SLOTS.map((s) => s.side)).size).toBe(2);
  });

  it("shows none on landing and none once the text lets go", () => {
    for (const s of SLOTS) {
      for (const ratio of RATIOS) {
        expect(onScreen(s, 0, ratio).top).toBeGreaterThanOrEqual(1);
        expect(onScreen(s, end, ratio).bottom).toBeLessThanOrEqual(0);
      }
    }
  });

  it("never overlaps two images on the same side", () => {
    for (const side of ["left", "right"]) {
      const slots = SLOTS.filter((s) => s.side === side);
      for (let scroll = 0; scroll <= end; scroll += 0.05) {
        for (let i = 1; i < slots.length; i++) {
          for (const ra of RATIOS) {
            for (const rb of RATIOS) {
              const a = onScreen(slots[i - 1], scroll, ra);
              const b = onScreen(slots[i], scroll, rb);
              if (a.bottom > 0 && b.top < 1) expect(b.top).toBeGreaterThan(a.bottom);
            }
          }
        }
      }
    }
  });
});
