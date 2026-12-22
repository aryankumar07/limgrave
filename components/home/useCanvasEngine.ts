"use client";
import { useEffect, useRef, type RefObject } from "react";
import { nextBlur } from "@/lib/canvas/blur";
import { CAPTION_H, LAYOUTS, centreOffset, wrapRange, type Layout, type View, type Viewport } from "@/lib/canvas/layout";
import { canvasStore, initialView } from "@/lib/canvas/store";
import { shouldBlockClick } from "@/lib/canvas/tiles";
import { gsap, Observer } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

export type CanvasEngine = { setView: (v: View) => void };
type Pos = { x: number; y: number; w: number };

const LERP = 0.09; // per 60fps frame
const WHEEL = 1.1;
const WHEEL_TO_X = 1.25;
const PARALLAX_PX = 6; // per depth plane
const PARALLAX_INNER = 4; // % inside the media frame
const MORPH_S = 0.9;
const MORPH_STAGGER = 0.012;
const TOUCH_INERTIA_S = 0.35;

const readVp = (): Viewport => ({ w: window.innerWidth, h: window.innerHeight, mobile: window.innerWidth < 768 });
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/**
 * Drives the home canvas: one gsap.ticker loop writes every tile's transform from
 * the eased offset, wrapping tiles around the layout period so the field never ends.
 * All state survives route changes through canvasStore; everything is torn down in
 * the effect cleanup, which also runs when <Activity> hides the page.
 */
