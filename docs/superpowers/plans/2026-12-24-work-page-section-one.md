# New Project Page, Section One: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/work/[slug]` shows the project name and teaser revealed by colour slabs, then keeps them in place while six small images rise on both sides.

**Architecture:** A tall section holds a `position: sticky` text stage and six absolutely placed images that scroll with the page. One scrubbed GSAP tween per image adds the speed difference. Line splitting and image geometry are pure functions in `lib/work/`.

**Tech Stack:** Next.js 16.5, React 19.3, GSAP ScrollTrigger, Lenis, vitest.

**Spec:** `docs/superpowers/specs/2026-12-24-work-page-section-one-design.md`

## Global Constraints

- `/project/[slug]` and homepage links stay untouched.
- No commits (owner's rule). Import GSAP from `@/lib/gsap`; check `lib/media.ts` for reduced motion.
- Slab: 0.5 s in, 0.5 s out, 0.15 s between lines, after `onIntroDone()`, once per slug per page load.
- Images: plain, square corners, no hover effect.
- Accents: revord `#ff8a4c`, drapes `#c43d8c`, jsawn `#0f9d8a`, note-cli `#e4572e`, liurnia `#2f6fed`, stormveil `#e3c23c`.

## Review Focus

- Dropped-in image of any aspect ratio: cropped to its slot, layout unchanged (CSS `object-fit`; browser check).
- Very wide or short window: images still hidden on landing and gone at the end (Task 1 slot test, using the height cap).
- Two images on one side at different speeds: never overlap (Task 1 slot test).
- React Strict Mode's double effect in dev: the reveal still plays (Task 2; browser check via client navigation).
- Leaving mid-reveal and returning: text fully visible, no slab left over (Task 2; browser check).

### Task 1: Pure functions and content

**Files:** Create `lib/work/lines.ts`, `lib/work/slots.ts`, `lib/work/work.test.ts`. Modify `content/types.ts`, `content/projects.ts`, `lib/projects.ts`, `lib/projects.test.ts`, `proxy.ts`.

**Interfaces, produces:**
- `splitLines(text: string): string[]`: lines of at most 4 words, spread evenly, longer lines first.
- `type Slot = { side: "left" | "right"; inset: number; width: number; ratio: number; top: number; speed: number }` (inset and width in vw, ratio = height / width, top in svh)
- `SLOTS: Slot[]` (6), `SECTION_SVH: number`, `MAX_WIDTH_SVH = 36`
- `driftRange(center: number, view: number, length: number, speed: number): [number, number]`: extra `y` at the start and end of the section, so an image's distance from mid-screen is multiplied by `speed`.
- `Project.theme.accent: string`, `Project.sides: Img[]` (files `a` to `f`)

- [ ] Write failing tests: `splitLines` on 11 words gives 4/4/3 and on 5 gives 3/2; every real teaser gives lines of 3-4 words; `driftRange` is `[0, 0]` at speed 1; every slot is off screen at both ends and same-side slots never overlap; `/work/<known>` accepted and `/work/nope` rejected; accents are valid hex and there are 6 `sides`.
- [ ] Run `npx vitest run lib/work lib/projects.test.ts`: fails.
- [ ] Implement. `isKnownProjectPath` accepts both prefixes; the proxy matcher becomes `["/project/:slug*", "/work/:slug*"]`.
- [ ] Run again: passes.

### Task 2: Page and components

**Files:** Create `app/work/[slug]/page.tsx`, `components/work/WorkContent.tsx`, `components/work/SlabText.tsx`, `components/work/SideImages.tsx`. Modify `app/globals.css` (append a "Work page" block).

**Interfaces:** `WorkContent({ params })` (server, same shape as `ProjectContent`), `SlabText({ slug, title, lines })`, `SideImages({ images })`.

- [ ] `SlabText`: `h1` for the name and `p` for the teaser, one slab per line. A module-level `Set` of played slugs is filled in the timeline's `onStart`, so an effect cancelled before its first frame (Strict Mode) doesn't count. Played or cancelled means the final state. Reduced motion fades.
- [ ] `SideImages`: one `gsap.fromTo` on `y` per image using `driftRange`, function-based values, `invalidateOnRefresh`, trigger = the section, reverted in cleanup. Skipped with reduced motion.
- [ ] Page mirrors `app/project/[slug]/page.tsx` without `ScrollPercent`, plus one empty screen after the section.
- [ ] Hidden start state only under `html[data-js]`.

### Task 3: Verify

- [ ] `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run build` all pass.
- [ ] Browser at desktop and phone widths: reveal, no replay on return, images clear of text on desktop, last image gone before the text moves, reduced motion, `/work/nope` returns 404, `/project/revord` unchanged.
