"use client";
import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/media";

/*
 * One Lenis instance for the whole app, reference-counted: a page that wants
 * smooth scrolling calls useSmoothScroll(true). With cacheComponents, a page
 * hidden by <Activity> runs its effect cleanup, so Lenis is destroyed as soon
 * as no visible page wants it (e.g. on the non-scrolling home canvas).
 */
let lenis: Lenis | null = null;
let users = 0;
const tick = (time: number) => lenis?.raf(time * 1000);

function acquire(): () => void {
  users += 1;
  if (users === 1 && !prefersReducedMotion()) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
  }
  return () => {
    users -= 1;
    if (users === 0 && lenis) {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenis = null;
    }
  };
}

export function getLenis(): Lenis | null {
  return lenis;
}

export function useSmoothScroll(enabled: boolean): void {
  useEffect(() => (enabled ? acquire() : undefined), [enabled]);
}

/** Drop-in client child for Server Component pages. */
export function SmoothScroll() {
  useSmoothScroll(true);
  return null;
}
