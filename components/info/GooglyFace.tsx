"use client";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { drop, eye, mouth, nearness, pupil, sweat, toPath, wobble, type Pt } from "@/lib/info/face";
import { prefersReducedMotion } from "@/lib/media";
import { progressOf } from "./progress";

const EYES: { at: Pt; r: number; pupil: number }[] = [
  { at: [118, 100], r: 74, pupil: 27 },
  { at: [286, 92], r: 84, pupil: 31 },
];
const MOUTH: { at: Pt; w: number } = { at: [202, 262], w: 270 };
/** Middle of the face; it looks there and rocks around it. */
const MIDDLE: Pt = [202, 170];
const WOBBLE = 3.5;
/** The lines are drawn anew this often. */
const REDRAW_S = 1 / 8;
/** Scroll progress between which the lines draw themselves. */
const DRAW_IN = [0.45, 0.9] as const;
const HOVERED = "a:hover, a:focus-visible";
/** From this close (px) the cursor makes it nervous: near the face, and near the header's Back link. */
const FACE_REACH = 120;
const BACK_REACH = 180;
/** It shuts its eyes while the cursor is this close to one of them, in the drawing's own units. */
const EYE_REACH = 35;
/** Where drops of sweat start (temples and brow) and how far they run. */
const SWEAT: { from: Pt; way: number }[] = [
  { from: [24, 6], way: 110 },
  { from: [194, -34], way: 60 },
  { from: [388, -8], way: 120 },
];
const DROP_R = 15;

const clamp = gsap.utils.clamp(0, 1);

/**
 * The left half of the second screen of /information: two eyes that follow the cursor and zigzag lips.
 * It laughs while one of the social links before it is hovered. The closer the cursor comes to it or to
 * the Back link, the more its lips wiggle. Near an eye it shuts both; near the Back link it sweats.
 */
