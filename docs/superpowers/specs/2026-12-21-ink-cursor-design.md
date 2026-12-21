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

## Revision (2026-12-22): WebGL smoke instead of the 2D trail
The owner compared the 2D trail with the reference and asked for the billowing smoke itself. They
decided:
- **Hand-written WebGL2 fluid** (stable fluids: advection, vorticity confinement, pressure solve),
  with no dependency. Engine in `components/cursor/smokeEngine.ts`; settings and pointer maths in
  `lib/smoke.ts` (tested). The component is `components/cursor/SmokeCursor.tsx`; the 2D trail
  (`InkCursor`, `lib/inkTrail.ts`) is removed.
- **Same red in both themes**, **behind the content**: a fixed canvas at `z-index: -1`, which paints
  above `<html>`'s page colour and below everything else.
- **Intensity like the reference** (large plumes that linger about 1–2 s). **Movement only**, no
  click bursts. The **crosshair stays** on top.
- Review fixes carried over: the canvas is sized from its own box (scrollbars can't skew it), the
  native cursor is hidden only after the first move, and forced-colors mode falls back to the
  system cursor with no effect.

Builder's calls (tightened 2026-12-22 at the owner's request: smaller plumes, less push, ~1 s fade): one buffer pixel per CSS pixel (soft smoke needs no hi-dpi), a 96-cell sim grid,
a 256-texel dye grid, 20 pressure iterations, and opacity = 1 − e^(−density·2.2) so dense smoke
saturates to #e5322d instead of shifting hue. After 3 s without movement the fluid is cleared and
the ticker stops. Without WebGL2 + EXT_color_buffer_float, only the crosshair shows.
