"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useFinePointerDesktop, usePrefersReducedMotion } from "@/lib/media";

const LABELS: Record<string, string> = { view: "View", drag: "Drag" };

/** Eased dot that grows into a label over [data-cursor="view"|"drag"] and scales over links. */
export function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const fine = useFinePointerDesktop();
  const reduced = usePrefersReducedMotion();
  const enabled = fine && !reduced;

  useEffect(() => {
    const el = root.current;
    if (!el || !enabled) return;
    const html = document.documentElement;
    html.classList.add("has-cursor");
    gsap.set(el, { xPercent: -50, yPercent: -50, opacity: 0 });
    const xTo = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    let mode = "";

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      xTo(e.clientX);
      yTo(e.clientY);
      el.style.opacity = "1";
      const target = (e.target as Element | null)?.closest?.("[data-cursor]");
      const next = target?.getAttribute("data-cursor") ?? "";
      if (next !== mode) {
        mode = next;
        el.dataset.mode = mode;
        if (label.current && LABELS[mode]) label.current.textContent = LABELS[mode];
      }
    };
    const onLeave = () => (el.style.opacity = "0");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled]);

  return (
    <div ref={root} className="cursor" aria-hidden hidden={!enabled}>
      <span className="cursor-disc">
        <span ref={label} className="cursor-label t-header" />
      </span>
    </div>
  );
}
