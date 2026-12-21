// Timing for the first-visit "Hello" preloader (components/Preloader.tsx).
import { cutFamily } from "./cuts";

/** Time spent cycling through the greetings before "Hello". */
export const WORDS_MS = 1500;
/** How long "Hello" holds (stepping through degraded cuts) before the wipe. */
export const HELLO_HOLD_MS = 300;
/** The clip-path wipe that reveals the page. */
export const WIPE_MS = 700;
/** Always the last word, added by code (not part of site.greetings). */
export const HELLO = "Hello";
/** Cut indices "Hello" steps through while it holds: Redaction 100 → 50 → Regular. */
export const HELLO_CUTS = [6, 4, 0] as const;

/**
 * How long each of `count` words stays on screen, in ms. The durations shrink geometrically
 * (the last is `endRatio` times shorter than the first) and sum to `totalMs`.
 */
export function greetingSchedule(count: number, totalMs: number, endRatio = 5.5): number[] {
  if (count <= 0) return [];
  if (count === 1) return [totalMs];
  const r = endRatio ** (-1 / (count - 1));
  const raw = Array.from({ length: count }, (_, i) => r ** i);
  const scale = totalMs / raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v * scale);
}

/**
 * Font for "Hello" at degraded cut `cut`, or "" (the inherited Regular) for cut 0 or a cut that
 * hasn't loaded yet, so a cold first visit never flashes the system serif.
 */
export function helloFont(cut: number, isLoaded: (family: string) => boolean): string {
  if (cut === 0) return "";
  const family = cutFamily(cut);
  return isLoaded(family) ? family : "";
}

/** Blur (px) a word comes in from: full for slow words, easing to none as they speed up. */
export function blurFor(ms: number): number {
  return 12 * Math.min(1, Math.max(0, (ms - 50) / 200));
}

/** Scale that brings a word of `width` toward `target`, capped to 0.8–1.25 (1 if unmeasured). */
export function fitScale(width: number, target: number): number {
  if (!(width > 0) || !(target > 0)) return 1;
  return Math.min(1.25, Math.max(0.8, target / width));
}

