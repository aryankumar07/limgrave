import { progressOf } from "../progress";
import { travel } from "./travel";

/**
 * Takes the photo of the description to the left half of the section after it. The track covers both
 * sections and holds the photo on the screen (CSS sticky, so it can't lag behind the scroll); from
 * here come its way to the side, its size, and how dark its mountains are.
 */
export function startTravel(
  main: HTMLElement,
  track: HTMLElement,
  fig: HTMLElement,
  onShade: (shade: number) => void,
): () => void {
  const section = main.nextElementSibling as HTMLElement;
  let move: ((p: number) => ReturnType<typeof travel>) | null = null;

  const draw = () => {
    if (!move) return;
    const { x, y, scale, shade } = move(progressOf(section));
    fig.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    onShade(shade);
  };
  const putBack = () => {
    move = null;
    delete track.dataset.travel;
    track.style.top = "";
    track.style.height = "";
    fig.style.marginTop = "";
    fig.style.transform = "";
    onShade(0);
  };
  const update = () => {
    const view = { w: main.clientWidth, h: window.innerHeight };
    // Phones have no left half.
    if (view.w < 768 || fig.hidden) return putBack();
    const above = main.offsetHeight - view.h;
    const { left, top, width, height } = fig.style;
    const home = { x: parseFloat(left), y: parseFloat(top), w: parseFloat(width), h: parseFloat(height) };
    track.dataset.travel = "";
    track.style.top = `${above}px`;
    track.style.height = `${view.h + section.offsetHeight}px`;
    fig.style.marginTop = top;
    move = (p) => travel(home, view, above, p);
    draw();
  };

  main.addEventListener("flow:change", update);
  window.addEventListener("scroll", draw, { passive: true });
  return () => {
    main.removeEventListener("flow:change", update);
    window.removeEventListener("scroll", draw);
    putBack();
  };
}
