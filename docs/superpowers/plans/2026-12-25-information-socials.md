# Information Socials Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/information` gets a second screen where 21 letters leave the description on scroll and form the links `twitter`, `github`, `linkedin`.

**Architecture:** The links are real text in `SocialLinks`. On every layout of `FlowPage`, it picks a twin in the description for each link letter, measures both, and on scroll writes each letter's `transform` between the two. The twin is hidden with the CSS Custom Highlight API (`color: transparent` on a text range), so the description's DOM and spacing never change. Choice and path maths are pure functions.

**Tech Stack:** Next.js 16.5, React 19.3, GSAP, Lenis, CSS Custom Highlight API, vitest.

**Spec:** `docs/superpowers/specs/2026-12-25-information-socials-design.md`

## Global Constraints

- No commits (owner's rule). No new dependencies.
- Import GSAP from `@/lib/gsap`; check `lib/media.ts` before any motion.
- Labels lowercase; list 2.5 times the description's size; right half, left-aligned, vertically centred; full width under 768 px.
- Letters stay in the Regular cut in flight, tilt slightly, land straight. The last lands before the end of the page.
- Hidden start states only under `html[data-js]`.
- Never use words that are links or split by a hyphen; at most one letter per word.

## Review Focus

- Resize mid-flight: both ends are measured again, no letter stays in an old place (Task 3, browser).
- Scrolling during the entry animation: letters hold, then catch up; words mid-scale are never used for measuring (Task 3, browser).
- Reload at the bottom: finished list at once (Task 3, browser).
- A description without a needed letter: that letter fades in at its place (Task 1 test, Task 3 code).
- Leaving and returning: no description letter left hidden (Task 3, browser).

### Task 1: Letter choice and paths

**Files:** Create `lib/info/letters.ts`, `lib/info/letters.test.ts`. Modify `content/site.ts` (`socials`).

**Interfaces, produces:**
- `type Place = { x: number; y: number; size: number }`: centre of a letter and its font size, px.
- `pickLetters(words: string[], letters: string): ({ word: number; index: number } | null)[]`: one source per letter.
- `flightSpan(rel: number): [number, number]`: scroll progress at which a letter leaves and lands; `rel` 0…1 is its height in the description's last screen.
- `flight(from: Place, to: Place, t: number, side: 1 | -1): { x: number; y: number; scale: number; tilt: number }`: `scale` is relative to `to.size`, `tilt` in degrees.

- [ ] Set `socials` to `twitter` (`https://x.com/`), `github`, `linkedin`, in that order.
- [ ] Write failing tests:
  - With the words of `site.bio` and the site's own labels, every letter gets a source with that character, and no word is used twice.
  - The sources fall in all four quarters of the text, and so do those of the first label alone in at least three.
  - A letter that doesn't occur gives `null`; the others still get sources.
  - `flight` at 0 is `from` (`scale` = from.size / to.size, tilt 0); at 1 it is `to` (scale 1, tilt 0); between, `|tilt|` is above 0 and at most 14.
  - `flightSpan`: starts and ends grow with `rel`, `flightSpan(1)[1]` is below 1.
  - On a 900 px screen, for sources at every height from 80 to 880 and a target at 1350, the letter's centre stays between the top and bottom of the screen for its whole flight.
- [ ] Run `npx vitest run lib/info/letters.test.ts`: fails, module missing.
- [ ] Implement. Ideal word for letter k of n: slot `(k * stride) % n` of n equal parts of the text, stride coprime with n, near 0.38 n; take the nearest unused word containing the letter. Path: the straight line plus a sideways bow of `sin(πt)`, 10% of the distance; progress eased half linear, half sine in-out.
- [ ] Run it again: passes.

### Task 2: Section 2 without motion

**Files:** Create `components/info/SocialLinks.tsx`. Modify `app/information/page.tsx`, `app/globals.css`.

**Interfaces, produces:** `<SocialLinks links={site.socials} />`, a `<nav className="social-links" aria-label="Social links">` straight after `FlowPage`'s `<main>`; letters are `RoughText`'s `.rough-letter` spans.

- [ ] Render one link per line: `aria-label`, new tab, `data-cursor="link"`, `RoughText` inside.
- [ ] Page: `<div className="info-page">` (`overflow-x: clip`) around `<SmoothScroll />`, `FlowPage`, `SocialLinks`.
- [ ] CSS: one `100svh` screen, layout from the constraints.
- [ ] Look at it in the browser at 1440×900 and a phone width.

### Task 3: The flight

**Files:** Modify `components/info/FlowPage.tsx`, `components/info/SocialLinks.tsx`, `app/globals.css`.

**Interfaces:**
- Consumes Task 1's functions.
- `FlowPage` produces on its `<main>`: a `flow:change` event after every layout and when the entry animation ends; `data-entered` from that end until cleanup.

- [ ] `FlowPage`: dispatch the event, set and remove `data-entered`.
- [ ] `SocialLinks` effect: on `flow:change`, set the list's size, pick and measure; on `scroll`, draw. Progress is how much of the section is on screen.
- [ ] Before a letter leaves it is transparent and its twin shows; from then on the reverse, through `CSS.highlights`.
- [ ] Hold until `data-entered`, then catch up over 0.8 s; if the page starts more than halfway down, follow the scroll at once.
- [ ] Links ignore the pointer until formed (`data-formed`).
- [ ] Reduced motion: no flight, no gaps; the list fades in when it is on screen.
- [ ] Cleanup removes listeners, highlight, inline styles.
- [ ] Run `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`: all pass.
- [ ] Browser: every item in the spec's check 3.
