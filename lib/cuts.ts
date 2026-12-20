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
