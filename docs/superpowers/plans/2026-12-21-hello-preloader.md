# Hello Preloader Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the preloader's 000→100 counter with a centred "Hello" that cycles through many
languages, speeds up and lands on "Hello" before the existing wipe reveals the page.

**Architecture:** The timing maths (an accelerating per-word schedule plus the phase constants)
is a pure, tested module, `lib/greetings.ts`. The word list is content (`site.greetings`).
`components/Preloader.tsx` keeps its gate, fail-safe and `markIntroDone` logic and only swaps the
counter tween for a GSAP timeline built from the schedule.

**Tech Stack:** Next.js 16 App Router, React 19, GSAP 3 (`@/lib/gsap`), Vitest (node env).

**Spec:** `docs/superpowers/specs/2026-12-21-hello-preloader-design.md`

## Global Constraints

- Total intro ≈ 2.5 s: words 1500 ms + "Hello" hold 300 ms + wipe 700 ms (`expo.inOut`).
- Words with an on-screen duration ≥ 150 ms come in from `blur(12px)`, opacity 0; shorter ones are
  hard cuts (plain text swap, no tween).
- "Hello" is always last and is appended by code; it is not in `site.greetings`.
- "Hello" hold steps through cut indices 6 → 4 → 0 (Redaction 100 → 50 → Regular) via `cutFamily`.
- Font stack `"Redaction", serif`; non-Latin falls back per glyph to the system serif.
- When the preloader shows is unchanged: `lib/intro.ts`, the gate script and the 4000 ms fail-safe
  are not modified.
- Import GSAP from `@/lib/gsap`.
- **Do not commit.** `app/globals.css` and `app/layout.tsx` already hold the owner's unrelated
  uncommitted cursor work, so leave every change unstaged for the owner.

## Review Focus

- **Empty or single-item `site.greetings`:** the intro still lands on "Hello" with no NaN or
  zero durations (tested in Task 1).
- **Time budget vs fail-safe:** words + hold + wipe must stay well under the 4000 ms fail-safe, or
  the fail-safe cuts the animation mid-wipe (tested in Task 1).
- **Scripts with different metrics** (Devanagari, Hangul, Arabic): the word must not jump
  vertically or shift sideways between swaps. Fixed-height box; checked in the browser (Task 2).
- **A slow bundle:** before hydration the overlay shows a static "Hello", not an empty box
  (server markup, Task 2).
- **Returning in the same session / reduced motion:** no overlay, and the home name intro still
  starts at once (behaviour unchanged; checked in the browser in Task 2).

---

### Task 1: Greeting content and schedule

**Files:**
- Create: `lib/greetings.ts`
- Test: `lib/greetings.test.ts`
- Modify: `content/types.ts` (`Site` gains `greetings: string[]`)
- Modify: `content/site.ts` (add the list)

**Interfaces:**
- Produces:
  - `greetingSchedule(count: number, totalMs: number, endRatio?: number): number[]` returns the
    per-word duration in ms. It is a geometric decay whose last value ≈ first / `endRatio`
    (default `5.5`), scaled so the durations sum to `totalMs`. `count <= 0` → `[]`;
    `count === 1` → `[totalMs]`.
  - Constants: `WORDS_MS = 1500`, `HELLO_HOLD_MS = 300`, `WIPE_MS = 700`, `BLUR_MIN_MS = 150`,
    `HELLO = "Hello"`, `HELLO_CUTS = [6, 4, 0] as const`.
  - `site.greetings: string[]`, in this order: Hola, Bonjour, こんにちは, Ciao, नमस्ते, Привет,
    你好, Olá, 안녕하세요, Hallo, مرحبا, Merhaba.

- [ ] **Step 1: Write the failing tests** in `lib/greetings.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { greetingSchedule, WORDS_MS, HELLO_HOLD_MS, WIPE_MS, BLUR_MIN_MS } from "./greetings";

describe("greetingSchedule", () => {
  const d = greetingSchedule(12, 1500);
  it("one duration per word", () => expect(d).toHaveLength(12));
  it("sums to the total", () => expect(d.reduce((a, b) => a + b, 0)).toBeCloseTo(1500, 6));
  it("never slows down", () => d.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(d[i])));
  it("ends about 5.5x faster than it starts", () => expect(d[0] / d[11]).toBeCloseTo(5.5, 6));
  it("blurs the opening words and hard-cuts the rest", () => {
    expect(d[0]).toBeGreaterThanOrEqual(BLUR_MIN_MS);
    expect(d[11]).toBeLessThan(BLUR_MIN_MS);
  });
  it("handles an empty list", () => expect(greetingSchedule(0, 1500)).toEqual([]));
  it("handles one word", () => expect(greetingSchedule(1, 1500)).toEqual([1500]));
  it("never yields NaN or non-positive durations", () =>
    [1, 2, 3, 30].forEach((n) => greetingSchedule(n, 1500).forEach((v) => expect(v).toBeGreaterThan(0))));
});

describe("time budget", () => {
  it("finishes well inside the 4000 ms fail-safe", () =>
    expect(WORDS_MS + HELLO_HOLD_MS + WIPE_MS).toBeLessThanOrEqual(2500));
});
```

