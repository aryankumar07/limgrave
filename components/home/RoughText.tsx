"use client";
import { useEffect, useRef, type PointerEvent } from "react";
import { snapLetter } from "@/components/name/effects/roughen";
import { CUTS, cutFamily } from "@/lib/cuts";
import { emWidths } from "@/lib/emWidths";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

/**
 * Small text with the home name's default hover effect: the letter under the cursor snaps to the
 * roughest cut and heals back. The letters take their own hover events, so it keeps working while
 * the tiles move. Split into letters, so the parent must carry the text for assistive tech.
 */
export function RoughText({ text, className = "" }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  // Fetch the cuts up front, so the first letter snaps without waiting for fonts.
  useEffect(() => {
    if (!ref.current || !isFinePointerDesktop() || prefersReducedMotion()) return;
    const { fontStyle } = getComputedStyle(ref.current);
    CUTS.forEach((_, c) => void document.fonts.load(`${fontStyle} 24px ${cutFamily(c)}`).catch(() => {}));
  }, []);

  const onEnter = (e: PointerEvent<HTMLSpanElement>) => {
    if (!isFinePointerDesktop() || prefersReducedMotion()) return;
    const el = e.currentTarget;
    // The cuts differ in width: lock the Regular width, so neighbouring letters never move.
    if (!el.style.width) {
      [el.style.width] = emWidths([el.getBoundingClientRect().width], parseFloat(getComputedStyle(el).fontSize));
    }
    snapLetter(el);
  };

  return (
    <span ref={ref} className={className} aria-hidden>
      {Array.from(text).map((ch, i) => (
        <span key={i} className="rough-letter" onPointerEnter={onEnter}>
          {ch}
        </span>
      ))}
    </span>
  );
}
