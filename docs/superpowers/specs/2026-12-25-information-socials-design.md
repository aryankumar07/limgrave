# Information page, section 2: social links — design (2026-12-25)

## Intent
A second section on `/information` with the owner's social links. As the visitor scrolls, letters
leave the description in section 1 and form the words `twitter`, `github` and `linkedin`.

## Approaches
- **The link letters fly in from the description (chosen).** The links are real text in section 2.
  Each letter starts exactly over its twin in the description, which is hidden as the letter leaves,
  so it reads as one letter moving. Links stay clickable, readable by screen readers and present
  without JavaScript. Cost: both positions are measured again on resize.
- Move the description's own letters: the most literal, but section 1 clips what leaves it, its layout
  rewrites words on resize, and real links would still be needed underneath.
- Draw the letters on a canvas: too much for 21 letters, and they must be swapped for links at the end.

## Decided (by the owner)
- **Trigger:** tied to scroll. Scrolling back up returns every letter and closes the gaps.
- **Description:** the letters that leave are visible gaps; the rest of the text does not change.
- **Section 1:** scrolls up normally, no pinning.
- **Letters:** taken from all over the description, on both sides of the photo.
- **Flight:** staggered, along soft curves, growing to the final size. Letters stay clean (no rough
  cuts) and tilt slightly on the way, straight again when they land.
- **List:** `twitter`, `github`, `linkedin`, all lowercase, one per line, about 2–3 times the
  description's size. In the right half, left-aligned, vertically centred.
- **Left half:** empty; the owner has later plans for it.
- **Hover:** the rough-letter effect of the homepage tile titles.
- **Phones:** same effect, simpler: letters come from the last visible lines of the description, and
  the list below uses the full width.
- **Page end:** section 2 is one screen and the last thing on the page. No extra scroll after it.
- **Addresses:** placeholders for now, replaced later in `content/site.ts`.

## Builder's calls
**Content**
- `site.socials` becomes Twitter, GitHub, LinkedIn, in that order; Twitter replaces the Instagram
  placeholder. Nothing on the site shows this list today. Labels are written in lowercase there, and
  the list shows whatever the array holds.
- Links open in a new tab, like those in the description.

**Choosing letters**
- The choice is fixed, not random per visit, and spread evenly over the text.
- Only letters within the last screen height of the description are used. On desktop that is all of
  it; on phones it is the last visible lines. One rule covers both.
- Words that are links or split by a hyphen are never used, and no word loses more than one letter.
- If a future description lacks a needed letter, that letter fades in at its place in the list.

**Movement**
- Progress runs from section 2 entering the bottom of the screen to it filling the screen.
- Letters nearest the top leave first, since they scroll off screen first. The last one lands
  just before the end of the page.
- Letters pass over the photo and the text. The links can be clicked or hovered once formed.
- If the visitor scrolls while the entry animation is still playing, the letters wait for it to
  finish, then catch up. A page restored at section 2 shows the finished list.
- Smooth scrolling (`<SmoothScroll />`) is turned on for this page, as on the work pages; without it,
  wheel steps would make the letters jump.
- Reduced motion: the description stays complete and the list fades in.

**Code**
- The letter choice and the path maths are plain functions in `lib/info/`, with unit tests.
- `FlowPage` keeps its layout. The new section needs to know when that layout has been redone and
  when the entry animation is over; nothing else in `FlowPage` changes.
- `RoughText` is reused for the hover if its letters can also carry the flight.

## Not included
- Anything in the left half, an email link, new dependencies.

## Would make it a failure
- A visible jump or double letter when a letter leaves or returns.
- The remaining text shifting when gaps open.
- Letters still in the air at the bottom of the page.

## Checks
1. Unit tests: every letter gets a matching source, no source is used twice, excluded words are never
   used, and every path starts at its source and ends at its place in the list.
2. Typecheck, lint, tests and build pass.
3. Browser: 1440×900, 1920×1080 and a phone width; both themes; slow and fast scrolling both ways;
   resize mid-flight; reload at the bottom; leaving and returning; reduced motion; JavaScript off;
   keyboard focus on the links.
