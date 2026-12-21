# Hello Preloader v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a "fonts" version of the intro next to "languages", switchable with `?intro=`, and
make the intro calmer: smaller type, a blur that eases into cuts, and steady word widths.

**Architecture:** Frames, blur and scale maths go in `lib/greetings.ts` (pure, tested). Mode
resolution and the forced-replay rule go in `lib/intro.ts`, with the pre-paint gate script
mirroring them. `components/Preloader.tsx` resolves the mode, waits for fonts (fonts mode),
measures widths once, and then runs one timeline over the frames.

**Tech Stack:** Next.js 16, React 19, GSAP 3 (`@/lib/gsap`), Vitest (node env, no DOM).

**Spec:** `docs/superpowers/specs/2026-12-21-hello-preloader-v2-design.md` (builds on
`2026-12-21-hello-preloader-design.md`)

## Global Constraints

- Modes: `"languages" | "fonts"`. URL switch `?intro=languages` / `?intro=fonts` replays on every
  load; reduced motion still wins over it.
- Default mode `site.intro = "languages"`.
- Font size `clamp(36px, 5vw, 80px)`, in the existing fixed-height box.
- Blur: `12 × clamp((ms − 50) / 200, 0, 1)` px; blur < 0.5 px is a plain cut; fade duration
  `min(0.6·ms, 220 ms)`.
- Scale: `clamp(target / width, 0.8, 1.25)`; width 0 → 1. The target is the width of the final
  "Hello" in Regular roman.
- Fonts mode waits for its cuts up to `FONT_WAIT_MS = 600`, then shows unloaded looks as cut 0
  roman.
- Unchanged: 1500 ms of words, a 300 ms "Hello" hold stepping through cuts 6 → 4 → 0 (with
  `helloFont`), a 700 ms wipe, the 4000 ms fail-safes, the static server "Hello" and
  `markIntroDone`.
