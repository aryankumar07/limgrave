# Information page v2 — design (2026-12-25)

## Intent
A new page at `/v2/information`: the owner's own photo, slightly 3D, in the centre of the screen, with
the whole rest of the page filled by their description, wrapped around the photo's outline. On entry
the words grow in at random and settle into one even text.

## Approaches
- **Custom WebGL effect for the photo, real text for the words (chosen).** A depth map shifts the
  photo's pixels; a script places each word around the outline. No new library, text stays selectable
  and readable by search engines. The movement must stay subtle or the edges of the face smear.
- Three.js with a surface built from the depth map: stronger movement and lighting, but a large
  library, and the photo stretches around the head at larger angles.
- Everything in WebGL, text included: text can't be selected and needs a hidden copy for screen
  readers. Too much for a simple scale-in.

CSS `shape-outside` can't do this layout: it wraps text on one side of a shape, and here each line
continues on the other side.

## Decided (by the owner)
- **Route:** built at `/v2/information`, then moved to `/information`, where it replaces the old page.
- **Photo:** the sample selfie for now. Sky removed; mountains (snowy ridge included) and ground kept.
  Full colour. The whole scene is centred, so the owner stands right of centre. The left, right and
  bottom edges break up into dither dots.
- **3D:** depth-map photo that shifts in perspective as the cursor moves.
- **Text:** each line runs the full page width and jumps across the photo. It fills exactly one screen
  on desktop, with the type size adjusting to fit. Phones scroll.
- **Words:** each starts at opacity 0 and scales in with its own scale and timing; all end at the same
  size. No rough cuts, tilt or skew.
- **Order:** the photo appears first, then the words. Plays on every visit.
- **Content:** the placeholder text in `content/site.ts` until the real description arrives.

## Changed later (by the owner)
These replace what the sections around them say.
- **Photo shape:** cut along a closed curve with no straight side, with only a thin dithered rim.
- **Text edge:** tight, about 10 px beside the photo and 6 px above and below. Largest shift is
  therefore 7 px sideways and 2 px up or down.
- **Line fill:** long words split with a hyphen (`lib/info/hyphen.ts`). A line that still can't be
  filled leans on the photo, so the gap along the outline stays even.
- **Type:** the size may be up to 10% below the largest that fits, whichever gives the most even lines.
- **Text length:** designed for 250–300 words; the filler paragraphs in `content/site.ts` stand in.

## Builder's calls
**Photo**
- Two images in `public/information/`: the cutout (transparent WebP) and the depth map (greyscale).
  Tested on the sample: the depth map and the hair edge are clean. Removing the sky by colour also
  removed the snow, so the ridge line is traced by hand instead.
- The outline is read from the cutout's transparency in the browser, so a new photo means replacing
  the two images, with no code change.
- The photo is in the middle of the screen (changed by the owner; it first stood on the bottom edge).
  It takes at most 60% of the height below the header and 58% of the page width, so full-width lines
  fit above and below it.
- Largest shift is 12 px sideways and 6 px up or down, eased against the cursor. The strip uncovered
  beside the person is filled with mirrored background. The text keeps a gap wider than that from
  the outline, so they never touch. The text does not move with the cursor.
- The shift runs only where `isFinePointerDesktop()` is true and reduced motion is off. Otherwise,
  or without WebGL, the plain cutout image is shown.

**Text**
- Uses `site.bio`, then `site.practice.statement`, as one continuous text. Links in the bio stay links.
- Regular Redaction. The script finds the largest size at which all the text fits. Below 16 px it stops
  shrinking and the page scrolls.
- Spaces are widened so line ends meet the page margins and the photo's outline; the last line isn't.
  Gaps too narrow for a few words are left empty.
- Text starts below the header. It is laid out again on resize, without replaying the animation.
- Words stay in reading order in the HTML. Without JavaScript the page shows the photo and normal
  paragraphs.
- Phones (under 768 px): fixed comfortable size, a few lines above the photo following the ridge, the
  rest below it.

**Entry animation**
- Waits for the preloader through `onIntroDone()`. The photo fades in over about 0.6 s, then the words
  start in random order, each **in its final place**, from a random scale between about 0.2 and 2.5,
  over a random 0.6–1.4 s. Everything has settled about 2.5 s after the photo starts.
- Reduced motion: photo and text fade in together, with no scaling.

## Not included
- No clients, recognitions or social links on the new page.
- No scroll effects, no photo-editing script in the repo, no new dependencies.

## Would make it a failure
- Text overlapping the face, or a visible blue rim or cut-off snow on the ridge.
- Lines so gappy or small that the description is hard to read.
- The face visibly smearing when the cursor moves.

## Checks
1. Layout maths lives in `lib/` as plain functions with unit tests: words never overlap the outline,
   keep their order, and fit the screen at the chosen size.
2. Typecheck, lint, tests and build pass.
3. Browser: 1440×900, 1920×1080 and a phone width; both themes; resize; leaving and returning replays
   the animation; reduced motion; JavaScript off.
