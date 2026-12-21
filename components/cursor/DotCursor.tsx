"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useFinePointerDesktop, usePrefersReducedMotion } from "@/lib/media";
import { createFollowers, isSettled, stepFollowers, type Point } from "@/lib/dotTrail";

/** Main dot first, then the followers, in px. */
const SIZES = [8, 6, 4.5, 3];
/** Fraction of the gap each follower closes per 60 fps frame. */
const EASE = 0.35;

const place = (node: HTMLElement, p: Point) => {
  node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
};

/**
 * Red dot that replaces the system cursor on desktop. While it moves, three smaller dots trail it
 * and merge back into it when it stops. Reduced motion: the dot alone, no trail.
 * Colour and stacking are in globals.css (`.dot-cursor`, `--cursor-color`).
 */
export function DotCursor() {
  const fine = useFinePointerDesktop();
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLSpanElement>(null);
  const tail = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    const el = root.current;
    const head = main.current;
    if (!fine || !el || !head) return;
    const dots = reduced ? [] : tail.current.filter(Boolean);
    const html = document.documentElement;
    html.classList.add("has-dot-cursor");

    let lead: Point | null = null;
    let followers: Point[] = [];
    let running = false;

    const tick = (_time: number, deltaMs: number) => {
      if (!lead) return;
      followers = stepFollowers(lead, followers, deltaMs / 1000, EASE);
      followers.forEach((p, i) => place(dots[i], p));
      if (isSettled(lead, followers)) {
        gsap.ticker.remove(tick);
        running = false;
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const p = { x: e.clientX, y: e.clientY };
      if (!lead) {
        followers = createFollowers(dots.length, p);
        followers.forEach((f, i) => place(dots[i], f));
      }
      lead = p;
      place(head, p);
      el.dataset.visible = "";
      if (dots.length && !running) {
        running = true;
        gsap.ticker.add(tick);
      }
    };
    const onLeave = () => delete el.dataset.visible;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "touch") el.dataset.pressed = "";
    };
    const onUp = () => delete el.dataset.pressed;

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    window.addEventListener("blur", onUp);
    html.addEventListener("pointerleave", onLeave);
    return () => {
      gsap.ticker.remove(tick);
      html.classList.remove("has-dot-cursor");
      delete el.dataset.visible;
      delete el.dataset.pressed;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
      html.removeEventListener("pointerleave", onLeave);
    };
  }, [fine, reduced]);

  if (!fine) return null;
  const [mainSize, ...tailSizes] = SIZES;
  return (
    // Its own view-transition layer, so it keeps tracking the pointer during page transitions.
    <div ref={root} className="dot-cursor" style={{ viewTransitionName: "dot-cursor" }} aria-hidden>
      {/* Followers are painted first (smallest at the back) so the main dot always sits on top. */}
      {!reduced &&
        tailSizes
          .map((size, i) => (
            <span
              key={i}
              ref={(n) => {
                if (n) tail.current[i] = n;
              }}
              className="dot-cursor-dot"
              style={{ width: size, height: size }}
            />
          ))
          .reverse()}
      <span ref={main} className="dot-cursor-dot dot-cursor-main" style={{ width: mainSize, height: mainSize }} />
    </div>
  );
}
