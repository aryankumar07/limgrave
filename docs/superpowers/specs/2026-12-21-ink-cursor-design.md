# Ink cursor — short design (2026-12-21)

## Intent
Replace the trailing-dots cursor with an effect modelled on stabondar.com, kept minimal. Visitors who
prefer reduced motion get a plain red dot.

Reference, as observed: the native cursor is a crosshair, and a WebGL fluid canvas above the page
leaves a soft, smoky red smear that fades in under a second. A small label follows the pointer only
over a few elements.

## Approaches
- **2D ink trail (chosen).** A full-viewport 2D canvas draws soft red blobs along the pointer path,
  widening with speed and fading in about 0.6 s. Close in feel, cheap, and has no dependencies.
- WebGL fluid: the closest match, but hundreds of lines of shader code or a new dependency, plus GPU
  load next to the home canvas engine. Rejected as not minimal.
- Crosshair + eased follower: no smear, so it loses what makes the reference distinctive. Rejected.

## Decided (by the owner)
- Fine-pointer desktop (`isFinePointerDesktop`) only, with the native cursor hidden. Text fields keep
  the native I-beam.
- Head: a thin red crosshair, 15 px across, 1 px lines, in `--cursor-color`, exactly on the pointer
  (no easing). No feedback on press or hover. No labels.
- Smear: a plain red glow in `--cursor-color`, the same in both themes. No blend modes.
- Reduced motion: no canvas and no crosshair, just an 8 px red dot glued to the pointer.
- Touch: nothing rendered.
- `DotCursor.tsx` and `lib/dotTrail.ts` are deleted. `SiteCursor` points at the new `InkCursor`.

## Builder's calls
- Pure maths in `lib/inkTrail.ts`, tested: speed → radius (about 6 → 28 px), age → alpha, gap fill
  between pointer samples (spacing about a third of the radius), pruning of dead points.
- Canvas sized to the viewport × devicePixelRatio (capped at 2), redrawn on `gsap.ticker`. The ticker
  is removed once no live points remain.
- The cursor root keeps its own view-transition layer so it tracks during page transitions.
