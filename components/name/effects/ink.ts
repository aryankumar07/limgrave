import { gsap } from "@/lib/gsap";
import { boxOf, trackPointer, type NameFx } from "./shared";

const RADIUS = 95;
const FILTER_ID = "name-ink";

/**
 * Letters near the cursor swell and fuse like wet ink, then dry back. A copy of the name lies on top:
 * blurred, faded out away from the cursor, then cut back to a hard, slightly ragged edge by an SVG
 * filter. Cutting after the fade makes the ink thin out with distance instead of turning see-through.
 */
export const ink: NameFx = (h1, letters) => {
  const holder = document.createElement("div");
  holder.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${FILTER_ID}" x="-10%" y="-40%" width="120%" height="180%" color-interpolation-filters="sRGB">
    <feColorMatrix in="SourceGraphic" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -3" result="g"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n"/>
    <feDisplacementMap in="g" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/>
  </filter></svg>`;
  const svg = holder.firstElementChild!;

  h1.classList.add("fx-pad");
  const parent = h1.parentElement!;
  const hr = h1.getBoundingClientRect();
  const pr = parent.getBoundingClientRect();
  const wrap = document.createElement("div");
  wrap.setAttribute("aria-hidden", "true");
  wrap.className = "t-display";
  Object.assign(wrap.style, {
    position: "absolute",
    left: `${hr.left - pr.left}px`,
    top: `${hr.top - pr.top}px`,
    width: `${hr.width}px`,
    visibility: "hidden",
    filter: `url(#${FILTER_ID})`,
  });
  const copy = document.createElement("div");
  copy.append(...h1.cloneNode(true).childNodes);
  copy.className = "fx-pad";
  copy.style.margin = "0";
  wrap.append(copy);
  parent.append(svg, wrap);

  const maxBlur = parseFloat(getComputedStyle(h1).fontSize) * 0.05;
  const { p, stop } = trackPointer(boxOf(letters.map((s) => s.getBoundingClientRect()), 10));
  const at = { x: 0, y: 0 };
  let wet = 0;
  const tick = (_t: number, deltaMs: number) => {
    if (!p.inside && !wet) return;
    const dt = Math.min(deltaMs, 50) / 1000;
    if (!wet) Object.assign(at, { x: p.x, y: p.y });
    // Soaks in quickly, dries slowly.
    wet += ((p.inside ? 1 : 0) - wet) * (1 - Math.exp(-(p.inside ? 7 : 2.5) * dt));
    if (!p.inside && wet < 0.02) wet = 0;
    if (p.inside) {
      const k = 1 - Math.exp(-7 * dt);
      at.x += (p.x - at.x) * k;
      at.y += (p.y - at.y) * k;
    }
    wrap.style.visibility = wet ? "visible" : "hidden";
    copy.style.filter = `blur(${(wet * maxBlur).toFixed(2)}px)`;
    copy.style.maskImage = `radial-gradient(circle ${RADIUS * wet}px at ${at.x - hr.left}px ${at.y - hr.top}px, #000 30%, transparent)`;
  };
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    stop();
    svg.remove();
    wrap.remove();
    h1.classList.remove("fx-pad");
  };
};
