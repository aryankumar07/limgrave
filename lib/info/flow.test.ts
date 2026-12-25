import { describe, expect, it } from "vitest";
import {
  fit,
  flow,
  freeSpans,
  inkBand,
  outlineFromAlpha,
  PAD,
  PAD_ABOVE,
  photoBox,
  tokenize,
  type Measured,
  type Page,
  type Span,
} from "./flow";

const words = (n: number) => Array.from({ length: n }, (_, i) => ({ width: 0.8 + ((i * 7) % 11) * 0.35, glue: false }));

/** A head (a circle) on shoulders (a block across the lower half). */
const head: Span[][] = Array.from({ length: 100 }, (_, i) => {
  const y = i / 100;
  if (y >= 0.6) return [[0.2, 0.8]];
  const half = Math.sqrt(Math.max(0, 0.09 - (y - 0.3) ** 2));
  return half ? [[0.5 - half, 0.5 + half]] : [];
});

const page: Page = {
  area: [24, 1416],
  top: 80,
  outline: head,
  box: { x: 320, y: 300, w: 800, h: 500 },
  space: 0.25,
};

/** Whether any part of a word's line band overlaps the outline. */
function hits(p: Page, x: number, y: number, w: number, h: number): boolean {
  return p.outline.some((spans, i) => {
    const rowTop = p.box.y + (i / p.outline.length) * p.box.h;
    const rowBottom = p.box.y + ((i + 1) / p.outline.length) * p.box.h;
    if (rowBottom <= y || rowTop >= y + h) return false;
    return spans.some(([a, b]) => p.box.x + a * p.box.w < x + w && p.box.x + b * p.box.w > x);
  });
}

describe("tokenize", () => {
  it("splits words and glues punctuation that follows a link", () => {
    const tokens = tokenize(["at ", { text: "a studio", href: "https://example.com/" }, ", now"]);
    expect(tokens).toEqual([
      { text: "at", glue: false, part: 0 },
      { text: "a", glue: false, part: 1 },
      { text: "studio", glue: false, part: 1 },
      { text: ",", glue: true, part: 2 },
      { text: "now", glue: false, part: 2 },
    ]);
  });
});

describe("outlineFromAlpha", () => {
  it("finds every opaque span of a row", () => {
    const alpha = [255, 255, 0, 0, 255, 0, 0, 0, 0, 0];
    const rgba = new Uint8ClampedArray(alpha.flatMap((a) => [0, 0, 0, a]));
    expect(outlineFromAlpha(rgba, 5, 2)).toEqual([[[0, 0.4], [0.8, 1]], []]);
  });
});

describe("photoBox", () => {
  it("is in the middle of the screen on desktop, with room above and below", () => {
    const box = photoBox({ w: 1440, h: 800 }, 976 / 1600, 80, false);
    expect(box.x + box.w / 2).toBeCloseTo(720);
    expect(box.y + box.h / 2).toBeCloseTo(400);
    expect(box.y).toBeGreaterThan(80 + 100);
    expect(box.y + box.h).toBeLessThan(800 - 100);
  });
  it("is limited in height on a short window", () => {
    const box = photoBox({ w: 1600, h: 500 }, 976 / 1600, 80, false);
    expect(box.y).toBeGreaterThan(80 + 40);
    expect(box.y + box.h).toBeLessThan(500 - 40);
  });
});

describe("freeSpans", () => {
  const block: Span[][] = [[[0.25, 0.75]]];
  const box = { x: 100, y: 0, w: 200, h: 100 };
  it("leaves a gap on both sides of the outline", () => {
    expect(freeSpans(block, box, [10, 30], [0, 400], 20, 30)).toEqual([[0, 130], [270, 400]]);
  });
  it("drops gaps that are too narrow", () => {
    expect(freeSpans(block, box, [10, 30], [90, 400], 20, 50)).toEqual([[270, 400]]);
  });
  it("is the whole line away from the photo", () => {
    expect(freeSpans(block, box, [200, 230], [0, 400], 20, 30)).toEqual([[0, 400]]);
  });
});

