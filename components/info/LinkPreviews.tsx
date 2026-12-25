"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Img } from "@/content/types";
import { gsap } from "@/lib/gsap";
import { isFinePointerDesktop, prefersReducedMotion } from "@/lib/media";

/** Width of a cover, and its distance from the cursor and the screen's edges, in px. */
const WIDTH = 280;
const GAP = 28;
const EDGE = 12;

/** Covers of the projects linked in the description. Each one follows the cursor over its link. */
export function LinkPreviews({ previews }: { previews: { href: string; cover: Img }[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = root.current;
    const page = box?.parentElement?.querySelector(".flow-page");
    if (!box || !page) return;
    const off = new AbortController();
    const { signal } = off;
    const figures = [...box.children] as HTMLElement[];

    figures.forEach((figure, i) => {
      const options = { duration: prefersReducedMotion() ? 0 : 0.5, ease: "power3.out" };
      const xTo = gsap.quickTo(figure, "x", options);
      const yTo = gsap.quickTo(figure, "y", options);
      const place = (e: PointerEvent) => {
        const right = e.clientX + GAP;
        const x = right + WIDTH + EDGE <= window.innerWidth ? right : e.clientX - GAP - WIDTH;
        const h = figure.offsetHeight;
        const y = gsap.utils.clamp(EDGE, Math.max(EDGE, window.innerHeight - h - EDGE), e.clientY - h / 2);
        return [x, y];
      };
      page.querySelectorAll<HTMLElement>(`a[href="${previews[i].href}"]`).forEach((link) => {
        link.addEventListener(
          "pointerenter",
          (e) => {
            if (!isFinePointerDesktop()) return;
            const [x, y] = place(e);
            // Starts at the cursor instead of flying in from its last place.
            xTo(x, x);
            yTo(y, y);
            figure.dataset.shown = "";
          },
          { signal },
        );
        link.addEventListener(
          "pointermove",
          (e) => {
            const [x, y] = place(e);
            xTo(x);
            yTo(y);
          },
          { signal },
        );
        link.addEventListener("pointerleave", () => delete figure.dataset.shown, { signal });
      });
    });

    return () => {
      off.abort();
      figures.forEach((figure) => {
        gsap.killTweensOf(figure);
        delete figure.dataset.shown;
      });
    };
  }, [previews]);

  return (
    <div ref={root} className="link-previews" aria-hidden>
      {previews.map(({ href, cover }) => (
        <div key={href} className="link-preview">
          <Image src={cover.src} alt="" width={WIDTH} height={Math.round((WIDTH * cover.h) / cover.w)} />
        </div>
      ))}
    </div>
  );
}
