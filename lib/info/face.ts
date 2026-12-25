/**
 * Shapes of the hand-drawn face on /information. Every shape is a closed line with a fixed number of
 * points, so it can change from calm (`laugh` 0) to laughing (1) at any moment.
 */
export type Pt = [x: number, y: number];

const EYE_POINTS = 48;
const DROP_POINTS = 24;
const TEETH = 6;
/** Per side of the mouth; a multiple of the corners, so the zigzag keeps its points. */
const MOUTH_STEPS = TEETH * 2 * 4;

const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/**
 * A circle that squeezes into a happy arc: its lower half folds up onto the upper one. `shut` (0…1)
 * closes it the other way, the upper half down onto the lower one like a lid.
 */
export function eye([cx, cy]: Pt, r: number, laugh: number, shut = 0): Pt[] {
  return Array.from({ length: EYE_POINTS }, (_, i) => {
    const angle = (i / EYE_POINTS) * 2 * Math.PI;
    const y = Math.sin(angle);
    const lid = mix(y, Math.abs(y) * 0.3, shut);
    return [cx + Math.cos(angle) * r, cy + mix(lid, -Math.abs(y) * 0.75, laugh) * r];
  });
}

/** A zigzag of 1 and -1 that starts and ends at 0; `u` runs from 0 to 1. */
const zigzag = (u: number) => (2 / Math.PI) * Math.asin(Math.sin(u * TEETH * 2 * Math.PI));

/**
 * Calm: a rippling zigzag line, drawn there and back. Laughing: the way there is the upper lip with
 * the zigzag as teeth, the way back is the deep lower lip. `nerves` (0…1) make the calm line higher.
 */
export function mouth([cx, cy]: Pt, w: number, laugh: number, time: number, nerves = 0): Pt[] {
  const side = (lower: boolean) =>
    Array.from({ length: MOUTH_STEPS + 1 }, (_, i): Pt => {
      const u = i / MOUTH_STEPS;
      const ripple = zigzag(u) * (0.09 + 0.03 * Math.sin(time * 3 - u * 8)) + 0.025 * Math.sin(time * 2.4 + u * 6);
      const calm = w * ripple * (1 + 0.6 * nerves);
      const middle = 1 - (2 * u - 1) ** 2;
      const lip = lower ? 0.5 * Math.sqrt(middle) : 0.08 * middle + 0.035 * zigzag(u);
      return [cx + (u - 0.5) * w, cy + mix(calm, w * (lip - 0.16), laugh)];
    });
  return [...side(false), ...side(true).reverse()];
}

/** Where a pupil of radius `size` sits to look at `target`: closer targets move it less. */
export function pupil([cx, cy]: Pt, r: number, size: number, target: Pt): Pt {
  const [dx, dy] = [target[0] - cx, target[1] - cy];
  const far = Math.hypot(dx, dy);
  const reach = (r - size) * 0.85 * (far / (far + r));
  return far ? [cx + (dx / far) * reach, cy + (dy / far) * reach] : [cx, cy];
}

/** How close a point is to a box: 1 inside it, 0 from `reach` away. */
export function nearness([x, y]: Pt, box: { left: number; top: number; right: number; bottom: number }, reach: number): number {
  const away = Math.hypot(Math.max(box.left - x, 0, x - box.right), Math.max(box.top - y, 0, y - box.bottom));
  return Math.max(0, 1 - away / reach);
}

/** A drop of sweat that runs `way` down from `from` once per `turn`: it swells, runs and dries up. */
export function sweat([x, y]: Pt, way: number, turn: number): { at: Pt; size: number } {
  const u = turn - Math.floor(turn);
  return { at: [x, y + way * u * u], size: Math.min(1, u / 0.2, (1 - u) / 0.25) };
}

/** A teardrop, `r` from its middle to its tip and to its round end. */
export function drop([cx, cy]: Pt, r: number): Pt[] {
  return Array.from({ length: DROP_POINTS }, (_, i) => {
    const angle = (i / DROP_POINTS) * 2 * Math.PI;
    return [cx + Math.sin(angle) * Math.sin(angle / 2) ** 2 * r * 0.8, cy - Math.cos(angle) * r];
  });
}

/** The same line drawn by hand once more: bent smoothly, no point further away than `amount`. */
export function wobble(points: Pt[], amount: number, seed: number): Pt[] {
  /** A number from 0 to 2π that depends only on the seed and `n`. */
  const phase = (n: number) => {
    const s = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 * Math.PI;
  };
  const phases = [0, 1, 2, 3].map(phase);
  const step = (2 * Math.PI) / points.length;
  const max = amount / Math.SQRT2;
  // Whole waves around the line, so its ends meet.
  const bend = (i: number, a: number, b: number) =>
    max * (0.75 * Math.sin(i * step * 2 + a) + 0.25 * Math.sin(i * step * 5 + b));
  return points.map(([x, y], i) => [x + bend(i, phases[0], phases[1]), y + bend(i, phases[2], phases[3])]);
}

const short = (n: number) => `${Math.round(n * 10) / 10}`;

export function toPath(points: Pt[]): string {
  return `M${points.map(([x, y]) => `${short(x)} ${short(y)}`).join("L")}Z`;
}
