"use client";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";
import type { RichText, Site } from "@/content/types";
import { gsap } from "@/lib/gsap";
import {
  fit,
  flow,
  outlineFromAlpha,
  photoBox,
  tokenize,
  type Measured,
  type Page,
  type Point,
  type Span,
} from "@/lib/info/flow";
import { hyphenPoints } from "@/lib/info/hyphen";
import { onIntroDone } from "@/lib/intro";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";
import { createDepthPhoto } from "./depthPhoto";

const MARGIN = 24;
/** Space between the header's bottom edge and the first line. */
const TOP_GAP = 8;
const PHONE_BELOW = 768;
const PHONE_TYPE = { size: 20, lead: 1.25 };
/** Largest shifts of the photo in px; the text keeps wider gaps (PAD, PAD_ABOVE in lib/info/flow.ts). */
const MAX_SHIFT = { x: 7, y: 2 };
/** Width the photo is scaled down to for reading its outline; averages its edge dots into greys. */
const OUTLINE_W = 400;

type Word = { el: HTMLElement; text: string; glue: boolean; points: number[] };

const readWord = (el: HTMLElement): Word => {
  const text = el.textContent.trim();
  return { el, text, glue: el.dataset.glue !== undefined, points: hyphenPoints(text) };
};

/** The first part of a word split at `point`, with a hyphen unless it already ends in one. */
const headOf = (text: string, point: number) => ({ head: text.slice(0, point), hyphen: text[point - 1] !== "-" });

/** Width of every word and its possible parts in em, plus that of a space. */
function measure(words: Word[]): { tokens: Measured[]; space: number } {
  const ctx = document.createElement("canvas").getContext("2d")!;
  const measureIn = (el: HTMLElement) => {
    const { fontStyle, fontWeight, fontFamily } = getComputedStyle(el);
    ctx.font = `${fontStyle} ${fontWeight} 100px ${fontFamily}`;
    return (text: string) => ctx.measureText(text).width / 100;
  };
  const tokens = words.map(({ el, text, glue, points }) => {
    const width = measureIn(el);
    const breaks = points.map((point) => {
      const { head, hyphen } = headOf(text, point);
      return { head: width(hyphen ? `${head}-` : head), tail: width(text.slice(point)) };
    });
    return { width: width(text), glue, breaks };
  });
  return { tokens, space: measureIn(words[0].el)(" ") };
}

/** Shows a word whole, or split at `point` with its rest at an offset from its start. */
function setSplit({ el, text }: Word, point?: number, offset?: Point) {
  const first = el.firstElementChild as HTMLElement;
  el.querySelector(".flow-tail")?.remove();
  delete first.dataset.hyphen;
  if (point === undefined || !offset) {
    first.textContent = text;
    return;
  }
  const { head, hyphen } = headOf(text, point);
  first.textContent = head;
  if (hyphen) first.dataset.hyphen = "";
  const tail = document.createElement("span");
  tail.className = "flow-tail";
  tail.textContent = text.slice(point);
  Object.assign(tail.style, { left: `${offset.x}px`, top: `${offset.y}px` });
  first.after(tail);
}

function readOutline(img: HTMLImageElement): Span[][] {
  if (!img.naturalWidth) return [];
  const w = OUTLINE_W;
  const h = Math.round((w * img.naturalHeight) / img.naturalWidth);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  return outlineFromAlpha(ctx.getImageData(0, 0, w, h).data, w, h);
}

type Props = { paragraphs: RichText[]; photo: Site["cutout"] };

/**
 * One screen of text wrapped around a cutout photo. The words are real text in reading order; this
 * component only gives each one a position (left/top). The entry animation touches nothing but
 * scale and opacity, so laying out again on resize never disturbs it. SocialLinks takes letters from
 * the text: a `flow:change` event tells it about each new layout and the end of the entry
 * (`data-entered`).
 */
