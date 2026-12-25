# Information Page v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/v2/information` shows the owner's cutout photo with a depth effect, and fills the rest of one screen with text wrapped around it, whose words scale in at random.

**Architecture:** The server renders the photo and plain paragraphs, one span per word. A client component reads the outline from the cutout's alpha, runs pure layout functions (`lib/info/flow.ts`) and writes each word's position. GSAP only touches scale and opacity, so a resize never disturbs the animation. A small WebGL2 canvas over the photo does the depth shift.

**Tech Stack:** Next.js 16.5, React 19.3, GSAP, WebGL2, vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-information-v2-design.md`

## Global Constraints

- `/information` and the header stay untouched. No new dependencies. No photo script in the repo.
- No commits (owner's rule). Import GSAP from `@/lib/gsap`; check `lib/media.ts` before any motion.
- Photo about 58% of the page width, on the bottom edge. Shift at most 12 px; text gap wider than that.
- Type never below 16 px; phones are under 768 px.
- Words: opacity 0, scale 0.2–2.5, 0.6–1.4 s each, all settled about 2.5 s after the photo starts.
- Hidden start states only under `html[data-js]`.

## Review Focus

- A long real description (400+ words): stops at 16 px and scrolls, nothing cut off (Task 2 test).
- A word wider than a gap beside the photo: moves to the next gap, never overlaps or loops forever (Task 2 test).
- A photo that fails to load: the text still appears, laid out without an outline (Task 3, browser).
- Leaving mid-animation and returning: replays cleanly, no word left hidden or scaled (Task 4, browser).
- WebGL missing or its context lost: the plain photo shows (Task 4, browser).

### Task 1: Photo files

**Files:** Create `public/information/cutout.webp`, `public/information/depth.webp`. Modify `content/types.ts`, `content/site.ts`.

**Interfaces, produces:** `Site.cutout: Img & { depth: string }`. Both images have the same size, cropped to the ridge top.

- [ ] Trace the ridge, with snow, as a line; everything above it and outside the person is transparent.
- [ ] Fade the left, right and bottom edges with Bayer dots baked into the alpha. Widen the person's depth a few pixels so their edge doesn't smear.
- [ ] Look at the result on white and on `#111`: no blue rim, ridge complete.

### Task 2: Layout functions

**Files:** Create `lib/info/flow.ts`, `lib/info/flow.test.ts`.

**Interfaces, produces:**
- `type Span = [number, number]`; `type Box = { x: number; y: number; w: number; h: number }`
- `type Token = { text: string; glue: boolean }`: `glue` means no space before it (the comma after a link).
- `tokenize(text: RichText): (Token & { part: number })[]`
- `outlineFromAlpha(rgba: Uint8ClampedArray, w: number, h: number): Span[][]`: opaque spans per row, 0…1.
- `photoBox(view: { w: number; h: number }, aspect: number, top: number, phone: boolean): Box`
- `freeSpans(outline: Span[][], box: Box, band: Span, area: Span, pad: number, min: number): Span[]`
- `flow(tokens: { width: number; glue: boolean }[], size: number, lead: number, page: Page): { at: { x: number; y: number }[]; bottom: number }`; widths in em
- `fit(tokens, page: Page, bottom: number): { size: number; lead: number }`
- `type Page = { area: Span; top: number; outline: Span[][]; box: Box; space: number }`

- [ ] Write failing tests:
  - `tokenize(["at ", {text: "a studio", href}, ", now"])` gives `at`, `a`, `studio`, `,` (glued), `now`.
  - `outlineFromAlpha` finds two spans in a row with a hole.
  - `freeSpans`: a centred block gives a left and a right span, each `pad` away; a gap under `min` is dropped.
  - `flow`: 300 words around a head-shaped outline never overlap it, stay in reading order, stay inside `area`; glued tokens touch the one before; a word wider than the side gaps still gets placed.
  - `fit`: 110 words at 1440×800 end above `bottom`, and 1 px larger wouldn't; 1000 words return 16.
- [ ] Run `npx vitest run lib/info`: fails. Implement. Run again: passes.

### Task 3: Page with static layout

**Files:** Create `app/v2/information/page.tsx`, `components/info/FlowPage.tsx`. Modify `app/globals.css` (append a "Information v2" block).

**Interfaces, produces:** `FlowPage({ paragraphs, photo }: { paragraphs: RichText[]; photo: Site["cutout"] })`.

- [ ] Server HTML: one `figure` and one `p` per paragraph; links stay single `<a>` elements around their word spans.
- [ ] On mount: wait for fonts and photo (a failed photo counts as an empty outline), measure with canvas `measureText`, lay out, set `data-laid`. Lay out again on resize.
- [ ] Browser: 1440×900, 1920×1080, 390 px wide. Text wraps, nothing overlaps, desktop doesn't scroll.

### Task 4: Depth effect and entry animation

**Files:** Create `components/info/depthPhoto.ts`. Modify `components/info/FlowPage.tsx`, `app/globals.css`.

**Interfaces, produces:** `createDepthPhoto(canvas: HTMLCanvasElement, color: HTMLImageElement, depth: HTMLImageElement): { draw(x: number, y: number): void; destroy(): void } | null`; `x`, `y` in px, at most 12.

- [ ] The shader steps through depth from near to far and stops at the first hit, so near parts cover far ones.
- [ ] Runs only with `isFinePointerDesktop()` and without reduced motion; draws only while easing.
- [ ] Entry after `onIntroDone()`: photo fades over 0.6 s, words start 0.5–1.1 s in random order. Reduced motion: one shared fade.
- [ ] Browser: replay on return, leaving mid-animation, `webglcontextlost`, reduced motion.

### Task 5: Verify

- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` pass.
- [ ] Browser: both themes, desktop and phone, resize, JavaScript off, `/information` unchanged.