- `preloaderGateScript` and `shouldShowPreloader` change together (CLAUDE.md).
- **Do not commit** (owner's choice; the tree holds their uncommitted cursor work).

## Review Focus

- **Invalid `?intro=foo`:** plays the default once per session, as if absent (tested, Task 2).
- **`?intro=fonts` with reduced motion on:** no overlay (tested, Task 2).
- **A word that measures 0 px wide** (fonts not ready, hidden clone): scale 1, not Infinity
  (tested, Task 1).
- **Cold cache, fonts mode:** the worst case, 600 ms wait + 2500 ms, must stay under the 4000 ms
  fail-safe (budget test, Task 1). The browser check confirms no system-serif frames.
- **Client-side navigation to a URL with `?intro=`:** the root-layout preloader doesn't remount,
  so it won't replay. Accepted: the switch is meant for full page loads. The browser check uses
  hard loads.

---

### Task 1: Frames, blur, scale (pure)

**Files:**
- Modify: `lib/greetings.ts`, `lib/greetings.test.ts`
- Modify: `content/types.ts` (`Site.intro: IntroMode`), `content/site.ts` (`intro: "languages"`)

**Interfaces:**
- Produces (from `lib/greetings.ts`):
  - `type IntroMode = "languages" | "fonts"`
  - `INTRO_MODES: readonly IntroMode[]`
  - `type IntroFrame = { text: string; cut: number; italic: boolean }`
  - `FONT_LOOKS: readonly { cut: number; italic: boolean }[]`, 12 looks in the order
    `6r 2i 4r 0i 5r 1i 3r 6i 2r 5i 1r 4i`
  - `introFrames(mode: IntroMode, greetings: string[]): IntroFrame[]`
  - `blurFor(ms: number): number`
  - `fitScale(width: number, target: number): number`
  - `FONT_WAIT_MS = 600`
  - `BLUR_MIN_MS` is removed; `greetingSchedule`, `helloFont`, `HELLO`, `HELLO_CUTS`, `WORDS_MS`,
    `HELLO_HOLD_MS` and `WIPE_MS` are kept.

- [ ] **Step 1: Write the failing tests.** Replace the `BLUR_MIN_MS` test with a `blurFor`
  equivalent, and add the following:

```ts
describe("introFrames", () => {
  it("languages: each greeting, Regular roman", () =>
    expect(introFrames("languages", ["Hola", "你好"])).toEqual([
      { text: "Hola", cut: 0, italic: false }, { text: "你好", cut: 0, italic: false }]));
  it("fonts: Hello across the 12 looks, mixing roman and italic", () => {
    const f = introFrames("fonts", ["ignored"]);
    expect(f).toHaveLength(12);
    expect(f.every((x) => x.text === HELLO)).toBe(true);
    expect(new Set(f.map((x) => x.italic)).size).toBe(2);
    expect(f.map((x) => x.cut)).toEqual([6, 2, 4, 0, 5, 1, 3, 6, 2, 5, 1, 4]);
  });
});
describe("blurFor (smooth seam)", () => {
  it("full blur for slow words", () => expect(blurFor(250)).toBe(12));
  it("none for the fastest", () => expect(blurFor(50)).toBe(0));
  it("halfway in between", () => expect(blurFor(150)).toBeCloseTo(6, 6));
  it("never increases as words speed up", () => {
    const b = greetingSchedule(12, WORDS_MS).map(blurFor);
    b.slice(1).forEach((v, i) => expect(v).toBeLessThanOrEqual(b[i]));
  });
});
describe("fitScale (steady width)", () => {
  it("scales toward the target", () => expect(fitScale(100, 110)).toBeCloseTo(1.1, 6));
  it("caps growth at 1.25", () => expect(fitScale(40, 200)).toBe(1.25));
  it("caps shrink at 0.8", () => expect(fitScale(400, 100)).toBe(0.8));
  it("unmeasured (0 px) words stay unscaled", () => expect(fitScale(0, 100)).toBe(1));
});
// time budget: replace the existing assertion with
//   expect(FONT_WAIT_MS + WORDS_MS + HELLO_HOLD_MS + WIPE_MS).toBeLessThan(4000)
```

- [ ] **Step 2: Run and see it fail.** Run: `npx vitest run lib/greetings.test.ts`.
  Expected: FAIL, the new exports are undefined.
- [ ] **Step 3: Implement** the interface above in `lib/greetings.ts`. Add `intro: IntroMode` to
  `Site` (importing the type from `@/lib/greetings`) and `intro: "languages"` to `site.ts`, with
  a comment noting that the default can be overridden by `?intro=`.
- [ ] **Step 4: Verify.** Run: `npx vitest run lib/greetings.test.ts && npx tsc --noEmit`.
  Expected: greetings tests pass. `tsc` reports only the `BLUR_MIN_MS` import in
  `components/Preloader.tsx`, which Task 3 fixes.

---

### Task 2: Mode switch and forced replay

**Files:**
- Modify: `lib/intro.ts`, `lib/intro.test.ts`, `lib/fixes.test.ts`

**Interfaces:**
- Consumes: `IntroMode` and `INTRO_MODES` from Task 1.
- Produces:
  - `INTRO_PARAM = "intro"`
  - `resolveIntroMode(search: string, fallback: IntroMode): { mode: IntroMode; forced: boolean }`
  - `shouldShowPreloader(sessionFlag: string | null, reducedMotion: boolean, forced = false): boolean`

- [ ] **Step 1: Write the failing tests.**

```ts
// intro.test.ts
describe("resolveIntroMode", () => {
  it("uses a valid ?intro= and forces replay", () =>
    expect(resolveIntroMode("?intro=fonts", "languages")).toEqual({ mode: "fonts", forced: true }));
  it("ignores an unknown value", () =>
    expect(resolveIntroMode("?intro=foo", "languages")).toEqual({ mode: "languages", forced: false }));
  it("falls back without the parameter", () =>
    expect(resolveIntroMode("", "fonts")).toEqual({ mode: "fonts", forced: false }));
});
it("forced replay ignores the session flag", () => expect(shouldShowPreloader("1", false, true)).toBe(true));
it("reduced motion beats forced replay", () => expect(shouldShowPreloader(null, true, true)).toBe(false));

// fixes.test.ts, in the gate describe: add `location` to the afterEach cleanup list, then
it("gate replays with ?intro= even after the session flag is set", () => { /* flag "1", location.search "?intro=fonts" → dataset.preloading "1" */ });
it("gate ignores an unknown ?intro= value", () => { /* flag "1", "?intro=foo" → preloading undefined */ });
it("gate respects reduced motion over ?intro=", () => { /* matches: true, "?intro=fonts" → undefined */ });
```

- [ ] **Step 2: Run and see it fail.** Run: `npx vitest run lib/intro.test.ts lib/fixes.test.ts`.
  Expected: FAIL. `resolveIntroMode` is not defined, and the gate keeps the overlay hidden when the
  flag is set.
- [ ] **Step 3: Implement.** Use `URLSearchParams` in `resolveIntroMode`. In the gate script, set
  `var q=/[?&]intro=(languages|fonts)(&|$)/.test(location.search)` (wrapped in try) and show the
  overlay when `(f!=='1'||q)&&!r`. Build the regex alternatives from `INTRO_MODES` so the two stay
  in step. Update the doc comment.
- [ ] **Step 4: Verify.** Run: `npx vitest run lib/intro.test.ts lib/fixes.test.ts`. Expected:
  pass.

---

### Task 3: Preloader, styles, layout

**Files:**
- Modify: `components/Preloader.tsx`, `app/globals.css` (`.preloader-word`), `app/layout.tsx`

**Interfaces:**
- Consumes: Tasks 1 and 2, plus `cutFamily` and `helloFont`.
- Produces: `Preloader({ greetings, defaultMode }: { greetings: string[]; defaultMode: IntroMode })`

- [ ] **Step 1: Component.** After the existing gate and timer hand-off:
  1. Resolve `mode` with `resolveIntroMode(location.search, defaultMode)`, then get
     `introFrames(mode, greetings)`.
  2. In fonts mode, await
     `Promise.race([Promise.all(distinct looks → document.fonts.load(\`${italic ? "italic " : ""}1em ${cutFamily(cut)}\`)), sleep(FONT_WAIT_MS)])`.
     Then map any frame whose `document.fonts.check` fails to `{ cut: 0, italic: false }`.
     Guard with a `cancelled` flag so cleanup during the await builds nothing.
  3. Measure: clone `.preloader-word` into the overlay with `visibility: hidden; position: absolute`,
     set each frame's text, font and style, and read its `getBoundingClientRect().width`. The
     target is "Hello" in Regular roman. Remove the clone and keep `scale = fitScale(w, target)`
     per frame.
  4. Timeline: each frame calls `show(frame)`, which sets `textContent`, `fontFamily` (`""` for
     cut 0), `fontStyle`, and `gsap.set(el, { scale })`. Then, if `blurFor(ms) >= 0.5`, run
     `fromTo` from `{ opacity: 0, filter: blur(b) }` to sharp over `min(0.6·ms, 220)` ms;
     otherwise run `set` to opacity 1 with no blur.
  5. For the landing, call `show({ text: HELLO, cut: 0, italic: false })` with scale 1, then the
     existing `HELLO_CUTS` and `helloFont` calls, then the wipe, all unchanged.
- [ ] **Step 2: CSS.** In `.preloader-word`, set `font-size: clamp(36px, 5vw, 80px)` and add
  `transform-origin: center`.
- [ ] **Step 3: Layout.** Use `<Preloader greetings={site.greetings} defaultMode={site.intro} />`.
- [ ] **Step 4: Static gates.** Run:
  `npm test && npx tsc --noEmit && npm run lint && npm run build`. Expected: all pass.
- [ ] **Step 5: Browser check** on the running dev server, with hard loads. Each item is checked
  with the iframe trace, as for v1.
  - `/?intro=languages` plays on every reload. Blur shrinks smoothly and the 5th word has no seam.
    Word scales stay within 0.8–1.25.
  - `/?intro=fonts` plays "Hello" through roman and italic cuts and lands on Regular. No frame has
    an empty or system-serif font once the cuts are loaded.
  - `/` with the session flag set shows no overlay. `/?intro=foo` with the flag set shows no
    overlay.
  - Text is about 64 px on a laptop-width window, and the console has no errors.
