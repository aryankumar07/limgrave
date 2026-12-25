/** Maths of the photo's way to the left half of /information's second screen. */
import type { Box } from "@/lib/info/flow";

const MARGIN = 24;
/** Tallest the landed photo gets, as a part of the screen's height. */
const MAX_H = 0.75;
/** Parts of the scroll in which it moves and in which its mountains darken. It moves first, so it is
 *  out of the way when the links come up. */
const MOVE = [0.04, 0.55] as const;
const SHADE = [0.5, 0.92] as const;

const within = (p: number, [from, to]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (p - from) / (to - from)));
const easeInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/**
 * The photo at scroll progress `p` (0…1), as a move away from where it stands on the screen (`home`)
 * and a scale about its centre. `above`: px of description above its last screen. The photo is
 * held on the screen from there on, but belongs at the top of the text, so it starts that much higher.
 */
export function travel(home: Box, view: { w: number; h: number }, above: number, p: number) {
  const k = easeInOut(within(p, MOVE));
  const scale = Math.min((view.w / 2 - 2 * MARGIN) / home.w, (view.h * MAX_H) / home.h);
  return {
    x: (view.w / 4 - (home.x + home.w / 2)) * k,
    y: above ? -above * (1 - k) : 0,
    scale: 1 + (scale - 1) * k,
    shade: within(p, SHADE),
  };
}
