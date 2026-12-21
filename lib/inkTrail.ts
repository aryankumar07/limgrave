/** Maths for the ink cursor's smear: soft blobs dropped along the pointer path that widen with
 *  speed and fade over LIFE_MS. Pure; components/cursor/InkCursor.tsx does the drawing. */

/** A blob of ink: centre, radius (px) and birth time (ms, same clock as `prune`'s `now`). */
export type InkPoint = { x: number; y: number; r: number; t: number };

export const LIFE_MS = 600;
export const R_MIN = 6;
export const R_MAX = 28;
/** Speed (px/ms) at which the blob reaches R_MAX. */
const FULL_SPEED = 2;

/** Blob radius for a pointer speed in px/ms: R_MIN at rest, easing out to R_MAX at FULL_SPEED. */
export function radiusForSpeed(pxPerMs: number): number {
  const s = Number.isFinite(pxPerMs) ? Math.min(1, Math.max(0, pxPerMs / FULL_SPEED)) : 0;
  return R_MIN + (R_MAX - R_MIN) * (1 - (1 - s) * (1 - s));
}

/** Opacity factor for a blob of this age: 1 at birth, easing out to 0 at LIFE_MS. */
export function alphaAt(age: number): number {
  const k = Math.min(1, Math.max(0, age / LIFE_MS));
  return (1 - k) * (1 - k);
}

/** Blobs from `a` (exclusive) to `b` (inclusive), close enough together that a fast flick reads as
 *  one continuous stroke. Position, radius and time are interpolated linearly. */
export function fillGap(a: InkPoint, b: InkPoint): InkPoint[] {
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  const step = Math.min(a.r, b.r) / 3;
  const n = Math.max(1, Math.ceil(dist / step));
  const out: InkPoint[] = [];
  for (let i = 1; i < n; i++) {
    const f = i / n;
    out.push({
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      r: a.r + (b.r - a.r) * f,
      t: a.t + (b.t - a.t) * f,
    });
  }
  out.push(b);
  return out;
}

/** Drops blobs that have fully faded by `now`. */
export function prune(points: InkPoint[], now: number): InkPoint[] {
  return points.filter((p) => now - p.t < LIFE_MS);
}
