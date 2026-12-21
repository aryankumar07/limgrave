# Hello preloader v2: two versions, test switch, calmer look (small change)

> **Update (2026-12-21):** after trying both versions, the owner kept **languages** and dropped the
> fonts version. The version switch went with it: `site.intro`, `IntroMode`, `introFrames`, the
> 600 ms font wait and `frameToShow` are gone. What remains is a replay switch: any URL with
> `?intro` (with or without a value) replays the intro on every load (`introForced` in
> `lib/intro.ts`, mirrored by the gate script). Smaller type, the smooth blur and steady width all
> stay. Words are measured as they show, against a hidden "Hello".

This builds on `2026-12-21-hello-preloader-design.md` and `components/Preloader.tsx` as they are now.

## Intent

The owner felt the intro was "odd" without being able to say why. The likely causes found: the word
is very big (about 150 px on a laptop), the non-Latin words show in mismatched system fonts, there is
a sudden seam where the blur-ins turn into hard cuts, and the eye jumps between words of very
different widths. The owner also wants to try a second version, "Hello" cycling through fonts
instead of languages, and to switch between the two easily while testing.

## Decisions (owner)

- **Two versions:** `languages` (today's greetings) and `fonts` ("Hello" through the Redaction
  family only: 7 cuts × roman/italic. No new font files.)
- **Switch:** a URL parameter, `?intro=languages` or `?intro=fonts`, on any page. When the
  parameter is present, the intro replays on every load, ignoring the once-per-session flag.
  Without it, the default from `content/site.ts` (`site.intro`) plays once per session as now.
- **Size:** `clamp(36px, 5vw, 80px)`, about 64 px on a laptop.
- **Smooth the blur→cut seam:** the blur shrinks continuously as the words speed up. There is no
  threshold.
- **Steady width:** measure every word off-screen once before the intro starts, then scale each one
  toward the width of the final "Hello", capped at 0.8×–1.25×.
- **Font loading (fonts version):** keep the static "Hello" while the cuts load, for up to 600 ms.
  Then start, and show Regular roman for any cut still missing.

## Unchanged

The once-per-session default, the reduced-motion skip (it still wins over the URL parameter), the
static server "Hello", the "Hello" landing through cuts 100 → 50 → Regular, the clip-path wipe, the
time budget (1.5 s of words + 0.3 s hold + 0.7 s wipe), the fail-safes, and the `markIntroDone`
hand-off.

## Approaches considered

- Width: **measure and scale (chosen)**, because it is exact for any script or font. Sizing by
  letter count was rejected as too rough across scripts.
- Font loading: **wait up to 600 ms, then fall back (chosen)**. Preloading 14 font files in
  `<head>` was rejected: it would cost every visitor about 350 KB on every page, even after the
  intro has played.
- Switch: **URL parameter (chosen)** over a dev-only floating panel or a config-only switch,
  because it works on the deployed site too and replays without clearing storage.

## Design

- **`lib/greetings.ts`** (pure, tested):
  - `type IntroMode = "languages" | "fonts"`
  - `type IntroFrame = { text: string; cut: number; italic: boolean }`
  - `introFrames(mode, greetings)`:
    - `languages` gives each greeting with cut 0, roman.
    - `fonts` gives `HELLO` across `FONT_LOOKS`, 12 looks that alternate roman and italic and jump
      around the degrade levels: `6r 2i 4r 0i 5r 1i 3r 6i 2r 5i 1r 4i`. Exact order is the
      builder's to tune by eye.
  - `blurFor(ms)` gives a blur in px: `12 × clamp((ms − 50) / 200, 0, 1)`. A word shown 250 ms or
    longer gets the full 12 px; one shown 50 ms or less gets 0, which is a plain cut. Replaces
    `BLUR_MIN_MS`.
  - `fitScale(width, target)` gives `clamp(target / width, 0.8, 1.25)`, or 1 when width is 0.
  - `FONT_WAIT_MS = 600`. The budget test asserts that words + hold + wipe + wait stays under the
    4000 ms fail-safe.
- **`lib/intro.ts`:**
  - `resolveIntroMode(search, fallback)` gives `{ mode, forced }`. A valid `intro` parameter gives
    that mode and `forced: true`; anything else gives the fallback and `forced: false`.
  - `shouldShowPreloader(flag, reducedMotion, forced = false)`: `forced` overrides the session flag
    but not reduced motion.
  - `preloaderGateScript` mirrors this by reading `location.search` (per CLAUDE.md, change both
    together).
- **`content`:** `Site.intro: IntroMode`, set to `"languages"` in `site.ts`.
- **`components/Preloader.tsx`:**
  - Takes `{ greetings, defaultMode }`.
  - On hydration: resolve the mode from `location.search` and build the frames.
  - In fonts mode, `document.fonts.load` every distinct cut and style, and race the loads against
    `FONT_WAIT_MS`. Any frame whose font still fails `document.fonts.check` becomes cut 0, roman.
  - Measure each frame's width in a hidden clone of `.preloader-word`, plus the final "Hello" as
    the target, and store `fitScale` per frame.
  - Then build the same timeline as today. Each frame sets text, `fontFamily`, `fontStyle` and
    `scale`. The blur-in uses `blurFor(ms)`, with fade duration `min(0.6·ms, 220 ms)`; when the blur
    is under 0.5 px the frame is a plain cut. Opacity always fades with the blur, never jumps.
  - The landing on "Hello" resets italic and scale to 1.
- **CSS:** `.preloader-word` uses font-size `clamp(36px, 5vw, 80px)` and keeps its fixed-height box.
  Scaling uses `transform`, so it never reflows.

## Left to the builder

The order of the font looks, and fine-tuning of the blur curve and scale caps by eye.
