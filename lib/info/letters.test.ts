import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { tokenize } from "./flow";
import { flight, flightSpan, pickLetters } from "./letters";

const words = [...site.bio, [site.practice.statement]].flatMap((p) => tokenize(p).map((t) => t.text));
const labels = site.socials.map((s) => s.label);
const letters = labels.join("");

describe("pickLetters", () => {
  const picks = pickLetters(words, letters);

  it("finds every letter of the links in the description, one per word", () => {
    expect(picks).toHaveLength(letters.length);
    picks.forEach((pick, k) => expect(pick && words[pick.word][pick.index]).toBe(letters[k]));
    expect(new Set(picks.map((p) => p?.word)).size).toBe(letters.length);
  });

  it("takes them from all over the text, for a single link too", () => {
    const quarters = (n: number) => new Set(picks.slice(0, n).map((p) => Math.floor((p!.word / words.length) * 4)));
    expect(quarters(letters.length).size).toBe(4);
    expect(quarters(labels[0].length).size).toBeGreaterThanOrEqual(3);
  });

  it("gives null for a letter that doesn't occur, and still finds the others", () => {
    expect(pickLetters(["one", "two"], "ozt")).toEqual([{ word: 0, index: 0 }, null, { word: 1, index: 0 }]);
  });
});

describe("flight", () => {
  const from = { x: 100, y: 200, size: 24 };
  const to = { x: 900, y: 1300, size: 60 };

  it("starts exactly on the letter in the text and ends on its place in the list", () => {
    expect(flight(from, to, 0, 1)).toEqual({ x: 100, y: 200, scale: 24 / 60, tilt: 0 });
    const end = flight(from, to, 1, 1);
    expect(end.x).toBeCloseTo(900);
    expect(end.y).toBeCloseTo(1300);
    expect(end.scale).toBeCloseTo(1);
    expect(end.tilt).toBeCloseTo(0);
  });

  it("tilts slightly on the way, to either side", () => {
    for (const side of [1, -1] as const) {
      const { tilt } = flight(from, to, 0.5, side);
      expect(Math.sign(tilt)).toBe(side);
      expect(Math.abs(tilt)).toBeLessThanOrEqual(14);
    }
  });
});

describe("flightSpan", () => {
  it("lets higher letters leave and land first, and all land before the end", () => {
    const spans = [0, 0.25, 0.5, 0.75, 1].map(flightSpan);
    spans.forEach(([start, end], i) => {
      expect(end).toBeGreaterThan(start);
      if (i) {
        expect(start).toBeGreaterThan(spans[i - 1][0]);
        expect(end).toBeGreaterThan(spans[i - 1][1]);
      }
    });
    expect(spans[4][1]).toBeLessThan(1);
  });

  it("keeps every letter on the screen while it flies", () => {
    const screen = 900;
    for (let y = 80; y <= 880; y += 20) {
      for (const x of [40, 700, 1400]) {
        for (const side of [1, -1] as const) {
          const [start, end] = flightSpan(y / screen);
          for (let t = 0; t <= 1; t += 0.02) {
            const top = (start + (end - start) * t) * screen;
            const at = flight({ x, y, size: 24 }, { x: 900, y: screen * 1.5, size: 60 }, t, side);
            expect(at.y).toBeGreaterThan(top);
            expect(at.y).toBeLessThan(top + screen);
          }
        }
      }
    }
  });
});
