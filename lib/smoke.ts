/** Settings and pure maths for the smoke cursor (components/cursor/smokeEngine.ts): a small
 *  stable-fluids simulation the pointer stirs, carrying red dye. Tuned to look like
 *  stabondar.com's billowing red plumes. */

export const SMOKE = {
  /** Short side of the velocity/pressure grid, in cells. */
  simRes: 96,
  /** Short side of the dye texture, in texels. */
  dyeRes: 256,
  pressureIters: 20,
  /** Pressure kept between frames (0…1); higher = smoother, swirlier flow. */
  pressure: 0.8,
  /** Vorticity confinement: how hard eddies curl. */
  curl: 10,
  /** Per-second decay rates (value / (1 + rate·dt) each frame). */
  velocityDissipation: 0.6,
  densityDissipation: 1,
  /** Splat radius in percent of the short side (squared-gaussian width). */
  splatRadius: 0.22,
  /** Multiplier from pointer travel (uv per frame) to fluid velocity. */
  force: 3000,
  /** Smoke density added per moving frame; opacity is 1 − e^(−density·opacity), so overlapping
   *  splats build a solid core without ever turning a different colour. */
  density: 0.12,
  opacity: 2.2,
  /** The smoke's colour: --cursor-color (#e5322d) as 0…1 RGB. */
  color: [229 / 255, 50 / 255, 45 / 255] as const,
  /** After this long without pointer movement the simulation is cleared and stops. */
  idleMs: 4000,
};

export type Size = { w: number; h: number };
export type Pt = { x: number; y: number };

/** Grid size for a box: the short side gets `res` cells, the long side keeps the aspect. */
export function gridSize(w: number, h: number, res: number): Size {
  const W = Math.max(1, w);
  const H = Math.max(1, h);
  const aspect = W >= H ? W / H : H / W;
  const short = Math.round(res);
  const long = Math.round(res * aspect);
  return W >= H ? { w: long, h: short } : { w: short, h: long };
}

/** A splat for pointer travel `prev → next` (CSS px within `box`): position in uv (origin bottom
 *  left) and the push, aspect-corrected so a diagonal move pushes diagonally. */
export function pointerSplat(prev: Pt, next: Pt, box: Size): { u: number; v: number; dx: number; dy: number } {
  const aspect = box.w / box.h;
  let dx = (next.x - prev.x) / box.w;
  let dy = (prev.y - next.y) / box.h;
  if (aspect < 1) dx *= aspect;
  if (aspect > 1) dy /= aspect;
  return { u: next.x / box.w, v: 1 - next.y / box.h, dx: dx * SMOKE.force, dy: dy * SMOKE.force };
}

/** The splat shader's radius for a canvas aspect (w/h): x distances are scaled by the aspect, so
 *  a landscape canvas needs a proportionally larger radius to keep the splat the same size. */
export function splatRadius(aspect: number): number {
  const r = SMOKE.splatRadius / 100;
  return aspect > 1 ? r * aspect : r;
}

export function isIdle(lastMoveMs: number, nowMs: number): boolean {
  return nowMs - lastMoveMs >= SMOKE.idleMs;
}
