"use client";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Project } from "@/content/types";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";
import { themeVars } from "@/lib/projectTheme";
import { brush, dissolve, dither, ditherPalette } from "@/lib/work/dither";

/** Size of one dither dot, in CSS px. */
const DOT_PX = 2;
/** The dithered area reaches this far from the cursor, and takes this long to dissolve behind it. */
const BRUSH_PX = 48;
const TRAIL_MS = 500;

/** Tail and head of the arrow after the name. The head turns around their joint, which is at 0,0. */
const TAIL = "M0 -7.5H-76V7.5H0";
const HEAD = "M-5.3 -5.3L22.4 -33H-2V-48H48V2H33V-22.4L5.3 5.3A7.5 7.5 0 0 1 -5.3 -5.3Z";

function Arrow() {
  return (
    <svg className="next-arrow" viewBox="-76 -48 124 96">
      {/* The lines first, the fill over them: that hides the lines where tail and head overlap. */}
      <g className="next-arrow-line">
        <path d={TAIL} />
        <path d={HEAD} className="next-arrow-head" />
      </g>
      <path d={TAIL} />
      <path d={HEAD} className="next-arrow-head" />
    </svg>
  );
}

/**
 * The name and its arrow twice, solid over dashed outline, as SVG since only SVG strokes can be
 * dashed. One moving edge (CSS clip-path) hides the solid copy and uncovers the outline. The
 * invisible HTML copy gives the link its size.
 */
function NextName({ name }: { name: string }) {
  return (
    <span className="next-name" aria-hidden>
      <span className="next-name-size">{name}</span>
      {["next-name-outline", "next-name-solid"].map((layer) => (
        <span key={layer} className={`next-name-layer ${layer}`}>
          <svg className="next-name-text">
            <text>{name}</text>
          </svg>
          <Arrow />
        </span>
      ))}
    </span>
  );
}

/**
 * Cover that turns into fine dots in four of the project's colours around the cursor. The canvas
 * over it holds the whole cover as dots, and only those near the cursor's recent path are shown.
 */
function NextImage({ project }: { project: Project }) {
  const { cover, workTheme } = project;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !box || !ctx) return;
    let dots: ImageData | null = null;
    let strength = new Float32Array(0);
    let from: { x: number; y: number } | null = null;
    let to: { x: number; y: number } | null = null;

    const makeDots = () => {
      const img = box.querySelector("img");
      if (!img?.complete || !img.naturalWidth) return null;
      const w = (canvas.width = Math.ceil(canvas.clientWidth / DOT_PX));
      const h = (canvas.height = Math.ceil(canvas.clientHeight / DOT_PX));
      ctx.imageSmoothingQuality = "high";
      // Same crop as object-fit: cover.
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const [iw, ih] = [img.naturalWidth * scale, img.naturalHeight * scale];
      ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
      const data = ctx.getImageData(0, 0, w, h);
      dither(data.data, w, ditherPalette(workTheme));
      ctx.clearRect(0, 0, w, h);
      if (strength.length !== w * h) strength = new Float32Array(w * h);
      return data;
    };

    const tick = (_time: number, delta: number) => {
      if (!dots) return;
      const fade = prefersReducedMotion() ? 1 : delta / TRAIL_MS;
      strength.forEach((s, i) => (strength[i] = Math.max(0, s - fade)));
      if (to) brush(strength, dots.width, from ?? to, to, BRUSH_PX / DOT_PX);
      from = to;
      dissolve(dots.data, dots.width, strength);
      ctx.putImageData(dots, 0, 0);
      if (!to && strength.every((s) => s === 0)) gsap.ticker.remove(tick);
    };

    const move = (e: PointerEvent) => {
      if (!isFinePointerDesktop()) return;
      // Made anew on every visit, since the window or the loaded image size may have changed.
      if (!to || !dots) dots = makeDots();
      const r = canvas.getBoundingClientRect();
      to = { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
      gsap.ticker.add(tick);
    };
    const leave = () => (to = null);

    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      gsap.ticker.remove(tick);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [workTheme]);

  return (
    <div className="next-image">
      <Image src={cover.src} alt={cover.alt} fill sizes="(max-width: 767px) 90vw, 35vw" />
      <canvas ref={canvasRef} aria-hidden />
    </div>
  );
}

/** Half-screen footer that the tiles above uncover like a curtain. Leads to the next project. */
export function NextFooter({ project }: { project: Project }) {
  const ref = useRef<HTMLElement>(null);

  // Touch screens have no hover: there the name fills in once, when most of the footer shows.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const trigger = ScrollTrigger.create({
      trigger: el.previousElementSibling,
      start: "bottom 65%",
      once: true,
      onEnter: () => (el.dataset.shown = "1"),
    });
    return () => trigger.kill();
  }, []);

  // --lift goes from 0 to 1 while the footer is uncovered; the CSS turns it into depth. Left unset
  // with reduced motion (and without JS), which leaves both layers flat.
  useEffect(() => {
    const wrap = ref.current?.parentElement;
    if (!wrap || prefersReducedMotion()) return;
    const lift = (self: ScrollTrigger) => wrap.style.setProperty("--lift", `${self.progress}`);
    const flatten = () => wrap.style.removeProperty("--lift");
    // The tiles inside measure their own scroll positions, which has to happen unscaled.
    ScrollTrigger.addEventListener("refreshInit", flatten);
    const trigger = ScrollTrigger.create({
      trigger: wrap,
      start: "bottom bottom+=50%",
      end: "bottom bottom",
      onUpdate: lift,
      onRefresh: lift,
    });
    lift(trigger);
    return () => {
      ScrollTrigger.removeEventListener("refreshInit", flatten);
      trigger.kill();
      flatten();
    };
  }, []);

  const { bg, fg } = project.workTheme;
  return (
    <footer ref={ref} className="next-footer" style={themeVars(bg, fg) as CSSProperties}>
      <div className="next-inner">
        <NextImage project={project} />
        <Link
          href={`/work/${project.slug}`}
          className="next-name-link"
          aria-label={`Next project: ${project.title}`}
          data-cursor="view"
          onClick={() => posthog.capture("project_opened", { project_slug: project.slug, source: "next_footer" })}
        >
          <NextName name={project.title} />
        </Link>
      </div>
    </footer>
  );
}
