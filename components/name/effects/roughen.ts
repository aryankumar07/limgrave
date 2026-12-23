import { CUTS, cutFamily, snapSchedule } from "@/lib/cuts";
import { boxOf, letterAt, trackPointer, type NameFx } from "./shared";

/** The letter under the cursor snaps to the roughest cut and heals back step by step, like the
 *  Contact link when clicked. Coming back to a letter plays it again. */
export const roughen: NameFx = (_h1, letters) => {
  const rects = letters.map((s) => s.getBoundingClientRect());
  const timers: number[][] = letters.map(() => []);
  let current = -1;
  CUTS.forEach((_, c) => void document.fonts.load(`24px ${cutFamily(c)}`).catch(() => {}));

  const snap = (i: number) => {
    timers[i].forEach((id) => window.clearTimeout(id));
    timers[i] = snapSchedule().map(({ cut, at }) =>
      window.setTimeout(() => (letters[i].style.fontFamily = cut ? cutFamily(cut) : ""), at),
    );
  };
  const { stop } = trackPointer(boxOf(rects), {
    move: (p) => {
      const i = letterAt(rects, p);
      if (i !== current && i >= 0) snap(i);
      current = i;
    },
    leave: () => (current = -1),
  });
  return () => {
    stop();
    timers.flat().forEach((id) => window.clearTimeout(id));
    letters.forEach((s) => (s.style.fontFamily = ""));
  };
};
