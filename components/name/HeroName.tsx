"use client";
import { Fragment, useEffect, useRef } from "react";
import { cutFamily } from "@/lib/cuts";
import { DEGRADE_CUTS, influence, levelToCut } from "@/lib/degrade";
import { emWidths } from "@/lib/emWidths";
import { gsap } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

const INTRO = { step: 0.16, vari: 0.35, wave: 0.2, jitter: 0.3, fade: 0.45 };
const DEGRADE = { radius: 40, heal: 0.8, vboost: 0.6, ease: 9 };
const FAILSAFE_MS = 5000;

type Props = { text: string; tagline?: string; skipIntro?: boolean; className?: string };

/**
 * Big Redaction name. Intro: letters appear one by one, stepping through the
 * degraded cuts (100 → 50 → Regular). Then letters near the cursor degrade
 * (Regular → 35 → 50) and heal. Letter widths are locked so nothing reflows.
 */
export function HeroName({ text, tagline, skipIntro = false, className = "" }: Props) {
  const h1 = useRef<HTMLHeadingElement>(null);
  const played = useRef(false);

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
        calls.push(gsap.to(spans, { opacity: 1, duration: 0.3, ease: "power1.out" }));
        return;
      }
      const n = spans.length;
      spans.forEach((s, i) => {
        let t = (n > 1 ? i / (n - 1) : 0) * INTRO.wave + Math.random() * INTRO.jitter;
        s.style.fontFamily = cutFamily(6);
        calls.push(gsap.to(s, { opacity: 1, duration: INTRO.fade, delay: t, ease: "power2.out" }));
        for (const next of [cutFamily(4), ""]) {
          t += INTRO.step * (1 + (Math.random() * 2 - 1) * INTRO.vari);
          calls.push(gsap.delayedCall(t, () => (s.style.fontFamily = next)));
        }
      });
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
    };
  }, [skipIntro]);

  // Degrade near the cursor (desktop, motion allowed).
  useEffect(() => {
    const el = h1.current;
    if (!el || !isFinePointerDesktop() || prefersReducedMotion()) return;
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>(".hero-letter"));
    const levels = spans.map(() => 0);
    const cuts = spans.map(() => 0);
    let rects: DOMRect[] = [];
    const measure = () => (rects = spans.map((s) => s.getBoundingClientRect()));
    const target = { x: -9999, y: -9999 };
    const eased = { x: -9999, y: -9999, started: false };
    let lastX = 0;
    let lastY = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!eased.started) Object.assign(eased, { x: target.x, y: target.y, started: true });
    };
    const tick = (_t: number, deltaMs: number) => {
      if (!played.current || el.offsetParent === null) return;
      const dt = Math.min(deltaMs, 50) / 1000;
      const k = 1 - Math.exp(-DEGRADE.ease * dt);
      eased.x += (target.x - eased.x) * k;
      eased.y += (target.y - eased.y) * k;
      const speed = dt ? Math.hypot(eased.x - lastX, eased.y - lastY) / dt : 0;
      lastX = eased.x;
      lastY = eased.y;
      const boost = Math.min(1, speed / 1500) * DEGRADE.vboost;
      if (!rects.length) measure();
      spans.forEach((s, i) => {
        const r = rects[i];
        const dx = Math.max(r.left - eased.x, 0, eased.x - r.right);
        const dy = Math.max(r.top - eased.y, 0, eased.y - r.bottom);
        const inf = influence(Math.hypot(dx, dy), DEGRADE.radius, boost);
        levels[i] = Math.max(levels[i] - dt / DEGRADE.heal, inf);
        const cut = levelToCut(levels[i]);
        if (cut !== cuts[i] && !s.style.fontFamily.includes("100")) {
          cuts[i] = cut;
          s.style.fontFamily = cut ? cutFamily(DEGRADE_CUTS[cut]) : "";
        }
      });
    };

    // Widths are locked in em, so a resize only needs fresh letter positions.
    const onResize = measure;
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", measure, { passive: true });
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", measure);
    };
  }, []);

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