describe("flow", () => {
  const tokens: Measured[] = words(500);
  const size = 24;
  const lead = 1.2;
  const { at, bottom } = flow(tokens, size, lead, page);

  it("places every word off the outline and inside the page", () => {
    expect(at).toHaveLength(500);
    at.forEach(({ x, y }, i) => {
      const w = tokens[i].width * size;
      const [top, bottom] = inkBand(y, size, lead);
      expect(hits(page, x, top, w, bottom - top)).toBe(false);
      expect(x).toBeGreaterThanOrEqual(page.area[0] - 0.01);
      expect(x + w).toBeLessThanOrEqual(page.area[1] + 0.01);
    });
    expect(bottom).toBeCloseTo(at[499].y + size * lead);
  });

  it("keeps the reading order, without words touching", () => {
    for (let i = 1; i < at.length; i++) {
      const sameLine = at[i].y === at[i - 1].y;
      if (sameLine) expect(at[i].x).toBeGreaterThan(at[i - 1].x + tokens[i - 1].width * size);
      else expect(at[i].y).toBeGreaterThan(at[i - 1].y);
    }
  });

  it("uses both sides of the photo on one line", () => {
    const beside = at.filter((p) => p.y > 620 && p.y < 760);
    expect(beside.some((p) => p.x < 400)).toBe(true);
    expect(beside.some((p) => p.x > 1000)).toBe(true);
  });

  it("keeps glued words together", () => {
    const glued = tokens.map((t, i) => ({ ...t, glue: i % 5 === 4 }));
    const placed = flow(glued, size, lead, page).at;
    for (let i = 4; i < placed.length; i += 5) {
      expect(placed[i].y).toBe(placed[i - 1].y);
      expect(placed[i].x).toBeCloseTo(placed[i - 1].x + glued[i - 1].width * size);
    }
  });

  it("reaches the photo with every line on its left, and starts at it on its right", () => {
    const breakable = tokens.map((t) => ({ ...t, breaks: t.width > 2 ? [{ head: t.width / 2 + 0.3, tail: t.width / 2 }] : [] }));
    for (const list of [tokens, breakable]) {
      const placed = flow(list, size, lead, page).at;
      const pieces = placed.flatMap(({ x, y, cut, tail }, i) => {
        const b = cut === undefined ? null : list[i].breaks![cut];
        const head = { x, y, end: x + (b ? b.head : list[i].width) * size };
        return b && tail ? [head, { ...tail, end: tail.x + b.tail * size }] : [head];
      });
      const beside = [...new Set(pieces.map((p) => p.y))].filter((y) => y > 330 && y < 740);
      expect(beside.length).toBeGreaterThan(8);
      for (const y of beside) {
        const [left, right] = freeSpans(page.outline, page.box, inkBand(y, size, lead), page.area, PAD, 100, PAD_ABOVE);
        const line = pieces.filter((p) => p.y === y);
        expect(Math.max(...line.filter((p) => p.x < 720).map((p) => p.end))).toBeCloseTo(left[1]);
        expect(Math.min(...line.filter((p) => p.x > 720).map((p) => p.x))).toBeCloseTo(right[0]);
      }
    }
  });

  it("splits a word at the end of a line and carries on with the rest", () => {
    const long = Array.from({ length: 200 }, () => ({ width: 6, glue: false, breaks: [{ head: 2.2, tail: 4 }, { head: 4.2, tail: 2 }] }));
    const placed = flow(long, size, lead, page).at;
    const split = placed.flatMap((p, i) => (p.cut === undefined ? [] : [{ ...p, next: placed[i + 1] }]));
    expect(split.length).toBeGreaterThan(3);
    for (const { x, y, tail, next } of split) {
      expect(tail!.y > y || tail!.x > x).toBe(true);
      if (next) expect(next.y > tail!.y || next.x > tail!.x).toBe(true);
    }
  });

  it("moves a word that is wider than the side gaps below the photo", () => {
    const wide = [...words(120), { width: 30, glue: false }, ...words(20)];
    const placed = flow(wide, size, lead, page).at;
    const [top, bottom] = inkBand(placed[120].y, size, lead);
    expect(hits(page, placed[120].x, top, 30 * size, bottom - top)).toBe(false);
  });

  it("still ends when a word is wider than the page", () => {
    const placed = flow([{ width: 500, glue: false }, { width: 1, glue: false }], size, lead, page).at;
    expect(placed).toHaveLength(2);
  });
});

describe("fit", () => {
  it("fills the screen with about the largest size that fits", () => {
    const { size, lead } = fit(words(110), page, 780);
    expect(flow(words(110), size, lead, page).bottom).toBeLessThanOrEqual(780);
    expect(flow(words(110), size + 4, 1.1, page).bottom).toBeGreaterThan(780);
    expect(size).toBeGreaterThan(24);
  });
  it("prefers the nearby size whose lines are the most even", () => {
    const { size, lead } = fit(words(250), page, 780);
    const { uneven } = flow(words(250), size, lead, page);
    let largest = 96;
    while (flow(words(250), largest, 1.1, page).bottom > 780) largest -= 0.25;
    expect(uneven).toBeLessThanOrEqual(flow(words(250), largest, 1.1, page).uneven);
    expect(largest - size).toBeLessThanOrEqual(largest * 0.1 + 0.25);
  });
  it("stops at 16 px for a very long text", () => {
    expect(fit(words(3000), page, 780).size).toBe(16);
  });
});
