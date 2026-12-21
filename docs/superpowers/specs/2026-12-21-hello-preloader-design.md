# Hello preloader — design (small change)

Replaces the 000→100 counter in the first-visit preloader (`components/Preloader.tsx`).

## Intent

The counter was fake progress: it measured nothing. The owner wants the first moment of a session
to feel cinematic and welcoming instead. "Hello" cycles through many languages in the centre of
the screen, speeding up like a film title sequence, lands on the English "Hello", then the page is
revealed.

## Goals

- A centred greeting that changes constantly through many languages and scripts.
- The pace accelerates: slow at first, then a rapid flicker, then it lands on "Hello" for a beat.
- The whole intro takes about 2.5 s (the counter took about 2.7 s).
- Only the greeting is on screen. The name in the top-left corner is removed.

## Non-goals / unchanged

- The rules for when it shows stay the same: once per session (sessionStorage), on whichever page
  loads first, skipped with reduced motion, using the pre-paint gate script, with the 4 s fail-safe
  in both the script and the component, and the same `markIntroDone()` hand-off.
- The wipe-up reveal at the end stays, shortened to fit the time budget.

## Anti-goals

- No fake-progress UI (numbers, bars).
- Each word swap must not reflow or shift anything around it, and the word must stay optically centred.
- It must not feel slower than the counter did.

## Decisions (owner)

- **Languages:** all scripts, Latin and non-Latin mixed.
- **Rhythm:** accelerate, land on "Hello", then wipe.
- **Duration:** about 2.5 s in total.
- **Name:** dropped from the overlay.
- **Transition:** the slow opening words come in from a soft blur and fade; once a word is shown
  for less than about 150 ms, the swaps become instant hard cuts.

## Approaches considered

1. **Blur-in, then hard cuts (chosen).** Each speed gets the treatment that suits it: fades look
   muddy when fast, and cuts look cheap when slow.
2. Hard cuts only. Simplest, but the slow opening feels abrupt.
3. Masked slide-up roll. Reads more like UI than cinema and gets jittery at high speed.

## Design

- **Words** (about 12, mine to tune): Hola · Bonjour · こんにちは · Ciao · नमस्ते · Привет ·
  你好 · Olá · 안녕하세요 · Hallo · مرحبا · Merhaba → **Hello**. Scripts alternate so each cut is
  visibly different. The list lives in `content/site.ts` as `site.greetings` (typed in
  `content/types.ts`), so editing it needs no component change. "Hello" is always the final word,
  added by the code.
- **Schedule:** a pure function in `lib/greetings.ts`,
  `greetingSchedule(count, totalMs, { maxMs, minMs })`, returns how long each word stays on screen.
  The durations shrink geometrically from about 300 ms to about 55 ms and sum to `totalMs`
  (about 1.5 s). Unit-tested in `lib/greetings.test.ts` (durations sum to the total, never
  increase, stay within the min/max).
- **Timeline** (GSAP, in `Preloader.tsx`): the words play by the schedule. A word whose duration
  is ≥ 150 ms tweens from `blur(12px)`, opacity 0 to sharp; shorter ones are a plain text swap.
  "Hello" holds for about 0.3 s, during which it steps through the degraded cuts 100 → 50 → Regular
  (the same move as the name intro). Then a 0.7 s `expo.inOut` clip-path wipe up. In total about
  1.5 + 0.3 + 0.7 ≈ 2.5 s.
- **Type:** Redaction stack `"Redaction", serif`. Non-Latin glyphs fall back per glyph to the
  system serif, which is accepted. Size about `clamp(56px, 11vw, 180px)`, `line-height: 1`, with a
  fixed-height box so scripts with different metrics don't make the word jump vertically. Arabic
  renders right-to-left on its own; as a single centred word it needs nothing special.
- **Server HTML:** the overlay renders "Hello", so a slow bundle shows a sensible static word until
  the fail-safe fires.
- **Clean-up:** remove the `name` prop (and its use in `app/layout.tsx`), `.preloader-num`, and
  `NOISY_CUTS`/the counter code. `.preloader` becomes a centred flex box.

## Left to the builder

The exact word list and order, blur amount, curve constants, and font size, all tuned by eye in
the browser.
