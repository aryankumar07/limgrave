"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useFinePointerDesktop, usePrefersReducedMotion } from "@/lib/media";
import { alphaAt, fillGap, prune, radiusForSpeed, type InkPoint } from "@/lib/inkTrail";

/** Peak opacity of a single blob; overlapping blobs build up the smear's core. */
const INK_ALPHA = 0.14;
/** How far the radius moves toward the new speed's radius per event, to calm jittery speeds. */
const RADIUS_EASE = 0.35;
/** A gap longer than this (ms) since the last sample starts a fresh stroke instead of bridging. */
const STROKE_BREAK_MS = 120;
/** Half the crosshair's 15 px, floored, so its 1 px lines land on the pointer's pixel. */
const CROSS_HALF = 7;
const SPRITE = 64;

/** A soft round blob in the cursor colour, drawn once and stamped (scaled) for every point. */
function makeSprite(color: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = SPRITE;
  const g = c.getContext("2d")!;
  const h = SPRITE / 2;
  const grad = g.createRadialGradient(h, h, 0, h, h, h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(0, 0, SPRITE, SPRITE);
  return c;
}

/**
 * The site cursor on fine-pointer desktops: a thin red crosshair exactly on the pointer, over a soft
 * red ink smear that widens with speed and fades in LIFE_MS (lib/inkTrail.ts). Reduced motion: a
 * plain red dot glued to the pointer, nothing else. Colour and stacking are in globals.css
 * (`.ink-cursor`, `--cursor-color`).
 */
export function InkCursor() {
  const fine = useFinePointerDesktop();
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const headEl = head.current;
    if (!fine || !el || !headEl) return;
    const html = document.documentElement;
    html.classList.add("has-ink-cursor");
    const offset = reduced ? "translate(-50%, -50%)" : `translate(-${CROSS_HALF}px, -${CROSS_HALF}px)`;

    const canvas = reduced ? null : canvasRef.current;
    const ctx = canvas?.getContext("2d") ?? null;
    const sprite = ctx ? makeSprite(getComputedStyle(html).getPropertyValue("--cursor-color").trim() || "red") : null;
    let points: InkPoint[] = [];
    let last: InkPoint | null = null;
    let running = false;

    const size = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const tick = () => {
      if (!ctx || !canvas || !sprite) return;
      const now = performance.now();
      points = prune(points, now);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of points) {
        ctx.globalAlpha = alphaAt(now - p.t) * INK_ALPHA;
        ctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
      }
      ctx.globalAlpha = 1;
      if (!points.length) {
        gsap.ticker.remove(tick);
        running = false;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const x = e.clientX;
      const y = e.clientY;
      headEl.style.transform = `translate3d(${x}px, ${y}px, 0) ${offset}`;
      el.dataset.visible = "";
      if (!ctx) return;
      const t = performance.now();
      if (!last || t - last.t > STROKE_BREAK_MS) {
        last = { x, y, r: radiusForSpeed(0), t };
        points.push(last);
      } else {
        const speed = Math.hypot(x - last.x, y - last.y) / Math.max(1, t - last.t);
        const r = last.r + (radiusForSpeed(speed) - last.r) * RADIUS_EASE;
        const next = { x, y, r, t };
        points.push(...fillGap(last, next));
        last = next;
      }
      if (!running) {
        running = true;
        gsap.ticker.add(tick);
      }
    };
    const onLeave = () => {
      delete el.dataset.visible;
      last = null;
    };

    size();
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", onMove, { passive: true });
    html.addEventListener("pointerleave", onLeave);
    return () => {
      gsap.ticker.remove(tick);
      ctx?.clearRect(0, 0, window.innerWidth, window.innerHeight);
      html.classList.remove("has-ink-cursor");
      delete el.dataset.visible;
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", onMove);
      html.removeEventListener("pointerleave", onLeave);
    };
  }, [fine, reduced]);

  if (!fine) return null;
  return (
    // Its own view-transition layer, so it keeps tracking the pointer during page transitions.
    <div ref={root} className="ink-cursor" style={{ viewTransitionName: "ink-cursor" }} aria-hidden>
      {!reduced && <canvas ref={canvasRef} className="ink-cursor-canvas" />}
      <span ref={head} key={reduced ? "dot" : "cross"} className={reduced ? "ink-cursor-dot" : "ink-cursor-cross"} />
    </div>
  );
}