export function GooglyFace() {
  const root = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = root.current;
    const section = svg?.parentElement;
    const nav = section?.previousElementSibling;
    if (!svg || !section || !nav) return;
    const still = prefersReducedMotion();
    const face = svg.querySelector("g")!;
    const lines = [...svg.querySelectorAll<SVGPathElement>("path:not(.googly-sweat)")];
    const drops = [...svg.querySelectorAll<SVGPathElement>(".googly-sweat")];
    const back = document.querySelector('.site-header a[href="/"]');
    const pupils = [...svg.querySelectorAll("circle")];
    let cursor: { x: number; y: number } | null = null;
    /** Where the eyes look, in the drawing's own units; trails the cursor a little. */
    const look: Pt = [...MIDDLE];
    let laugh = 0;
    let shut = 0;
    /** How nervous the cursor makes it near the face, and near the Back link. */
    let faceNerves = 0;
    let backNerves = 0;
    /** The lips' own clock, which runs faster with nerves. */
    let lipTime = 0;

    /** Quick to get nervous, slow to calm down. */
    const feel = (nerves: number, el: Element | null, reach: number, deltaMs: number) => {
      const fear = !still && cursor && el ? nearness([cursor.x, cursor.y], el.getBoundingClientRect(), reach) : 0;
      return nerves + (fear - nerves) * (1 - Math.exp(-deltaMs / (fear > nerves ? 150 : 600)));
    };

    /** The cursor in the drawing's own units. */
    const cursorAt = (): Pt | null => {
      if (!cursor) return null;
      const box = svg.getBoundingClientRect();
      const { width, height } = svg.viewBox.baseVal;
      // The drawing is centred in its box when that has another shape.
      const unit = Math.min(box.width / width, box.height / height);
      return [
        (cursor.x - box.left - box.width / 2) / unit + width / 2,
        (cursor.y - box.top - box.height / 2) / unit + height / 2,
      ];
    };

    const draw = (time: number, deltaMs: number) => {
      const at = cursorAt();
      const goal = nav.querySelector(HOVERED) ? 1 : 0;
      laugh = still ? goal : laugh + (goal - laugh) * (1 - Math.exp(-deltaMs / 90));
      const t = still ? 0 : time;
      const seed = Math.floor(t / REDRAW_S);
      const drawn = still ? 1 : clamp((progressOf(section) - DRAW_IN[0]) / (DRAW_IN[1] - DRAW_IN[0]));

      const close = at && EYES.some((e) => Math.hypot(at[0] - e.at[0], at[1] - e.at[1]) < e.r + EYE_REACH) ? 1 : 0;
      shut = still ? close : shut + (close - shut) * (1 - Math.exp(-deltaMs / 60));

      faceNerves = feel(faceNerves, svg, FACE_REACH, deltaMs);
      backNerves = feel(backNerves, back, BACK_REACH, deltaMs);
      // A laugh helps at once.
      const tense = Math.max(faceNerves, backNerves) * (1 - laugh);
      if (!still) lipTime += (deltaMs / 1000) * (1 + 4 * tense);

      const lips = mouth(MOUTH.at, MOUTH.w, laugh, lipTime, tense);
      const shapes = [...EYES.map(({ at, r }) => eye(at, r, laugh, shut)), lips];
      lines.forEach((line, i) => {
        line.setAttribute("d", toPath(wobble(shapes[i], WOBBLE, seed + i * 50)));
        line.style.strokeDasharray = drawn < 1 ? `${drawn} 1` : "";
        line.style.visibility = drawn ? "visible" : "hidden";
      });
      lines[2].style.fillOpacity = `${laugh}`;
      const wet = clamp((backNerves * (1 - laugh) - 0.25) / 0.4) * clamp((drawn - 0.7) / 0.3);
      drops.forEach((el, i) => {
        const { at, size } = sweat(SWEAT[i].from, SWEAT[i].way, t * 0.7 + i / 3);
        const r = DROP_R * size * wet;
        el.style.visibility = r > 1 ? "visible" : "hidden";
        el.setAttribute("d", toPath(wobble(drop(at, r), 1.2, seed + 200 + i * 50)));
      });

      // Without a mouse the eyes wander.
      const wander: Pt = [MIDDLE[0] + 400 * Math.sin(t * 0.9), MIDDLE[1] + 300 * Math.sin(t * 1.4)];
      const [x, y] = still ? MIDDLE : (at ?? wander);
      const k = 1 - Math.exp(-deltaMs / 80);
      look[0] += (x - look[0]) * k;
      look[1] += (y - look[1]) * k;
      pupils.forEach((el, i) => {
        const { at, r, pupil: size } = EYES[i];
        const [cx, cy] = pupil(at, r, size, look);
        el.setAttribute("cx", `${cx}`);
        el.setAttribute("cy", `${cy}`);
        // They come once the eyes are drawn, and close with them.
        el.setAttribute("r", `${size * (1 - laugh) * (1 - shut) * clamp((drawn - 0.7) / 0.3)}`);
      });

      const jump = still ? 0 : laugh;
      const up = Math.abs(Math.sin(t * 9)) * 20 * jump;
      face.setAttribute("transform", `translate(0 ${-up}) rotate(${Math.sin(t * 9) * 4 * jump} ${MIDDLE.join(" ")})`);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") cursor = { x: e.clientX, y: e.clientY };
    };
    // Outside the window the cursor is no threat; the eyes wander again.
    const onLeave = () => (cursor = null);
    const seen = new IntersectionObserver((entries) => {
      // Several can come at once while the page is busy; the last one counts.
      if (entries[entries.length - 1].isIntersecting) gsap.ticker.add(draw);
      else gsap.ticker.remove(draw);
    });
    seen.observe(section);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      document.documentElement.removeEventListener("pointerleave", onLeave);
      seen.disconnect();
      gsap.ticker.remove(draw);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className="googly-face" aria-hidden>
      <svg ref={root} viewBox="0 0 404 380">
        <g>
          <path pathLength={1} />
          <path pathLength={1} />
          <path pathLength={1} className="googly-mouth" />
          {SWEAT.map((_, i) => (
            <path key={i} className="googly-sweat" />
          ))}
          <circle />
          <circle />
        </g>
      </svg>
    </div>
  );
}
