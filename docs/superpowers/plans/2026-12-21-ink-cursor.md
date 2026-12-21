# Ink Cursor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the trailing-dots cursor with a thin red crosshair over a fading red ink smear. Under reduced motion, show a plain red dot.

**Architecture:** Pure trail maths in `lib/inkTrail.ts`, tested. `components/cursor/InkCursor.tsx` owns the
listeners, a fixed 2D canvas and a `gsap.ticker` loop that runs only while live points exist.

**Tech Stack:** React 19, GSAP ticker, Canvas 2D, vitest.

**Spec:** `docs/superpowers/specs/2026-12-21-ink-cursor-design.md`

## Global Constraints
- Runs only when `useFinePointerDesktop()` is true. Touch input renders nothing.
- Colour is always `var(--cursor-color)` (#e5322d), the same in both themes, with no blend modes.
- Crosshair: 15 px across, 1 px lines, exactly on the pointer, no press or hover feedback.
- Reduced motion: an 8 px dot only, with no canvas and no crosshair.
- Smear radius goes from about 6 to 28 px with speed, and each point lives 600 ms.
- Import GSAP from `@/lib/gsap`.

## Review Focus
- A fast flick (300+ px between two events) must draw a continuous smear, not separate blobs: `fillGap` test.
- An idle cursor must stop the ticker: `prune` drops every point after 600 ms, tested.
- A window resize or devicePixelRatio change must not stretch the canvas: resize the canvas on `resize`.
- Toggling reduced motion mid-session must swap the modes cleanly, because the effect depends on `reduced`.
- Text inputs must keep the native I-beam (existing CSS rule, carried over).

---

### Task 1: Trail maths

**Files:** Create `lib/inkTrail.ts` and `lib/inkTrail.test.ts`. Delete `lib/dotTrail.ts` and `lib/dotTrail.test.ts`.

**Produces:**
- `type InkPoint = { x: number; y: number; r: number; t: number }` (t = birth time in ms)
- `LIFE_MS = 600`, `R_MIN = 6`, `R_MAX = 28`
- `radiusForSpeed(pxPerMs: number): number`: R_MIN at 0, approaching R_MAX at ≥ 2 px/ms, monotonic, clamped
- `alphaAt(age: number): number`: 1 at 0, 0 at ≥ LIFE_MS, easing out (quadratic: `(1 - age/LIFE)^2`)
- `fillGap(a: InkPoint, b: InkPoint): InkPoint[]`: points from a (exclusive) to b (inclusive), spaced ≤ `min(a.r, b.r) / 3`, with x, y, r and t interpolated linearly
- `prune(points: InkPoint[], now: number): InkPoint[]`: drops points with `now - t >= LIFE_MS`

- [ ] Tests: `radiusForSpeed(0) === 6`, `radiusForSpeed(10) === 28`, non-decreasing over 0..3. `alphaAt(0) === 1`, `alphaAt(600) === 0`, `alphaAt(300) === 0.25`. `fillGap` from (0,0,r6) to (300,0,r6) has its last point at x 300 and no step > 2 px; for identical points it returns `[b]`. `prune` keeps age 599 and drops age 600.
- [ ] Run `npx vitest run lib/inkTrail.test.ts`: FAIL (no module)
- [ ] Implement, then run it again: PASS
- [ ] Commit with Task 2 (deleting dotTrail breaks DotCursor until it's replaced)

### Task 2: InkCursor component + CSS + wiring

**Files:** Create `components/cursor/InkCursor.tsx`. Delete `components/cursor/DotCursor.tsx`. Modify `components/cursor/index.ts` and `app/globals.css` (cursor block).

- `InkCursor`: if `!fine`, return null. The root is `.ink-cursor` (fixed, inset 0, z 1000, pointer-events none, fades in on `[data-visible]`, `viewTransitionName: "ink-cursor"`).
  - Reduced: `<span class="ink-cursor-dot">` (8 px, round, red), translated to the pointer.
  - Otherwise: `<canvas class="ink-cursor-canvas">` plus `<span class="ink-cursor-cross">` (15 px; two 1 px bars drawn with pseudo-elements), translated to the pointer.
- `pointermove` (ignore touch): speed = distance / Δt since the last event. Push `fillGap(last, next)` and draw the head directly. Start the ticker if it's stopped.
- Tick: `prune`, clear the canvas, draw each point as a radial gradient blob (`--cursor-color` read once with `getComputedStyle`), alpha `alphaAt(age) * 0.35`. Remove the ticker when empty.
- Canvas size = viewport × `min(devicePixelRatio, 2)`, set on mount and on `resize`.
- Cleanup removes all listeners, the ticker and `html.has-ink-cursor`. CSS renames `has-dot-cursor` and keeps the I-beam rule and the view-transition rules.
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`: all pass
- [ ] Browser check: smear and crosshair on home, project and info pages and across transitions. Reduced motion (DevTools emulation) shows the dot only.
- [ ] Commit: `feat: ink-trail cursor with crosshair; red dot for reduced motion`
