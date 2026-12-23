import { createSmokeEngine } from "@/components/cursor/smokeEngine";
import { gsap } from "@/lib/gsap";
import { isIdle, pointerSplat } from "@/lib/smoke";
import { boxOf, drawName, overlay, trackPointer, type NameFx } from "./shared";

/** Room around the name: the fluid's plume size follows its box, so a bigger box means bigger plumes. */
const PAD = 120;
/** Push of the smoke that keeps rising inside the letters while hovered. */
const DRIFT = 45;

/** The letters fill with the cursor's red smoke: a second small fluid, cut to the shape of the name. */
export const smoke: NameFx = (h1, letters) => {
  const rects = letters.map((s) => s.getBoundingClientRect());
  const area = boxOf(rects);
  const box = boxOf(rects, PAD);
  const canvas = document.createElement("canvas");
  overlay(h1, canvas, box);
  const engine = createSmokeEngine(canvas);
  if (!engine) return () => canvas.remove();
  canvas.style.maskImage = `url(${drawName(letters, rects, box, window.devicePixelRatio || 1).toDataURL()})`;
  canvas.style.maskSize = "100% 100%";

  const size = { w: box.right - box.left, h: box.bottom - box.top };
  const local = (x: number, y: number) => ({ x: x - box.left, y: y - box.top });
  const { p, stop } = trackPointer(boxOf(rects, 10));
  let last = { x: p.x, y: p.y };
  let lastActive = -Infinity;
  let running = false;

  const tick = (_t: number, deltaMs: number) => {
    const now = performance.now();
    if (p.inside) {
      lastActive = now;
      running = true;
      if (last.x !== -9999 && (last.x !== p.x || last.y !== p.y)) {
        const s = pointerSplat(local(last.x, last.y), local(p.x, p.y), size);
        engine.splat(s.u, s.v, s.dx, s.dy);
      }
      const x = area.left + Math.random() * (area.right - area.left);
      const y = area.top + Math.random() * (area.bottom - area.top);
      const at = local(x, y);
      engine.splat(at.x / size.w, 1 - at.y / size.h, (Math.random() - 0.5) * DRIFT, Math.random() * DRIFT);
    }
    last = { x: p.x, y: p.y };
    if (!running) return;
    engine.step(Math.min(deltaMs / 1000, 1 / 60));
    engine.render();
    if (isIdle(lastActive, now)) {
      engine.clear();
      running = false;
    }
  };
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    stop();
    engine.destroy();
    canvas.remove();
  };
};
