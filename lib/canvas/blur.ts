/** Soft blur on the home name while the canvas moves (applied by useCanvasEngine). */
export const NAME_BLUR = {
  /** Strongest blur, px. 0 turns the effect off. */
  max: 4,
  /** Canvas speed (px/s) that reaches it. */
  fullSpeed: 2000,
  /** How quickly the blur follows the speed (per second); lower = lingers longer. */
  ease: 8,
};

/** Next blur radius (px) from the current one, the canvas speed (px/s) and the frame time (s). */
export function nextBlur(blur: number, speed: number, dt: number): number {
  const goal = Math.min(1, speed / NAME_BLUR.fullSpeed) * NAME_BLUR.max;
  const next = blur + (goal - blur) * (1 - Math.exp(-NAME_BLUR.ease * dt));
  return goal < 0.05 && next < 0.05 ? 0 : next;
}
