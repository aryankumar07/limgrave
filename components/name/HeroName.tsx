"use client";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { cutFamily } from "@/lib/cuts";
import { emWidths } from "@/lib/emWidths";
import { gsap } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";
import { EFFECTS, useFx } from "./effects";

const INTRO = { step: 0.16, vari: 0.35, wave: 0.2, jitter: 0.3, fade: 0.45 };
const FAILSAFE_MS = 5000;

type Props = { text: string; tagline?: ReactNode; skipIntro?: boolean; className?: string };

/**
 * Big Redaction name. Intro: letters appear one by one, stepping through the
 * degraded cuts (100 → 50 → Regular). Then the hover effect (./effects) takes
 * over. Letter widths are locked so nothing reflows.
 */
export function HeroName({ text, tagline, skipIntro = false, className = "" }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const played = useRef(false);
  const [ready, setReady] = useState(false);
  const fx = useFx();

  // Intro: once per mount (Activity re-runs effects on show; the ref survives).
  useEffect(() => {
    const el = h1.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>(".hero-letter"));
    const show = () => spans.forEach((s) => (s.style.opacity = "1"));
    if (played.current || prefersReducedMotion()) {
      played.current = true;
      show();
      return;
    }
    const failsafe = window.setTimeout(show, FAILSAFE_MS);
    const calls: gsap.core.Tween[] = [];
    let cancelled = false;

    const run = async () => {
      await Promise.all(
        ["Redaction", "Redaction 50", "Redaction 100"].map((f) => document.fonts.load(`400 24px "${f}"`)),
      ).catch(() => {});
      if (cancelled) return;
      lockWidths(spans);
      played.current = true;
      if (skipIntro) {
        calls.push(gsap.to(spans, { opacity: 1, duration: 0.3, ease: "power1.out", onComplete: () => setReady(true) }));
        return;
      }
      const n = spans.length;
      let end = 0;
      spans.forEach((s, i) => {
        let t = (n > 1 ? i / (n - 1) : 0) * INTRO.wave + Math.random() * INTRO.jitter;
        s.style.fontFamily = cutFamily(6);
        calls.push(gsap.to(s, { opacity: 1, duration: INTRO.fade, delay: t, ease: "power2.out" }));
        for (const next of [cutFamily(4), ""]) {
          t += INTRO.step * (1 + (Math.random() * 2 - 1) * INTRO.vari);
          calls.push(gsap.delayedCall(t, () => (s.style.fontFamily = next)));
        }
        end = Math.max(end, t);
      });
      calls.push(gsap.delayedCall(end + 0.05, () => setReady(true)));
    };
    const off = onIntroDone(() => void run());
    return () => {
      cancelled = true;
      off();
      window.clearTimeout(failsafe);
      calls.forEach((c) => c.kill());
      if (!played.current) return;
      show();
      spans.forEach((s) => (s.style.fontFamily = ""));
      setReady(true);
    };
  }, [skipIntro]);

  // Hover effect (desktop, motion allowed), once the intro has finished. It measures the letters when
  // it starts, so a resize restarts it.
  useEffect(() => {
    const el = h1.current;
    if (!ready || !el || !isFinePointerDesktop() || prefersReducedMotion()) return;
    const letters = Array.from(el.querySelectorAll<HTMLSpanElement>(".hero-letter"));
    const start = () => EFFECTS[fx](el, letters);
    let stop = start();
    let timer = 0;
    const onResize = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        stop();
        stop = start();
      }, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
      stop();
    };
  }, [fx, ready]);

  return (
    <div className={`hero-name ${className}`}>
      <h1 ref={h1} aria-label={text} className="t-display">
        {text.split(" ").map((word, w, words) => (
          <Fragment key={w}>
            {/* Words never break inside; lines may break between them. */}
            <span className="hero-word" aria-hidden>
              {Array.from(word).map((ch, i) => (
                <span key={i} className="hero-letter">
                  {ch}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </h1>
      {tagline ? <p className="hero-tagline t-header">{tagline}</p> : null}
    </div>
  );
}

/**
 * Fix each letter's width to its Regular-cut width so cut swaps never reflow. Stored in
 * em, so the lock stays right when the font size changes (resize, phone rotation).
 */
function lockWidths(spans: HTMLSpanElement[]) {
  if (!spans.length) return;
  const saved = spans.map((s) => s.style.fontFamily);
  spans.forEach((s) => {
    s.style.width = "";
    s.style.fontFamily = "";
  });
  const fontSize = parseFloat(getComputedStyle(spans[0]).fontSize) || 16;
  const widths = emWidths(spans.map((s) => s.getBoundingClientRect().width), fontSize);
  spans.forEach((s, i) => {
    s.style.width = widths[i];
    s.style.fontFamily = saved[i];
  });
}
