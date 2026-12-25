"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Img } from "@/content/types";
import { ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/media";

/** Growth starts once the tile's top is this far (in screens) above the bottom, so the corner is in view. */
const LEAD = 0.15;

/**
 * Image that grows from nothing, out of its half's outer top corner, as the tile scrolls by. Guide
 * lines run along its edges, and its size in pixels follows the moving corner. This only sets --s
 * (0 to 1) and the numbers; the CSS does the rest and defaults to full size (no JS, less motion).
 */
export function GrowImage({ img }: { img: Img }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cell = ref.current;
    const frame = cell?.querySelector<HTMLElement>(".work-tile-frame");
    const x = cell?.querySelector<HTMLElement>(".work-tile-x");
    const y = cell?.querySelector<HTMLElement>(".work-tile-y");
    if (!cell || !frame || !x || !y || prefersReducedMotion()) return;
    const draw = (s: number) => {
      cell.style.setProperty("--s", `${s}`);
      x.textContent = `X: ${Math.round(frame.clientWidth * s)}`;
      y.textContent = `Y: ${Math.round(frame.clientHeight * s)}`;
    };
    // On phones the text is pinned over the bottom of the screen: measure from its top edge.
    const covered = () => (cell.parentElement?.offsetHeight ?? 0) - cell.offsetHeight;
    const trigger = ScrollTrigger.create({
      trigger: cell,
      start: () => `top bottom-=${covered() + window.innerHeight * LEAD}`,
      end: () => `bottom bottom-=${covered()}`,
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => draw(self.progress),
    });
    draw(trigger.progress);
    return () => trigger.kill();
  }, []);

  return (
    <div ref={ref} className="work-tile-image">
      <div className="work-tile-frame">
        <div className="work-tile-photo">
          <Image src={img.src} alt={img.alt} fill sizes="(max-width: 767px) 100vw, 50vw" />
        </div>
        <div className="work-tile-corner tabular" aria-hidden>
          <span className="work-tile-x" />
          <span className="work-tile-y" />
        </div>
      </div>
    </div>
  );
}