export function FlowPage({ paragraphs, photo }: Props) {
  const root = useRef<HTMLElement>(null);
  const figure = useRef<HTMLElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const main = root.current;
    const fig = figure.current;
    const img = image.current;
    const glCanvas = canvas.current;
    if (!main || !fig || !img || !glCanvas) return;
    const words = [...main.querySelectorAll<HTMLElement>(".flow-word")].map(readWord);
    const cleanups: (() => void)[] = [];
    let cancelled = false;

    const start = () => {
      const { tokens, space } = measure(words);
      const outline = readOutline(img);
      fig.hidden = !outline.length;
      const headerH = parseFloat(getComputedStyle(main).getPropertyValue("--header-h"));

      const layout = () => {
        const view = { w: main.clientWidth, h: window.innerHeight };
        const phone = view.w < PHONE_BELOW;
        const top = headerH + TOP_GAP;
        const box = photoBox(view, photo.h / photo.w, top, phone);
        const page: Page = { area: [MARGIN, view.w - MARGIN], top, outline, box, space };
        const { size, lead } = phone ? PHONE_TYPE : fit(tokens, page, view.h - MARGIN / 2);
        const { at, bottom } = flow(tokens, size, lead, page);
        const end = bottom > view.h - MARGIN / 2 ? bottom + MARGIN : view.h;
        main.dataset.laid = "";
        main.style.fontSize = `${size}px`;
        main.style.lineHeight = `${lead}`;
        // Taller than the screen on phones, or when a long text has hit the smallest size.
        main.style.height = `${Math.max(view.h, end, box.y + box.h)}px`;
        Object.assign(fig.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
        words.forEach((word, i) => {
          const { x, y, cut, tail } = at[i];
          word.el.style.left = `${x}px`;
          word.el.style.top = `${y}px`;
          if (cut === undefined || !tail) setSplit(word);
          else setSplit(word, word.points[cut], { x: tail.x - x, y: tail.y - y });
        });
        main.dispatchEvent(new Event("flow:change"));
      };
      layout();
      window.addEventListener("resize", layout);
      cleanups.push(() => window.removeEventListener("resize", layout));

      const entered = () => {
        main.dataset.entered = "";
        main.dispatchEvent(new Event("flow:change"));
      };
      cleanups.push(onIntroDone(() => cleanups.push(enter(fig, words, entered))));
    };

    const startDepth = async () => {
      if (!isFinePointerDesktop() || prefersReducedMotion()) return;
      const depth = new window.Image();
      depth.src = photo.depth;
      await Promise.all([depth.decode(), img.decode()]);
      if (!cancelled) cleanups.push(followPointer(fig, glCanvas, img, depth));
    };

    // Every font in the text (regular, links, key words), since the layout measures them all.
    const fonts = [main, ...main.querySelectorAll("a, em")].map((el) => {
      const { fontStyle, fontFamily } = getComputedStyle(el);
      return `${fontStyle} 400 100px ${fontFamily}`;
    });
    Promise.allSettled([...[...new Set(fonts)].map((font) => document.fonts.load(font)), img.decode()]).then(() => {
      if (!cancelled) start();
    });
    // Without the depth map the plain photo stays.
    startDepth().catch(() => {});

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
      delete main.dataset.entered;
    };
  }, [paragraphs, photo]);

  return (
    <main ref={root} className="flow-page">
      <h1 className="sr-only">Information</h1>
      <figure ref={figure} className="flow-photo">
        <Image ref={image} src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} unoptimized preload />
        <canvas ref={canvas} aria-hidden />
      </figure>
      {paragraphs.map((text, i) => (
        <Paragraph key={i} text={text} />
      ))}
    </main>
  );
}