export function useCanvasEngine(
  rootRef: RefObject<HTMLElement | null>,
  nameRef: RefObject<HTMLElement | null>,
  aspects: number[],
  onViewChange: (v: View) => void,
): RefObject<CanvasEngine | null> {
  const engine = useRef<CanvasEngine | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nameEl = nameRef.current;
    const tiles = Array.from(root.querySelectorAll<HTMLElement>(".tile"));
    const inners = tiles.map((t) => t.querySelector<HTMLElement>(".tile-inner"));
    const medias = tiles.map((t) => t.querySelector<HTMLElement>(".tile-media"));
    const reduced = prefersReducedMotion();
    const fine = isFinePointerDesktop();
    const parallax = fine && !reduced;
    const ease = gsap.parseEase("expo.inOut");

    let vp = readVp();
    let view: View = canvasStore.view ?? initialView(vp);
    let layout: Layout = LAYOUTS[view](aspects, vp);
    const current = { ...canvasStore.offset };
    const target = { ...current };
    const mouse = { x: 0, y: 0 };
    const par = { x: 0, y: 0 };
    let now = 0;
    let blur = 0;
    let morph: { from: Pos[]; to: Pos[]; start: number } | null = null;
    const morphS = reduced ? 0 : MORPH_S;
    const stagger = reduced ? 0 : MORPH_STAGGER;

    const applyWidths = () => tiles.forEach((t, i) => (t.style.width = `${layout.slots[i].w}px`));
    const markView = () => {
      root.dataset.view = view;
      if (view === "explore") root.dataset.cursor = "drag";
      else delete root.dataset.cursor;
      onViewChange(view);
    };
    const place = (i: number): Pos => {
      const s = layout.slots[i];
      return {
        x: wrapRange(s.x, current.x, layout.period.x, vp.w, s.w),
        y: wrapRange(s.y, current.y, layout.period.y, vp.h, s.h + CAPTION_H),
        w: s.w,
      };
    };
    const morphPos = (i: number): Pos => {
      const m = morph!;
      const e = ease(clamp01((now - m.start - i * stagger) / morphS));
      const a = m.from[i];
      const b = m.to[i];
      return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, w: a.w + (b.w - a.w) * e };
    };
    const axis = (): "xy" | "x" | "y" =>
      view === "explore" ? "xy" : view === "grid" || vp.mobile ? "y" : "x";

    applyWidths();
    markView();

    function setView(v: View) {
      if (v === view && !morph) return;
      const from = tiles.map((_, i) => (morph ? morphPos(i) : place(i)));
      view = v;
      layout = LAYOUTS[v](aspects, vp);
      current.x = current.y = target.x = target.y = 0;
      const to = tiles.map((_, i) => place(i));
      morph = morphS ? { from, to, start: now } : null;
      if (!morph) applyWidths();
      canvasStore.view = v;
      markView();
    }
    engine.current = { setView };

    const tick = (time: number, deltaMs: number) => {
      now = time;
      const dt = Math.min(deltaMs, 50) / 1000;
      const k = reduced ? 1 : 1 - Math.pow(1 - LERP, dt * 60);
      const stepX = (target.x - current.x) * k;
      const stepY = (target.y - current.y) * k;
      current.x += stepX;
      current.y += stepY;
      // The name behind the tiles softens with the canvas speed.
      if (nameEl && !reduced && dt) {
        const next = nextBlur(blur, Math.hypot(stepX, stepY) / dt, dt);
        if (next !== blur) nameEl.style.filter = next ? `blur(${next.toFixed(2)}px)` : "";
        blur = next;
      }
      if (parallax) {
        par.x += (mouse.x - par.x) * 0.06;
        par.y += (mouse.y - par.y) * 0.06;
      }
      if (morph && now - morph.start >= morphS + stagger * tiles.length) {
        morph = null;
        applyWidths();
      }
      for (let i = 0; i < tiles.length; i++) {
        const p = morph ? morphPos(i) : place(i);
        if (morph) tiles[i].style.width = `${p.w}px`;
        const depth = parallax ? (layout.slots[i].plane + 1) * PARALLAX_PX : 0;
        tiles[i].style.transform = `translate3d(${p.x - par.x * depth}px, ${p.y - par.y * depth}px, 0)`;
        const inner = inners[i];
        if (parallax && inner) {
          inner.style.transform = `translate3d(${-par.x * PARALLAX_INNER}%, ${-par.y * PARALLAX_INNER}%, 0) scale(1.1)`;
        }
      }
    };

    // ── Input ──────────────────────────────────────────────
    const move = (dx: number, dy: number) => {
      const a = axis();
      if (a !== "y") target.x += dx;
      if (a !== "x") target.y += dy;
    };
    let dragged = 0;
    const observer = Observer.create({
      target: root,
      type: "wheel,touch,pointer",
      dragMinimum: fine ? 3 : 10,
      preventDefault: true,
      onWheel: (self) => {
        if (morph) return;
        const { deltaX: dx, deltaY: dy } = self;
        const a = axis();
        if (a === "xy") {
          target.x -= dx * WHEEL;
          target.y -= dy * WHEEL;
        } else if (a === "y") {
          target.y -= (Math.abs(dy) >= Math.abs(dx) ? dy : dx) * WHEEL;
        } else {
          target.x -= (Math.abs(dx) > Math.abs(dy) ? dx : dy) * WHEEL_TO_X;
        }
      },
      onPress: () => {
        dragged = 0;
      },
      onDrag: (self) => {
        if (morph) return;
        dragged += Math.abs(self.deltaX) + Math.abs(self.deltaY);
        move(self.deltaX, self.deltaY);
      },
      onRelease: (self) => {
        const ev = self.event as PointerEvent | TouchEvent | undefined;
        const touch = !!ev && ("touches" in ev || (ev as PointerEvent).pointerType === "touch");
        if (touch && !reduced && !morph) move(self.velocityX * TOUCH_INERTIA_S, self.velocityY * TOUCH_INERTIA_S);
      },
    });
    const guardClick = (e: MouseEvent) => {
      if (shouldBlockClick(dragged, e.detail)) {
        e.preventDefault();
        e.stopPropagation();
      }
      dragged = 0;
    };
    const onPointer = (e: PointerEvent) => {
      mouse.x = (e.clientX / vp.w) * 2 - 1;
      mouse.y = (e.clientY / vp.h) * 2 - 1;
    };
    // Keyboard focus glides the focused tile to the centre (from the *target* offset, so
    // fast repeated Tabs don't drift). Focus also makes the browser scroll this
    // overflow:hidden box to reveal the tile; pin that scroll at 0.
    const onFocus = (e: FocusEvent) => {
      const i = tiles.indexOf((e.target as HTMLElement).closest(".tile") as HTMLElement);
      if (i < 0 || morph) return;
      const next = centreOffset(layout.slots[i], layout, target, vp);
      target.x = next.x;
      target.y = next.y;
    };
    const pinScroll = () => {
      if (root.scrollTop || root.scrollLeft) root.scrollTo(0, 0);
    };
    let resizeRaf = 0;
    const onResize = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        const old = layout.period;
        vp = readVp();
        layout = LAYOUTS[view](aspects, vp);
        for (const a of ["x", "y"] as const) {
          const r = old[a] ? layout.period[a] / old[a] : 1;
          current[a] *= r;
          target[a] *= r;
        }
        morph = null;
        applyWidths();
      });
    };

    root.addEventListener("click", guardClick, true);
    root.addEventListener("focusin", onFocus);
    root.addEventListener("scroll", pinScroll, { passive: true });
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("resize", onResize);
    gsap.ticker.add(tick);

    // ── Entrance ───────────────────────────────────────────
    let reveal: gsap.core.Timeline | null = null;
    const revealed = tiles[0]?.style.opacity === "1";
    const offIntro = revealed
      ? () => {}
      : onIntroDone(() => {
          const quick = canvasStore.hasVisited || reduced;
          reveal = gsap
            .timeline()
            .to(tiles, {
              opacity: 1,
              duration: quick ? 0.4 : 1,
              delay: quick ? 0 : 0.9,
              ease: "power2.out",
              stagger: quick ? 0 : { each: 0.05, from: "random" },
            })
            .from(medias, { scale: quick ? 1 : 0.9, duration: 1.4, ease: "expo.out", stagger: { each: 0.05, from: "random" } }, "<");
        });

    return () => {
      offIntro();
      if (reveal) {
        reveal.progress(1).kill();
      }
      tiles.forEach((t) => (t.style.opacity = "1"));
      gsap.ticker.remove(tick);
      if (nameEl) nameEl.style.filter = "";
      observer.kill();
      cancelAnimationFrame(resizeRaf);
      root.removeEventListener("click", guardClick, true);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("scroll", pinScroll);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", onResize);
      canvasStore.view = view;
      canvasStore.offset = morph ? { x: 0, y: 0 } : { x: current.x, y: current.y };
      canvasStore.hasVisited = true;
      engine.current = null;
    };
  }, [rootRef, nameRef, aspects, onViewChange]);

  return engine;
}
