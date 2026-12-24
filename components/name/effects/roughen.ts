import { CUTS, cutFamily, snapSchedule } from "@/lib/cuts";
import { boxOf, letterAt, trackPointer, type NameFx } from "./shared";

const timers = new WeakMap<HTMLElement, number[]>();

function heal(el: HTMLElement) {
  timers.get(el)?.forEach((id) => window.clearTimeout(id));
  el.style.fontFamily = "";
}

/** One letter snaps to the roughest cut and heals back; calling it again restarts it. */
export function snapLetter(el: HTMLElement) {
  timers.get(el)?.forEach((id) => window.clearTimeout(id));
  timers.set(
    el,
    snapSchedule().map(({ cut, at }) =>
      window.setTimeout(() => (el.style.fontFamily = cut ? cutFamily(cut) : ""), at),
    ),
  );
}

/** The letter under the cursor snaps to the roughest cut and heals back step by step, like the
 *  Contact link when clicked. Coming back to a letter plays it again. */
export const roughen: NameFx = (_h1, letters) => {
  const rects = letters.map((s) => s.getBoundingClientRect());
  let current = -1;
  CUTS.forEach((_, c) => void document.fonts.load(`24px ${cutFamily(c)}`).catch(() => {}));

  const { stop } = trackPointer(boxOf(rects), {
    move: (p) => {
      const i = letterAt(rects, p);
      if (i !== current && i >= 0) snapLetter(letters[i]);
      current = i;
    },
    leave: () => (current = -1),
  });
  return () => {
    stop();
    letters.forEach(heal);
  };
};
