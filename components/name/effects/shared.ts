/** A hover effect on the name. Starts on the given letters, returns its full clean-up. */
export type NameFx = (h1: HTMLElement, letters: HTMLSpanElement[]) => () => void;

export type Box = { left: number; top: number; right: number; bottom: number };

/** The box around all the letters, in viewport px (the h1 itself is as wide as the page). */
export function boxOf(rects: DOMRect[], pad = 0): Box {
  return {
    left: Math.min(...rects.map((r) => r.left)) - pad,
    top: Math.min(...rects.map((r) => r.top)) - pad,
    right: Math.max(...rects.map((r) => r.right)) + pad,
    bottom: Math.max(...rects.map((r) => r.bottom)) + pad,
  };
}

export type Pointer = { x: number; y: number; inside: boolean };

/**
 * Follows the mouse and reports its moves over the name and when it leaves. Works from positions, not hover
 * events: the name sits behind the canvas, which takes all pointer events.
 */
export function trackPointer(
  area: Box,
  on: { move?: (p: Pointer) => void; leave?: () => void } = {},
) {
  const p: Pointer = { x: -9999, y: -9999, inside: false };
  const set = (inside: boolean) => {
    if (inside === p.inside) return;
    p.inside = inside;
    if (!inside) on.leave?.();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    p.x = e.clientX;
    p.y = e.clientY;
    set(p.x > area.left && p.x < area.right && p.y > area.top && p.y < area.bottom);
    if (p.inside) on.move?.(p);
  };
  const onOut = () => set(false);
  window.addEventListener("pointermove", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onOut);
  return {
    p,
    stop() {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onOut);
    },
  };
}

/** Index of the letter under the pointer, or -1. */
export function letterAt(rects: DOMRect[], p: Pointer): number {
  return rects.findIndex((r) => p.x >= r.left && p.x < r.right && p.y >= r.top && p.y < r.bottom);
}

/** Places `el` over `box` inside the name's wrapper (`.hero-name`, the positioned parent). */
export function overlay(h1: HTMLElement, el: HTMLElement | SVGElement, box: Box) {
  const parent = h1.parentElement!;
  const o = parent.getBoundingClientRect();
  Object.assign(el.style, {
    position: "absolute",
    pointerEvents: "none",
    left: `${box.left - o.left}px`,
    top: `${box.top - o.top}px`,
    width: `${box.right - box.left}px`,
    height: `${box.bottom - box.top}px`,
  });
  el.setAttribute("aria-hidden", "true");
  parent.append(el);
}

/** The name drawn exactly where the page shows it, on a canvas covering `box`. */
export function drawName(letters: HTMLSpanElement[], rects: DOMRect[], box: Box, scale: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil((box.right - box.left) * scale);
  canvas.height = Math.ceil((box.bottom - box.top) * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const cs = getComputedStyle(letters[0]);
  ctx.scale(scale, scale);
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  letters.forEach((s, i) => {
    const r = rects[i];
    const m = ctx.measureText(s.textContent ?? "");
    const line = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    const baseline = r.top + (r.height - line) / 2 + m.fontBoundingBoxAscent;
    ctx.fillText(s.textContent ?? "", r.left - box.left, baseline - box.top);
  });
  return canvas;
}
