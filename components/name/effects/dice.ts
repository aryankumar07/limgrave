import { boxOf, letterAt, trackPointer, type NameFx } from "./shared";

/** Every letter is a die: the one under the cursor rolls up to a face in the opposite theme, and rolls
 *  back when the cursor moves on. The faces and the roll itself are CSS (`.die-*` in globals.css). */
export const dice: NameFx = (_h1, letters) => {
  const rects = letters.map((s) => s.getBoundingClientRect());
  const dies = letters.map((s) => {
    const text = s.firstChild!;
    const front = document.createElement("span");
    const face = document.createElement("span");
    front.className = "die-front";
    face.className = "die-face";
    face.textContent = s.textContent;
    s.classList.add("die");
    s.append(front, face);
    front.append(text); // React's own text node: moved, and put back on clean-up.
    return { s, front, face, text };
  });
  let rolled = -1;
  const roll = (i: number) => {
    if (i === rolled) return;
    letters[rolled]?.removeAttribute("data-rolled");
    letters[i]?.setAttribute("data-rolled", "");
    rolled = i;
  };
  const { stop } = trackPointer(boxOf(rects), {
    move: (p) => roll(letterAt(rects, p)),
    leave: () => roll(-1),
  });
  return () => {
    stop();
    dies.forEach(({ s, front, face, text }) => {
      s.append(text);
      front.remove();
      face.remove();
      s.classList.remove("die");
      s.removeAttribute("data-rolled");
    });
  };
};
