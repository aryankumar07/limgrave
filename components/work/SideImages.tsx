"use client";
import Image from "next/image";
import { useEffect, useRef, type CSSProperties } from "react";
import type { Img } from "@/content/types";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/media";
import { driftRange, fitSlot, MAX_WIDTH_SVH, SECTION_SVH, SLOTS } from "@/lib/work/slots";

/**
 * Small images down both sides of the section. They rise with the page by themselves; the tween
 * only makes each one a little faster or slower, so without JS they still scroll past.
 */
export function SideImages({ images }: { images: Img[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      el.querySelectorAll<HTMLElement>(".side-image").forEach((item, i) => {
        const range = () =>
          driftRange(item.offsetTop + item.offsetHeight / 2, window.innerHeight, el.offsetHeight, SLOTS[i].speed);
        gsap.fromTo(
          item,
          { y: () => range()[0] },
          {
            y: () => range()[1],
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              invalidateOnRefresh: true,
            },
          },
        );
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} className="side-images">
      {images.map((img, i) => {
        const { side, ratio, top } = SLOTS[i];
        const { inset, width, maxWidth } = fitSlot(SLOTS[i], img.h / img.w);
        // The last one is placed by its bottom edge, so it leaves just as section two arrives even
        // where images are smaller than the cap.
        const last = i === SLOTS.length - 1;
        const style = {
          [last ? "bottom" : "top"]: `${last ? SECTION_SVH - top - MAX_WIDTH_SVH * ratio : top}svh`,
          [side]: `${inset}vw`,
          aspectRatio: img.w / img.h,
          "--w": width,
          "--max-w": `${maxWidth}svh`,
        } as CSSProperties;
        return (
          <div key={img.src} className="side-image" style={style}>
            <Image src={img.src} alt={img.alt} fill sizes={`(max-width: 767px) ${Math.ceil(width * 1.8)}vw, ${Math.ceil(width)}vw`} />
          </div>
        );
      })}
    </div>
  );
}
