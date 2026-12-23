"use client";
import { useEffect } from "react";
import { CUTS, cutFamily, snapSchedule, spacingToWidth } from "@/lib/cuts";
import { prefersReducedMotion } from "@/lib/media";

const TARGETS = ".u-link, .inline-link, .next-link";

const linkOf = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>(TARGETS);
const textOf = (link: HTMLElement) => link.querySelector<HTMLElement>(".next-title") ?? link;
const faceOf = (cs: CSSStyleDeclaration) => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize}`;
const loadCuts = (face: string) =>
  Promise.all(CUTS.map((_, c) => document.fonts.load(`${face} ${cutFamily(c)}`))).catch(() => {});

/**
 * Text links and buttons snap to the roughest Redaction cut when pressed and heal back, like the
 * Contact link (which runs its own version around its "Copied" label and opts out with
 * `data-own-cuts`). Starting on press shows more of it before a page change; a button whose label
 * changes on click waits for the click with `data-cuts-on-click`. The listeners are on the
 * document, so the links can stay server components.
 */
export function ClickCuts() {
  useEffect(() => {
    const running = new Map<HTMLElement, number[]>();
    const ctx = document.createElement("canvas").getContext("2d");
    let disposed = false;

    const reset = (el: HTMLElement) => {
      el.style.fontFamily = "";
      el.style.letterSpacing = "";
      running.delete(el);
    };

    const play = async (el: HTMLElement) => {
      const timers: number[] = [];
      running.set(el, timers);
      const cs = getComputedStyle(el);
      const face = faceOf(cs);
      await loadCuts(face);
      if (disposed) return;

      // Read after the click has rendered: the theme toggle changes its own label.
      const raw = el.textContent ?? "";
      const text = cs.textTransform === "uppercase" ? raw.toUpperCase() : raw;
      const base = parseFloat(cs.letterSpacing) || 0;
      const width = (c: number) => {
        if (!ctx) return 0;
        ctx.font = `${face} ${cutFamily(c)}`;
        return ctx.measureText(text).width;
      };
      // The cuts differ in width: letter-spacing absorbs it so neighbouring text never moves.
      const spacing = CUTS.map((_, c) => spacingToWidth(width(0), width(c), text.length, base));

      for (const { cut, at } of snapSchedule()) {
        timers.push(
          window.setTimeout(() => {
            if (cut === 0) return reset(el);
            el.style.fontFamily = cutFamily(cut);
            el.style.letterSpacing = `${spacing[cut]}px`;
          }, at),
        );
      }
    };

    const start = (link: HTMLElement) => {
      if (link.hasAttribute("data-own-cuts") || prefersReducedMotion()) return;
      const el = textOf(link);
      if (!running.has(el)) void play(el);
    };

    // Fetch the cuts on hover, so the first press snaps without waiting for fonts.
    const onOver = (e: PointerEvent) => {
      const link = linkOf(e);
      if (link && !prefersReducedMotion()) void loadCuts(faceOf(getComputedStyle(textOf(link))));
    };
    const onDown = (e: PointerEvent) => {
      const link = linkOf(e);
      if (link && e.button === 0 && !link.hasAttribute("data-cuts-on-click")) start(link);
    };
    // Keyboard activation has no press: its click has detail 0.
    const onClick = (e: MouseEvent) => {
      const link = linkOf(e);
      if (link && (e.detail === 0 || link.hasAttribute("data-cuts-on-click"))) start(link);
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("click", onClick);
    return () => {
      disposed = true;
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("click", onClick);
      running.forEach((timers, el) => {
        timers.forEach((id) => window.clearTimeout(id));
        reset(el);
      });
    };
  }, []);

  return null;
}
