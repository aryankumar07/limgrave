"use client";
import posthog from "posthog-js";
import { useEffect, useRef } from "react";
import { RoughText } from "@/components/home/RoughText";
import type { Site } from "@/content/types";
import { gsap } from "@/lib/gsap";
import { flight, flightSpan, pickLetters, type Place } from "@/lib/info/letters";
import { prefersReducedMotion } from "@/lib/media";
import { progressOf } from "./progress";

/** Size of the list, relative to the description. */
const SCALE = 2.5;
/** How long letters take to catch up with a scroll that began during the entry animation. */
const CATCH_UP_S = 0.8;
/** Name of the CSS highlight that hides letters of the description (see globals.css). */
const GONE = "flown-letters";

/** A letter of the list. Without a twin in the description (`from`) it only fades in. */
type Letter = { el: HTMLElement; to: Place; from?: Place; twin?: Range; span: [number, number] };

const clamp = gsap.utils.clamp(0, 1);

/**
 * The second screen of /information. Its letters are the links' real text, but they start on top of
 * the same letters in the description, which are hidden from then on: it looks like they move here.
 */
export function SocialLinks({ links }: { links: Site["socials"] }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = root.current;
    const page = nav?.previousElementSibling as HTMLElement | null;
    if (!nav || !page) return;
    const els = [...nav.querySelectorAll<HTMLElement>(".rough-letter")];

    // Browsers without CSS highlights can't hide the twins.
    if (prefersReducedMotion() || !("highlights" in CSS)) return fadeIn(nav, els);

    const gone = new Highlight();
    CSS.highlights.set(GONE, gone);
    let letters: Letter[] = [];
    /** 0 while the entry animation holds the letters back, then 1. */
    const follow = { k: 0 };

    const progress = () => progressOf(nav);

    const draw = () => {
      const p = progress() * follow.k;
      letters.forEach(({ el, from, to, twin, span: [start, end] }, i) => {
        const t = clamp((p - start) / (end - start));
        if (!from || !twin) {
          el.style.opacity = `${t}`;
          return;
        }
        el.style.opacity = t > 0 ? "1" : "0";
        if (t > 0) gone.add(twin);
        else gone.delete(twin);
        const at = flight(from, to, t, i % 2 ? 1 : -1);
        el.style.transform =
          t < 1 ? `translate(${at.x - to.x}px, ${at.y - to.y}px) rotate(${at.tilt}deg) scale(${at.scale})` : "";
      });
      nav.toggleAttribute("data-formed", letters.every((l) => p >= l.span[1]));
    };

    const update = () => {
      const size = parseFloat(getComputedStyle(page).fontSize);
      nav.style.fontSize = `${size * SCALE}px`;
      gone.clear();
      letters = measure(nav, page, els, size);
      if (!follow.k && progress() > 0.5) follow.k = 1;
      else if (!follow.k && page.dataset.entered !== undefined) {
        gsap.to(follow, { k: 1, duration: progress() ? CATCH_UP_S : 0, ease: "power2.out", onUpdate: draw });
      }
      draw();
    };

    if (page.dataset.laid !== undefined) update();
    page.addEventListener("flow:change", update);
    window.addEventListener("scroll", draw, { passive: true });
    return () => {
      page.removeEventListener("flow:change", update);
      window.removeEventListener("scroll", draw);
      gsap.killTweensOf(follow);
      CSS.highlights.delete(GONE);
      reset(nav, els);
    };
  }, [links]);

  return (
    <nav ref={root} className="social-links" aria-label="Social links">
      <p className="social-title">Follow me at</p>
      {links.map(({ label, href }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          data-cursor="link"
          onClick={() => posthog.capture("social_link_clicked", { network: label })}
        >
          {/* The description has no brackets to take, so these only fade in. */}
          <RoughText text={`{ ${label} }`} />
        </a>
      ))}
    </nav>
  );
}

function reset(nav: HTMLElement, els: HTMLElement[]) {
  nav.removeAttribute("data-formed");
  els.forEach((el) => {
    el.style.opacity = "";
    el.style.transform = "";
  });
}

/** Finds a twin for every letter of the list and measures both, in px of the current scroll position. */
function measure(nav: HTMLElement, page: HTMLElement, els: HTMLElement[], size: number): Letter[] {
  els.forEach((el) => (el.style.transform = ""));
  const screen = window.innerHeight;
  // The description's last screen; the header covers its first few px.
  const top = nav.getBoundingClientRect().top - screen;
  const headerH = parseFloat(getComputedStyle(nav).getPropertyValue("--header-h"));
  const texts = [...page.querySelectorAll<HTMLElement>(".flow-word")]
    .filter((word) => !word.closest("a, em") && !word.querySelector(".flow-tail"))
    .filter((word) => word.getBoundingClientRect().top >= top + headerH)
    .map((word) => word.firstElementChild!.firstChild as Text);
  const picks = pickLetters(
    texts.map((text) => text.data),
    els.map((el) => el.textContent).join(""),
  );
  return els.map((el, i) => {
    const box = el.getBoundingClientRect();
    const to = { x: box.left + box.width / 2, y: box.top + box.height / 2, size: size * SCALE };
    const pick = picks[i];
    if (!pick) return { el, to, span: flightSpan(0.5) };
    const twin = new Range();
    twin.setStart(texts[pick.word], pick.index);
    twin.setEnd(texts[pick.word], pick.index + 1);
    const rect = twin.getBoundingClientRect();
    // From its left edge: kerning can make the letter's box in the text narrower than on its own.
    const from = { x: rect.left + box.width / SCALE / 2, y: rect.top + rect.height / 2, size };
    return { el, to, from, twin, span: flightSpan(clamp((from.y - top) / screen)) };
  });
}

/** Without the flight: the description keeps its letters, and the list fades in once it is on screen. */
function fadeIn(nav: HTMLElement, els: HTMLElement[]): () => void {
  const seen = new IntersectionObserver(
    (entries) => {
      // Several can come at once while the page is busy.
      if (!entries.some((entry) => entry.isIntersecting)) return;
      seen.disconnect();
      nav.setAttribute("data-formed", "");
      gsap.to(els, { opacity: 1, duration: 0.6 });
    },
    { threshold: 0.3 },
  );
  seen.observe(nav);
  return () => {
    seen.disconnect();
    gsap.killTweensOf(els);
    reset(nav, els);
  };
}
