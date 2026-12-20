"use client";
import { useEffect, useRef } from "react";
import { ScrollTrigger } from "@/lib/gsap";

/** Fixed "0%" → "100%" reading-progress counter. */
export function ScrollPercent() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => (el.textContent = `${Math.round(self.progress * 100)}%`),
    });
    return () => st.kill();
  }, []);
  return (
    <span ref={ref} className="scroll-percent t-header tabular" aria-hidden>
      0%
    </span>
  );
}
