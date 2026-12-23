/** Redaction cuts from cleanest (0) to most degraded (6). */
export const CUTS = [
  "Redaction",
  "Redaction 10",
  "Redaction 20",
  "Redaction 35",
  "Redaction 50",
  "Redaction 70",
  "Redaction 100",
] as const;

/** How long a pressed link holds the roughest cut, then how long it shows each cut on the way back. */
export const SNAP_HOLD_MS = 250;
const CUT_STEP_MS = 100;

/** CSS font-family value for cut index i (clamped). */
export function cutFamily(i: number): string {
  const k = Math.max(0, Math.min(CUTS.length - 1, Math.round(i)));
  return `"${CUTS[k]}", serif`;
}

/** Integer steps from `from` to `to`, both included, in either direction. */
export function stepSequence(from: number, to: number): number[] {
  const dir = to >= from ? 1 : -1;
  const out: number[] = [];
  for (let i = from; dir > 0 ? i <= to : i >= to; i += dir) out.push(i);
  return out;
}

/** When (ms) a pressed link shows each cut: roughest at once, a hold, then back to Regular. */
export function snapSchedule(): { cut: number; at: number }[] {
  return stepSequence(CUTS.length - 1, 0).map((cut, i) => ({
    cut,
    at: i ? SNAP_HOLD_MS + (i - 1) * CUT_STEP_MS : 0,
  }));
}

/** Letter-spacing (px) that makes text `width` px wide in one cut as wide as `target` px, for
 *  `chars` letters whose normal spacing is `base` px. */
export function spacingToWidth(target: number, width: number, chars: number, base = 0): number {
  return chars ? base + (target - width) / chars : base;
}
