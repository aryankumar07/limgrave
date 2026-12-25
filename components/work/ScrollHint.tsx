"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";

/** Seconds after the intro: the title has mostly revealed itself by then (see SlabText). */
const DELAY_S = 1.6;

/** Down arrow on the first screen. Fades out on the first scroll, until the page is opened again. */
export function ScrollHint() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let wait: gsap.core.Tween | null = null;
    const hide = () => void delete el.dataset.shown;
    const off = onIntroDone(() => {
      wait = gsap.delayedCall(DELAY_S, () => {
        if (window.scrollY > 0) return;
        el.dataset.shown = "1";
        window.addEventListener("scroll", hide, { once: true, passive: true });
      });
    });
    return () => {
      off();
      wait?.kill();
      window.removeEventListener("scroll", hide);
      hide();
    };
  }, []);

  return (
    <div ref={ref} className="scroll-hint" aria-hidden>
      <svg width="17" height="30" viewBox="0 0 17 30" fill="none" stroke="currentColor">
        <path d="M8.5 0V29M1 21.5L8.5 29L16 21.5" />
      </svg>
    </div>
  );
}
