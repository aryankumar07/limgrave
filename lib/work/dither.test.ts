import { describe, expect, it } from "vitest";
import { brush, dissolve, dither, ditherPalette } from "./dither";

const PALETTE = ditherPalette({ bg: "#f3e9dc", fg: "#2b1d16", accent: "#c4552d" });

/** An 8×8 image, left half and right half in one grey each, dithered; counts the palette colours per half. */
function halves(left: number, right: number) {
  const px = new Uint8ClampedArray(8 * 8 * 4);
  for (let i = 0; i < 64; i++) px.set([...Array(3).fill(i % 8 < 4 ? left : right), 255], i * 4);
  dither(px, 8, PALETTE);
  const counts = [Array(4).fill(0), Array(4).fill(0)];
  for (let i = 0; i < 64; i++) {
    const c = [...px.slice(i * 4, i * 4 + 3)].join();
    counts[i % 8 < 4 ? 0 : 1][PALETTE.findIndex((p) => p.join() === c)]++;
  }
  return counts;
}

describe("ditherPalette", () => {
  it("runs from dark over the accent to light, whichever of the two is the background", () => {
    expect(PALETTE).toEqual([
      [43, 29, 22],
      [196, 85, 45],
      [220, 159, 133],
      [243, 233, 220],
    ]);
    expect(ditherPalette({ bg: "#2b1d16", fg: "#f3e9dc", accent: "#c4552d" })).toEqual(PALETTE);
  });
});

describe("brush", () => {
  const W = 40;
  const at = (s: Float32Array, x: number, y: number) => s[y * W + x];

  it("is full around the point, weaker toward the edge and zero outside", () => {
    const s = new Float32Array(W * W);
    brush(s, W, { x: 20, y: 20 }, { x: 20, y: 20 }, 10);
    expect(at(s, 20, 20)).toBe(1);
    expect(at(s, 24, 20)).toBe(1);
    expect(at(s, 28, 20)).toBeCloseTo(0.4);
    expect(at(s, 31, 20)).toBe(0);
  });

  it("covers the whole way between two points, so fast moves leave no holes", () => {
    const s = new Float32Array(W * W);
    brush(s, W, { x: 5, y: 20 }, { x: 35, y: 20 }, 4);
    for (let x = 5; x <= 35; x++) expect(at(s, x, 20)).toBe(1);
    expect(at(s, 20, 30)).toBe(0);
  });

  it("never weakens dots that are already stronger", () => {
    const s = new Float32Array(W * W).fill(0.7);
    brush(s, W, { x: 20, y: 20 }, { x: 20, y: 20 }, 10);
    expect(at(s, 28, 20)).toBeCloseTo(0.7);
  });
});

describe("dissolve", () => {
  it("shows as many dots as the strength says, each fully or not at all", () => {
    for (const [strength, shown] of [[0, 0], [0.5, 32], [1, 64]]) {
      const px = new Uint8ClampedArray(64 * 4);
      dissolve(px, 8, new Float32Array(64).fill(strength));
      const alphas = Array.from({ length: 64 }, (_, i) => px[i * 4 + 3]);
      expect(alphas.filter((a) => a === 255)).toHaveLength(shown);
      expect(alphas.filter((a) => a === 0)).toHaveLength(64 - shown);
    }
  });
});

describe("dither", () => {
  it("shows dark and light areas in their own colour, with a few dots of the next one", () => {
    expect(halves(0, 255)).toEqual([
      [30, 2, 0, 0],
      [0, 0, 2, 30],
    ]);
  });

  it("uses all four colours over a gradient, and nothing else", () => {
    const px = new Uint8ClampedArray(64 * 4 * 4);
    for (let i = 0; i < 256; i++) px.set([...Array(3).fill((i % 64) * 4), 255], i * 4);
    dither(px, 64, PALETTE);
    const seen = new Set(Array.from({ length: 256 }, (_, i) => [...px.slice(i * 4, i * 4 + 3)].join()));
    expect([...seen].sort()).toEqual(PALETTE.map((c) => c.join()).sort());
  });

  it("stretches a low-contrast image to the full range", () => {
    expect(halves(20, 40)).toEqual(halves(0, 255));
  });

  it("ignores a stray extreme pixel when stretching", () => {
    const px = new Uint8ClampedArray(16 * 16 * 4);
    for (let i = 0; i < 256; i++) px.set([...Array(3).fill(i % 16 < 8 ? 20 : 40), 255], i * 4);
    px.set([255, 255, 255, 255], 0);
    dither(px, 16, PALETTE);
    let light = 0;
    for (let i = 0; i < 256; i++) if (i % 16 >= 8 && px[i * 4] === PALETTE[3][0]) light++;
    expect(light / 128).toBeGreaterThan(0.75);
  });

  it("copes with a flat image", () => {
    const [left, right] = halves(128, 128);
    expect(left[1] + left[2]).toBe(32);
    expect(right).toEqual(left);
  });
});
