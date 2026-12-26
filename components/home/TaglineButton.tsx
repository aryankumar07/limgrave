"use client";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";
import { playSadTrombone } from "@/lib/sadTrombone";

function playTagline() {
  posthog.capture("tagline_sound_played");
  playSadTrombone();
}

/**
 * The line under the name: clicking it plays a sad trombone. It sits behind the canvas, which takes
 * all pointer events, so clicks on empty canvas over it are matched by position (tiles keep theirs,
 * and the canvas swallows the click that ends a drag). The button itself serves the keyboard.
 */
export function TaglineButton({ text }: { text: string }) {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r || !(e.target as Element).matches(".home-canvas")) return;
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (inside) playTagline();
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <button ref={ref} type="button" className="tagline-button" onClick={playTagline}>
      {text}
    </button>
  );
}
