# Information Left Side Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The left half of section 2 on `/information` shows either the photo travelling down from section 1 with its mountains turned to shadow, or a hand-drawn googly face that laughs when a link is hovered.

**Architecture:** The photo's `<figure>` gets a track that spans both sections, in which CSS `position: sticky` holds it at mid-screen; scroll only drives its sideways move, scale and a new `shade` input of the existing WebGL drawing. The face is an SVG whose points come from pure functions and are redrawn by `gsap.ticker` while on screen. `?left=face` picks the version.

**Tech Stack:** Next.js 16.5, React 19.3, GSAP ticker, WebGL2, SVG, vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-information-left-side-design.md`

## Global Constraints

- No commits unless asked. No new dependencies or image files.
- `/information` or `?left=photo` = photo, `?left=face` = face; switch links are plain `<a>` (full reload, top of page).
- Under 768 px: neither picture and no switch. Without JavaScript: page as today.
- Reduced motion: photo stays in section 1; face still, but changes to the laughing face.
- Stacking: text, then photo, then letters and links. The photo never covers the links.

## Review Focus

- Description taller than the screen (short window, long text): photo starts from its own place and still lands (Task 1 test, Task 2 browser).
- Theme switched while the photo is dark: shadow changes colour at once (Task 2, browser).
- Reload at the bottom: photo already landed and dark (Task 2, browser).
- Hovering in and out of links quickly: the face morphs from where it is, no jump (Task 3, browser).
- Leaving and returning: photo back in place, ticker stopped while away (Tasks 2 and 3, browser).

### Task 1: Maths

**Files:** Create `lib/info/left.ts`, `lib/info/left.test.ts`, `lib/info/face.ts`, `lib/info/face.test.ts`.

**Interfaces, produces:**
- `leftSide(search: string): "photo" | "face"`
- `travel(home: Box, view: { w: number; h: number }, above: number, p: number): { x: number; y: number; scale: number; shade: number }`: moves from `home`; `above` is how much description is above its last screen.
- `type Pt = [number, number]`; `eye(c: Pt, r: number, laugh: number): Pt[]`; `mouth(c: Pt, w: number, laugh: number, time: number): Pt[]`; `pupil(c: Pt, r: number, size: number, target: Pt): Pt`; `wobble(points: Pt[], amount: number, seed: number): Pt[]`; `toPath(points: Pt[]): string` (closed).

- [ ] Failing tests:
  - `leftSide`: `""` and `?left=other` are `photo`, `?left=face` is `face`.
  - `travel` at 0: no move, scale 1, shade 0, also with `above` 300 (`y` = -300, back to its own place). At 1: inside the left half with 24 px margins, at most 75% of the screen high, `y` 0, shade 1.
  - At 1440×900, 1920×1080, 1024×600 and 768×1024 the photo never overlaps the links' resting place on any step.
  - `shade` is 0 up to the middle of the way and 1 before the end.
  - `eye` and `mouth` have the same number of points at every `laugh`; idle eye is a circle; laughing eye never goes below its centre; the idle mouth encloses no area, the laughing one is over a third as high as it is wide.
  - `wobble` moves no point further than `amount`, differs between seeds, repeats for the same seed.
  - `pupil` stays inside the eye for near and far targets.
- [ ] Watch them fail, implement, watch them pass.

### Task 2: The photo

**Files:** Modify `components/info/depthPhoto.ts` (`draw(x, y, shade)`, shadow colour from the canvas's CSS `color`), `components/info/FlowPage.tsx` (track, travel, canvas also on touch screens from 768 px), `app/globals.css`.

- [ ] Shader: mix towards the shadow colour where depth is below 0.44–0.50.
- [ ] Track and sticky figure under `data-travel`; drop `overflow: clip` from `.flow-page` (`.info-page` clips sideways). Links above the photo.
- [ ] Cleanup returns the figure to its place.
- [ ] Browser: full scroll at 1440×900, both themes.

### Task 3: The face and the switch

**Files:** Create `components/info/LeftSide.tsx`. Modify `app/information/page.tsx`, `app/globals.css`.

**Interfaces, produces:** `<LeftSide />` straight after `<SocialLinks />`; laughs while that nav has a hovered or keyboard-focused link.

- [ ] Switch links; face SVG, hidden from assistive tech; draw-in tied to scroll; ticker only while on screen.
- [ ] Typecheck, lint, tests, build.
- [ ] Browser: every item in the spec's check 3.
