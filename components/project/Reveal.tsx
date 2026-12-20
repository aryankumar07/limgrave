"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/media";

type Props = {
  kind: "text" | "image";
  children: ReactNode;
  className?: string;
};

/**
 * Scroll reveal. Text rises and fades in; images wipe open with a clip-path and drift
 * inside their frame. The hidden start state is CSS (html[data-js] [data-reveal]), so
 * nothing flashes; tweens animate *to* visible, which makes re-runs after <Activity>
 * shows the page again harmless.
 */
export function Reveal({ kind, children, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    const tweens: (gsap.core.Tween | ScrollTrigger)[] = [];
    const trigger = { trigger: el, start: "top 85%", once: true };

    // Wait for the preloader to hand off, so above-the-fold reveals play in view.
    const off = onIntroDone(() => {
      if (kind === "text" || reduced) {
        tweens.push(
          gsap.to(el, {
            opacity: 1,
            y: 0,
            clipPath: "inset(0% 0% 0% 0%)",
            duration: reduced ? 0.6 : 1,
            ease: "expo.out",
            scrollTrigger: trigger,
          }),
        );
      } else {
        tweens.push(
          gsap.to(el, {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.2,
            ease: "expo.out",
            scrollTrigger: trigger,
          }),
        );
        const media = el.querySelector("img");
        if (media) {
          tweens.push(
            gsap.fromTo(
              media,
              { yPercent: -6, scale: 1.14 },
              {
                yPercent: 6,
                scale: 1.14,
                ease: "none",
                scrollTrigger: {
                  trigger: el,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: true,
                },
              },
            ),
          );
        }
      }
    });
    return () => {
      off();
      tweens.forEach((t) => t.kill());
    };
  }, [kind]);

  return (
    <div ref={ref} data-reveal={kind} className={className}>
      {children}
    </div>
  );
}
