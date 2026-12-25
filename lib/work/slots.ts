export type Slot = {
  side: "left" | "right";
  /** Distance from that side's edge, in vw. */
  inset: number;
  /** In vw (scaled up on phones, see .side-image). */
  width: number;
  /** Height / width. */
  ratio: number;
  /** Position down the section, in svh. */
  top: number;
  /** 1 = moves with the page; higher rises faster. */
  speed: number;
};

/** Height of the stretch the images travel, in svh. Section two starts right after it. */
export const SECTION_SVH = 360;
/** Width cap (in svh) that keeps images short enough for the slots on very wide windows. */
export const MAX_WIDTH_SVH = 28;

/**
 * Tuned by hand. The tests keep them clear of the first and last screens and of each other.
 * Keep inset + width at 27 or less: the text starts right after that on desktop.
 */
export const SLOTS: Slot[] = [
  { side: "right", inset: 11, width: 16, ratio: 1.2, top: 100, speed: 1.15 },
  { side: "left", inset: 1, width: 14, ratio: 1, top: 127, speed: 1.1 },
  { side: "right", inset: 1, width: 13, ratio: 1, top: 157, speed: 1.1 },
  { side: "left", inset: 9, width: 18, ratio: 0.75, top: 188, speed: 1 },
  { side: "right", inset: 6, width: 18, ratio: 0.8, top: 209, speed: 1.15 },
  { side: "left", inset: 4, width: 13, ratio: 1.2, top: 235.5, speed: 1.2 },
];

/**
 * Extra `y` for an image at the section's start and end, so that its distance from the middle of
 * the screen is multiplied by `speed`. Linear in scroll. All lengths share one unit.
 */
export function driftRange(center: number, view: number, length: number, speed: number): [number, number] {
  const start = center - view / 2;
  const end = start - (length - view);
  return [start * (speed - 1), end * (speed - 1)];
}