- [ ] **Step 2: Run and see it fail**

Run: `npx vitest run lib/greetings.test.ts`
Expected: FAIL, cannot resolve `./greetings`.

- [ ] **Step 3: Implement `lib/greetings.ts`** with the interface above. Ratio per step
  `r = endRatio ** (-1 / (count - 1))`; raw `rᶦ`; scale by `totalMs / Σ raw`.

- [ ] **Step 4: Add `greetings: string[]` to `Site` in `content/types.ts` and the 12-word list
  to `content/site.ts`** (with a one-line comment: shown before "Hello" in the first-visit intro;
  alternate scripts so each cut reads).

- [ ] **Step 5: Verify**

Run: `npx vitest run lib/greetings.test.ts && npx tsc --noEmit`
Expected: all tests pass; no type errors.

---

### Task 2: Preloader animation, styles, layout

**Files:**
- Modify: `components/Preloader.tsx`
- Modify: `app/globals.css:191-215` (preloader block)
- Modify: `app/layout.tsx:23`

**Interfaces:**
- Consumes: everything Task 1 produces; `cutFamily` from `@/lib/cuts`.
- Produces: `Preloader({ greetings }: { greetings: string[] })`.

- [ ] **Step 1: Rewrite the component's animation.** Keep `markHydrated()`, the
  `data-preloading` early return, `finish()` (sessionStorage flag, drop `data-preloading`,
  `setGone`, `markIntroDone`), the 4000 ms `failsafe` timer and the cleanup that kills the timeline.
  Delete `COUNT_S`, `WIPE_S`, `NOISY_CUTS`, the counter and the name span. Build one
  `gsap.timeline({ onComplete: finish })`. For each `(word, ms)` in
  `zip(greetings, greetingSchedule(greetings.length, WORDS_MS))`, add a `call` that sets the
  word's `textContent` and resets `fontFamily`. If `ms >= BLUR_MIN_MS`, follow it with
  `fromTo(word, { opacity: 0, filter: "blur(12px)" }, { opacity: 1, filter: "blur(0px)",
  duration: Math.min(ms * 0.6, 220)/1000, ease: "power2.out" })`, padded to `ms`; otherwise just
  advance `ms`. Then set `HELLO` (opacity 1, no blur). Over `HELLO_HOLD_MS`, step `fontFamily`
  through `HELLO_CUTS` at equal intervals; the last cut is `""` (inherit Regular) rather than
  `cutFamily(0)`. Then the clip-path wipe `inset(0% 0% 100% 0%)` over `WIPE_MS/1000` s,
  `expo.inOut`. Markup: `<div ref={root} className="preloader" aria-hidden><span ref={word}
  className="preloader-word">Hello</span></div>`.

- [ ] **Step 2: Update the CSS.** In `html[data-preloading] .preloader`, swap the column/space-between
  padding layout for `align-items: center; justify-content: center;`. Replace `.preloader-num`
  with `.preloader-word`: `font-family: "Redaction", serif; font-size: clamp(56px, 11vw, 180px);
  line-height: 1; height: 1.25em; display: flex; align-items: center; white-space: nowrap;
  will-change: filter, opacity;`.

- [ ] **Step 3: Layout.** In `app/layout.tsx` render `<Preloader greetings={site.greetings} />`.

- [ ] **Step 4: Static gates**

Run: `npm test && npx tsc --noEmit && npm run lint && npm run build`
Expected: all pass (the existing `intro`/`fixes` tests are unchanged and green).

- [ ] **Step 5: Browser check** (`npm run dev`, a fresh tab so sessionStorage is empty):
  - the greeting is centred; the opening words blur in, then hard cuts get faster; it lands on
    "Hello", which flickers through the degraded cuts; the wipe reveals the page in ≈ 2.5 s in total;
  - no vertical jump between こんにちは / नमस्ते / 안녕하세요 / مرحبا and the Latin words;
  - on home, the name intro starts right after the wipe;
  - reload in the same tab: no overlay; with "reduce motion" emulated in a new session: no overlay;
  - no console errors.
