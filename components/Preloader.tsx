"use client";
import { useEffect, useRef, useState } from "react";
import { cutFamily } from "@/lib/cuts";
import { gsap } from "@/lib/gsap";
import { PRELOADER_KEY, cancelGateOverlayTimer, markHydrated, markIntroDone } from "@/lib/intro";
import {
  HELLO,
  HELLO_CUTS,
  HELLO_HOLD_MS,
  WIPE_MS,
  WORDS_MS,
  blurFor,
  fitScale,
  greetingSchedule,
  helloFont,
} from "@/lib/greetings";

const FAILSAFE_MS = 4000;
/**
 * First-visit overlay, centred: "Hello" in many languages, speeding up, the blur easing into hard
 * cuts, each word scaled toward the final "Hello"'s width; it lands on "Hello" (stepping through
 * degraded cuts), then wipes up. ?intro in the URL replays it on every load (for testing).
 * Visibility is driven by html[data-preloading], set before paint by preloaderGateScript.
 */
export function Preloader({ greetings }: { greetings: string[] }) {
  const root = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    markHydrated();
    const html = document.documentElement;
    if (!html.dataset.preloading) {
      markIntroDone();
      return;
    }
    cancelGateOverlayTimer();
    // Start fetching the cuts "Hello" lands on now, so the words cover the download.
    HELLO_CUTS.forEach((cut) => {
      if (cut) document.fonts?.load(`1em ${cutFamily(cut)}`).catch(() => {});
    });

    const el = word.current!;
    // Hidden "Hello": the width every word is scaled toward. Measured as each word shows (fonts may
    // still be arriving); offsetWidth ignores transforms, so the live word needs no scale reset.
    const probe = el.cloneNode(false) as HTMLElement;
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
    probe.textContent = HELLO;
    el.parentElement!.appendChild(probe);

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      try {
        sessionStorage.setItem(PRELOADER_KEY, "1");
      } catch {}
      delete html.dataset.preloading;
      probe.remove();
      setGone(true);
      markIntroDone();
    };
    const failsafe = window.setTimeout(finish, FAILSAFE_MS);

    const show = (text: string) => {
      el.textContent = text;
      el.style.fontFamily = "";
      gsap.set(el, { scale: text === HELLO ? 1 : fitScale(el.offsetWidth, probe.offsetWidth) });
    };

    const tl = gsap.timeline({ onComplete: finish });
    const durations = greetingSchedule(greetings.length, WORDS_MS);
    let at = 0;
    greetings.forEach((text, i) => {
      const ms = durations[i];
      const blur = blurFor(ms);
      tl.call(show, [text], at / 1000);
      if (blur >= 0.5) {
        tl.fromTo(
          el,
          { opacity: 0, filter: `blur(${blur}px)` },
          { opacity: 1, filter: "blur(0px)", duration: Math.min(ms * 0.6, 220) / 1000, ease: "power2.out" },
          at / 1000,
        );
      } else {
        tl.set(el, { opacity: 1, filter: "blur(0px)" }, at / 1000);
      }
      at += ms;
    });

    // Land on "Hello": step through the degraded cuts, ending on the inherited Regular.
    const step = HELLO_HOLD_MS / HELLO_CUTS.length;
    tl.set(el, { opacity: 1, filter: "blur(0px)" }, at / 1000);
    tl.call(show, [HELLO], at / 1000);
    HELLO_CUTS.forEach((cut, i) => {
      tl.call(
        () => (el.style.fontFamily = helloFont(cut, (f) => document.fonts?.check(`1em ${f}`) ?? true)),
        [],
        (at + i * step) / 1000,
      );
    });
    at += HELLO_HOLD_MS;

    tl.to(root.current, { clipPath: "inset(0% 0% 100% 0%)", duration: WIPE_MS / 1000, ease: "expo.inOut" }, at / 1000);

    return () => {
      probe.remove();
      window.clearTimeout(failsafe);
      tl.kill();
    };
  }, [greetings]);

  if (gone) return null;
  return (
    <div ref={root} className="preloader" aria-hidden>
      <span ref={word} className="preloader-word">
        {HELLO}
      </span>
    </div>
  );
}
