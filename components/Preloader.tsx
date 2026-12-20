"use client";
import { useEffect, useRef, useState } from "react";
import { cutFamily } from "@/lib/cuts";
import { gsap } from "@/lib/gsap";
import { PRELOADER_KEY, markHydrated, markIntroDone } from "@/lib/intro";

const COUNT_S = 1.6;
const WIPE_S = 0.9;
const FAILSAFE_MS = 4000;
const NOISY_CUTS = [6, 4, 3]; // Redaction 100 / 50 / 35

/**
 * First-visit overlay: a 0→100 counter in degraded Redaction cuts, then a wipe up.
 * Visibility is driven by html[data-preloading], set before paint by preloaderGateScript.
 */
export function Preloader({ name }: { name: string }) {
  const root = useRef<HTMLDivElement>(null);
  const num = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    markHydrated();
    const html = document.documentElement;
    if (!html.dataset.preloading) {
      markIntroDone();
      return;
    }
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        sessionStorage.setItem(PRELOADER_KEY, "1");
      } catch {}
      delete html.dataset.preloading;
      setGone(true);
      markIntroDone();
    };
    const failsafe = window.setTimeout(finish, FAILSAFE_MS);

    const counter = { v: 0 };
    const tl = gsap.timeline({ onComplete: finish });
    tl.to(counter, {
      v: 100,
      duration: COUNT_S,
      ease: "power2.inOut",
      onUpdate() {
        const el = num.current;
        if (!el) return;
        const v = Math.round(counter.v);
        el.textContent = String(v).padStart(3, "0");
        el.style.fontFamily = v >= 100 ? "" : cutFamily(NOISY_CUTS[Math.floor(Math.random() * 3)]);
      },
    }).to(root.current, { clipPath: "inset(0% 0% 100% 0%)", duration: WIPE_S, ease: "expo.inOut" }, "+=0.15");

    return () => {
      window.clearTimeout(failsafe);
      tl.kill();
    };
  }, []);

  if (gone) return null;
  return (
    <div ref={root} className="preloader" aria-hidden>
      <span className="t-header">{name}</span>
      <span ref={num} className="preloader-num tabular">
        000
      </span>
    </div>
  );
}
