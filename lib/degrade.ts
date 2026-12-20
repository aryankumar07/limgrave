export const THRESH = [0.18, 0.55] as const;
/** Cut index (see lib/cuts) for each degrade step: Regular, Redaction 35, Redaction 50. */
export const DEGRADE_CUTS = [0, 3, 4] as const;

export function levelToCut(level: number): 0 | 1 | 2 {
  if (level < THRESH[0]) return 0;
  if (level < THRESH[1]) return 1;
  return 2;
}

/** 0..1 effect of the cursor on a letter `dist` px away, boosted by cursor speed. */
export function influence(dist: number, radius: number, speedBoost: number): number {
  if (dist >= radius) return 0;
  return Math.min(1, Math.max(0, (1 - dist / radius) * (1 + speedBoost)));
}
