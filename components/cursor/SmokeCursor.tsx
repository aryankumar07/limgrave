"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useFinePointerDesktop, usePrefersReducedMotion } from "@/lib/media";
import { isIdle, pointerSplat, type Pt } from "@/lib/smoke";
import { createSmokeEngine, type SmokeEngine } from "./smokeEngine";

/** Half the crosshair's 15 px, floored, so its 1 px lines land on the pointer's pixel. */
const CROSS_HALF = 7;
/** Longest simulation step (s): after a stall the fluid resumes instead of jumping. */
const MAX_DT = 1 / 60;

/**
 * The site cursor on fine-pointer desktops: a thin crosshair exactly on the pointer, and red
 * smoke the pointer stirs, drawn by a WebGL fluid simulation (smokeEngine.ts) on a canvas behind
 * the page content. Reduced motion: a plain dot glued to the pointer, nothing else. Without
 * WebGL2: the crosshair alone. Styles are in globals.css (`.cursor-*`); the crosshair and dot use
 * `--cursor-color`, the page's text colour, so they follow the theme and stand out from the smoke.
 */
export function SmokeCursor() {
  const fine = useFinePointerDesktop();
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const headEl = head.current;
    if (!fine || !el || !headEl) return;
    if (window.matchMedia("(forced-colors: active)").matches) return;
    const html = document.documentElement;
    const offset = reduced ? "translate(-50%, -50%)" : `translate(-${CROSS_HALF}px, -${CROSS_HALF}px)`;

    const canvas = reduced ? null : canvasRef.current;
    let engine: SmokeEngine | null = canvas ? createSmokeEngine(canvas) : null;
    let current: Pt | null = null;
    let lastFrame: Pt | null = null;
    let lastMove = 0;
    let running = false;

    const stop = () => {
      gsap.ticker.remove(tick);
      running = false;
    };
    const tick = (_time: number, deltaMs: number) => {
      if (!engine || !canvas) return stop();
      if (current && lastFrame && (current.x !== lastFrame.x || current.y !== lastFrame.y)) {
        const s = pointerSplat(lastFrame, current, { w: canvas.clientWidth, h: canvas.clientHeight });
        engine.splat(s.u, s.v, s.dx, s.dy);
      }
      lastFrame = current;
      engine.step(Math.min(deltaMs / 1000, MAX_DT));
      engine.render();
      if (isIdle(lastMove, performance.now())) {
        engine.clear();
        stop();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      headEl.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0) ${offset}`;
      // The native cursor is hidden only once ours has somewhere to be drawn.
      html.classList.add("has-custom-cursor");
      el.dataset.visible = "";
      current = { x: e.clientX, y: e.clientY };
      lastMove = performance.now();
      if (engine && !running) {
        running = true;
        lastFrame = current;
        gsap.ticker.add(tick);
      }
    };
    const onLeave = () => {
      delete el.dataset.visible;
      current = lastFrame = null;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      engine = null;
    };

    const resize = new ResizeObserver(() => engine?.resize());
    if (canvas) {
      resize.observe(canvas);
      canvas.addEventListener("webglcontextlost", onLost);
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    html.addEventListener("pointerleave", onLeave);
    return () => {
      stop();
      engine?.clear();
      engine?.destroy();
      resize.disconnect();
      canvas?.removeEventListener("webglcontextlost", onLost);
      html.classList.remove("has-custom-cursor");
      delete el.dataset.visible;
      window.removeEventListener("pointermove", onMove);
      html.removeEventListener("pointerleave", onLeave);
    };
  }, [fine, reduced]);

  if (!fine) return null;
  return (
    <>
      {/* Behind the content: z-index -1 in the root stacking context, above <html>'s background. */}
      {!reduced && <canvas ref={canvasRef} className="cursor-smoke" aria-hidden />}
      {/* Its own view-transition layer, so it keeps tracking the pointer during page transitions. */}
      <div ref={root} className="cursor-root" style={{ viewTransitionName: "site-cursor" }} aria-hidden>
        <span ref={head} key={reduced ? "dot" : "cross"} className={reduced ? "cursor-dot" : "cursor-cross"} />
      </div>
    </>
  );
}
