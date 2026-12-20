"use client";
import { Fragment, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/media";

/** Title whose lines rise out of a mask one after another (lines found after fonts load). */
export function SplitTitle({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const inners = Array.from(el.querySelectorAll<HTMLSpanElement>(".split-inner"));
    // CSS starts them at translateY(105%), which GSAP reads as `y` (px): tween y, not yPercent.
    const show = () => void gsap.set(inners, { y: 0 });
    if (prefersReducedMotion()) {
      show();
      return;
    }
    const failsafe = window.setTimeout(show, 5000);
    let tween: gsap.core.Tween | null = null;
    let cancelled = false;
    const off = onIntroDone(async () => {
      await document.fonts.ready;
      if (cancelled) return;
      const tops = inners.map((s) => Math.round((s.parentElement as HTMLElement).offsetTop));
      const lines = [...new Set(tops)];
      tween = gsap.to(inners, {
        y: 0,
        duration: 1.1,
        ease: "expo.out",
        delay: (i: number) => 0.15 + lines.indexOf(tops[i]) * 0.08,
      });
    });
    return () => {
      cancelled = true;
      off();
      window.clearTimeout(failsafe);
      tween?.progress(1).kill();
    };
  }, [text]);

  return (
    <h1 ref={ref} className={className} aria-label={text}>
      {text.split(" ").map((w, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className="split-word" aria-hidden>
            <span className="split-inner">{w}</span>
          </span>
        </Fragment>
      ))}
    </h1>
  );
}
