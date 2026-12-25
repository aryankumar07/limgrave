"use client";
import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { onIntroDone } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/media";

/** Seconds a slab takes to cover its line, and again to leave it. */
const WIPE_S = 0.67;
/** Seconds between one line's start and the next. */
const STAGGER_S = 0.2;
/** When the title's arrow slides in: as the slab leaves the end of the title. */
const ARROW_AT_S = 1.7 * WIPE_S;

/** Ids of the texts whose reveal has started since the page was loaded: it never plays twice. */
const played = new Set<string>();

/** Lines of text, each with its own slab. Goes inside <SlabText>. */
export function SlabLines({ lines }: { lines: string[] }) {
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 ? " " : null}
      <span className="slab-line">
        <span className="slab-text">{line}</span>
        <span className="slab" aria-hidden />
      </span>
    </Fragment>
  ));
}

type Props = {
  id: string;
  /** Wait until the surrounding .work-tile has scrolled well into view. */
  onScroll?: boolean;
  className: string;
  children: ReactNode;
};

/**
 * Reveals the <SlabLines> inside it. A slab of the accent colour grows over each line from the
 * left, then exits to the right and leaves the text behind. An arrow after the title (.work-link)
 * slides in last. Hidden start state: html[data-js] .slab-text and .work-link svg.
 */
export function SlabText({ id, onScroll = false, className, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // Layout effect: on a return visit the text must be visible before the first paint.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const texts = el.querySelectorAll(".slab-text");
    const slabs = el.querySelectorAll(".slab");
    const arrow = el.querySelector(".work-link svg");
    if (played.has(id)) {
      gsap.set(texts, { opacity: 1 });
      gsap.set(slabs, { scaleX: 0 });
      if (arrow) gsap.set(arrow, { opacity: 1 });
      return;
    }
    let tl: gsap.core.Timeline | null = null;
    let trigger: ScrollTrigger | null = null;
    const play = () => {
      // Counted from the first frame, so Strict Mode's cancelled first run doesn't use it up.
      tl = gsap.timeline({ delay: onScroll ? 0 : 0.3, onStart: () => void played.add(id) });
      if (prefersReducedMotion()) {
        tl.to(arrow ? [...texts, arrow] : texts, { opacity: 1, duration: 0.6 });
        return;
      }
      if (arrow) {
        tl.fromTo(
          arrow,
          { opacity: 0, xPercent: -100, yPercent: 100 },
          { opacity: 1, xPercent: 0, yPercent: 0, duration: 0.8, ease: "power3.out" },
          ARROW_AT_S,
        );
      }
      slabs.forEach((slab, i) => {
        const start = i * STAGGER_S;
        const covered = start + WIPE_S;
        tl!
          .fromTo(
            slab,
            { scaleX: 0, transformOrigin: "0% 50%" },
            { scaleX: 1, duration: WIPE_S, ease: "power3.inOut" },
            start,
          )
          .set(texts[i], { opacity: 1 }, covered)
          .set(slab, { transformOrigin: "100% 50%" }, covered)
          .to(slab, { scaleX: 0, duration: WIPE_S, ease: "power3.inOut" }, covered);
      });
    };
    const off = onIntroDone(() => {
      if (!onScroll) return play();
      // The tile, not the text: the text is sticky, and can't be measured while it is pinned.
      trigger = ScrollTrigger.create({ trigger: el.closest(".work-tile"), start: "top 60%", once: true, onEnter: play });
    });
    return () => {
      off();
      trigger?.kill();
      tl?.kill();
    };
  }, [id, onScroll]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
