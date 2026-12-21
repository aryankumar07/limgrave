/** Maths for the dot cursor's followers: each eases toward the one in front, so they string out
 *  behind a moving lead and collapse into it when it stops. Pure and frame-rate independent. */

export type Point = { x: number; y: number };

/** Below this distance (px) a follower snaps onto its target, so the trail fully settles. */
const SNAP = 0.5;

/** Fraction of the gap to close over `dt` seconds, given `ease`: the fraction closed per 60 fps frame. */
export function followFactor(ease: number, dt: number): number {
  return 1 - Math.pow(1 - ease, Math.max(0, dt) * 60);
}

export function createFollowers(count: number, at: Point): Point[] {
  return Array.from({ length: count }, () => ({ ...at }));
}

/** One frame: follower 0 chases the lead, follower n chases follower n − 1. */
export function stepFollowers(lead: Point, followers: Point[], dt: number, ease: number): Point[] {
  const k = followFactor(ease, dt);
  const next: Point[] = [];
  let target = lead;
  for (const p of followers) {
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const q = Math.hypot(dx, dy) < SNAP ? { ...target } : { x: p.x + dx * k, y: p.y + dy * k };
    next.push(q);
    target = q;
  }
  return next;
}

/** True once every follower sits exactly on the lead: the ticker can stop writing transforms. */
export function isSettled(lead: Point, followers: Point[]): boolean {
  return followers.every((p) => p.x === lead.x && p.y === lead.y);
}
