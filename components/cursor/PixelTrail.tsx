"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useFinePointerDesktop, usePrefersReducedMotion } from "@/lib/media";
import { burst, emitAlong, stepPixels, type Pixel } from "@/lib/trail";

/** Full-screen canvas behind the content: square pixels shed along the cursor path. */
export function PixelTrail() {
  const ref = useRef<HTMLCanvasElement>(null);
  const fine = useFinePointerDesktop();
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !fine || reduced) return;

    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let pixels: Pixel[] = [];
    let pointer: { x: number; y: number } | null = null;
    let prev: { x: number; y: number } | null = null;
    let color = "#2c2c2c";
    let frame = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer = { x: e.clientX, y: e.clientY };
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pixels = pixels.concat(burst(e.clientX, e.clientY, Math.random));
    };
    const tick = (_t: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      if (frame++ % 30 === 0) {
        color = getComputedStyle(document.documentElement).getPropertyValue("--fg").trim() || color;
      }
      if (pointer && prev && dt > 0) {
        const speed = Math.hypot(pointer.x - prev.x, pointer.y - prev.y) / dt;
        pixels = pixels.concat(emitAlong(prev, pointer, speed, Math.random));
      }
      prev = pointer;
      pixels = stepPixels(pixels, dt);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (const p of pixels) {
        ctx.globalAlpha = p.alpha;
        ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), Math.round(p.size), Math.round(p.size));
      }
      ctx.globalAlpha = 1;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      ctx.clearRect(0, 0, w, h);
    };
  }, [fine, reduced]);

  return <canvas ref={ref} className="pixel-trail" aria-hidden />;
}