/** One span per word; a word keeps its trailing space, so copied text reads normally. */
function Paragraph({ text }: { text: RichText }) {
  const tokens = tokenize(text);
  return (
    <p>
      {text.map((item, part) => {
        const words = tokens.map((t, i) =>
          t.part === part ? (
            <span key={i} className="flow-word" data-glue={t.glue ? "" : undefined}>
              <span>{t.text}</span>
              {tokens[i + 1]?.glue ? "" : " "}
            </span>
          ) : null,
        );
        if (typeof item === "string") return words;
        if (!item.href) {
          return (
            <em key={part} className="key-word">
              {words}
            </em>
          );
        }
        const slug = item.href.startsWith("/work/") ? item.href.slice("/work/".length) : undefined;
        return item.href.startsWith("/") ? (
          <Link
            key={part}
            href={item.href}
            className="inline-link"
            data-cursor="link"
            onClick={() => {
              if (slug) posthog.capture("project_opened", { project_slug: slug, source: "information_bio" });
            }}
          >
            {words}
          </Link>
        ) : (
          <a key={part} href={item.href} target="_blank" rel="noreferrer" className="inline-link" data-cursor="link">
            {words}
          </a>
        );
      })}
    </p>
  );
}

/** The photo fades in, then every word grows or shrinks to its size, at random. About 2.5 s. */
function enter(fig: HTMLElement, words: Word[], onComplete: () => void): () => void {
  const tl = gsap.timeline({ onComplete });
  if (prefersReducedMotion()) {
    tl.fromTo([fig, ...words.map((w) => w.el)], { opacity: 0 }, { opacity: 1, duration: 0.6 });
  } else {
    tl.fromTo(fig, { opacity: 0 }, { opacity: 1, duration: 0.6, ease: "power2.out" });
    let scale = 1;
    let duration = 1;
    let at = 0;
    words.forEach(({ el, glue }) => {
      // Punctuation after a link moves with the word it belongs to.
      if (!glue) {
        scale = gsap.utils.random(0.2, 2.5);
        duration = gsap.utils.random(0.6, 1.4);
        at = gsap.utils.random(0.5, 1.1);
      }
      tl.fromTo(
        el,
        { opacity: 0, scale },
        { opacity: 1, scale: 1, duration, ease: "power3.inOut", clearProps: "transform" },
        at,
      );
    });
  }
  // Back to the hidden start state, so the next visit plays it again.
  return () => void tl.revert();
}

/** Shifts the photo with the pointer; draws only while it is catching up. */
function followPointer(
  fig: HTMLElement,
  canvas: HTMLCanvasElement,
  color: HTMLImageElement,
  depth: HTMLImageElement,
): () => void {
  const photo = createDepthPhoto(canvas, color, depth);
  if (!photo) return () => {};
  const now = { x: 0, y: 0 };
  const goal = { x: 0, y: 0 };

  const tick = (_time: number, deltaMs: number) => {
    const k = 1 - Math.exp(-deltaMs / 160);
    now.x += (goal.x - now.x) * k;
    now.y += (goal.y - now.y) * k;
    photo.draw(now.x, now.y);
    if (Math.hypot(goal.x - now.x, goal.y - now.y) < 0.02) gsap.ticker.remove(tick);
  };
  const onMove = (e: PointerEvent) => {
    // Like looking around the scene: near parts move against the pointer.
    goal.x = -(e.clientX / window.innerWidth - 0.5) * 2 * MAX_SHIFT.x;
    goal.y = -(e.clientY / window.innerHeight - 0.5) * 2 * MAX_SHIFT.y;
    gsap.ticker.add(tick);
  };
  const stop = () => {
    gsap.ticker.remove(tick);
    window.removeEventListener("pointermove", onMove);
    delete fig.dataset.depth;
  };

  const resize = new ResizeObserver(() => photo.draw(now.x, now.y));
  resize.observe(canvas);
  photo.draw(0, 0);
  fig.dataset.depth = "";
  window.addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("webglcontextlost", stop);
  return () => {
    stop();
    resize.disconnect();
    canvas.removeEventListener("webglcontextlost", stop);
    photo.destroy();
  };
}
