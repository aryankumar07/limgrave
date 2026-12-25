/** Maths of the letters that fly from the description to the social links on /information. */

/** Centre of a letter and its font size, in px. */
export type Place = { x: number; y: number; size: number };

const MAX_TILT = 12;
/** How far a path bows sideways, as a part of its length. */
const BOW = 0.1;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

/**
 * One source per letter, at most one per word. Neighbouring letters of a link come from places far
 * apart, and all of them together are spread evenly over the text. Null: no word is left with it.
 */
export function pickLetters(words: string[], letters: string): ({ word: number; index: number } | null)[] {
  const n = letters.length;
  // Steps through n equal parts of the text; sharing no divisor with n, it visits each once.
  let stride = Math.max(1, Math.round(n * 0.38));
  while (gcd(stride, n) > 1) stride++;
  const used = new Set<number>();
  return Array.from(letters, (letter, k) => {
    const ideal = ((((k * stride) % n) + 0.5) / n) * words.length - 0.5;
    let best = -1;
    words.forEach((word, i) => {
      if (used.has(i) || !word.includes(letter)) return;
      if (best < 0 || Math.abs(i - ideal) < Math.abs(best - ideal)) best = i;
    });
    if (best < 0) return null;
    used.add(best);
    return { word: best, index: words[best].indexOf(letter) };
  });
}

/**
 * Scroll progress (0…1) at which a letter leaves and lands. `rel` is its height on the last screen of
 * the description (0 = top): the top scrolls away first, so its letters leave first.
 */
export function flightSpan(rel: number): [start: number, end: number] {
  return [0.03 + 0.45 * rel, 0.7 + 0.25 * rel];
}

/** Where a letter is at `t` (0…1) of its flight. `side`: which way it bows and tilts. */
export function flight(from: Place, to: Place, t: number, side: 1 | -1) {
  // Half linear, so a letter near the top gets away before the screen's edge reaches it.
  const k = (t + (1 - Math.cos(Math.PI * t)) / 2) / 2;
  const arc = t > 0 ? Math.sin(Math.PI * t) * side : 0;
  const bow = arc * BOW * Math.hypot(to.x - from.x, to.y - from.y);
  return {
    x: from.x + (to.x - from.x) * k + bow,
    y: from.y + (to.y - from.y) * k,
    scale: (from.size + (to.size - from.size) * k) / to.size,
    tilt: arc * MAX_TILT,
  };
}
