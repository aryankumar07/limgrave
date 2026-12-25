# Information page, left side of section 2 — design (2026-12-25)

## Intent
The left half of section 2, beside the social links, gets one of two pictures. Both are built, so the
owner can compare them on the real page and then keep one:
- **Photo:** the photo from section 1 travels there, and its mountains turn into a shadow.
- **Face:** two googly eyes and zigzag lips that laugh when a social link is hovered.

## Outcome (by the owner)
The **face** was kept. The switch is gone. The photo's code is unused in
`components/info/unused-photo-travel/`, with a README on how to bring it back. The photo in section 1
stays.

Added later: the closer the cursor comes to the face or to the header's Back link, the faster and higher
its lips wiggle. Near either eye, both eyes shut. Near the Back link, hand-drawn drops of sweat run down
its temples and brow. It gets nervous quickly and calms down slowly; laughing stops it. With reduced
motion only the eyes shut, at once; on touch screens nothing happens.

The rest of this document describes both versions as they were built for comparing.

## Approaches
**Photo**
- **Move the real photo (chosen).** The element from section 1 is moved and its existing WebGL drawing
  darkens the mountains, so the 3D movement carries on. Section 1 may no longer clip what leaves it.
- A second photo in section 2, the first one hidden: no clipping to change, but two drawings to keep in
  step and a visible swap if they differ.

**Face**
- **SVG lines redrawn live (chosen).** The shapes are points computed in code, redrawn with small
  random offsets several times a second. Eyes and mouth can follow the cursor and change shape smoothly.
- A video or ready-made animation: can't follow the cursor or change expression at any moment.
- Canvas: works too, but SVG takes the theme colour and stays sharp without extra code.

## Decided (by the owner)
**Photo**
- The real photo travels, tied to scroll, and returns on the way up. The description keeps an empty,
  photo-shaped hole.
- The mountains and ground become one flat, light grey shadow with the dotted rim kept; the owner stays
  in full colour. (First built almost black; the owner changed it.)
- It lands filling the left half with normal margins, vertically centred beside the links.

**Face**
- Hand-drawn lines that wobble all the time, in an endless loop.
- The pupils follow the cursor while the zigzag ripples.
- While a link is hovered: the eyes squeeze into happy arcs, the zigzag opens into a wide laughing
  mouth, and the whole face bounces.

**Both**
- A button in section 2 switches between them. It is temporary, for comparing: a click reloads the page
  at the top, ready to play the other version from the start.
- Phones show neither, only the links.

## Builder's calls
**Switch**
- Small words `photo / face` at the bottom of the left half, centred (in the corner Next's dev badge
  would cover them), styled like the homepage's view switch.
- They are plain links: `/information?left=photo` and `/information?left=face`. Nothing is stored.
  Without the parameter the page shows the photo.
- Kept in one place, so removing the button and the losing version later is a small deletion.

**Photo**
- It stays at the middle of the screen's height while it slides left, and the text scrolls away
  beneath it. It passes over the text; the flying letters pass over it.
- The mountains turn into it gradually during the second half of the way and are flat just before the end.
- The person is separated with the depth map already in `public/information/` (tested: clean around
  hair and shoulders). No new image files.
- The shadow is `--photo-shadow`: a light grey in the light theme, and in the dark theme a grey a little
  lighter than the page.
- The 3D movement with the mouse continues after landing. Hovering a link does nothing to the photo.
- Touch screens from 768 px get the travel and the shadow, without the mouse movement.
- Without WebGL, the photo travels and stays in full colour.

**Face**
- Drawn in the text colour, so it fits both themes. About as wide as two thirds of the left half,
  vertically centred.
- Its lines draw themselves as section 2 scrolls in. The photo stays in section 1, as today.
- Keyboard focus on a link also makes it laugh. On touch screens the pupils wander by themselves.
- It is redrawn about 8 times a second and only while it is on screen. Hidden from screen readers.

**Reduced motion**
- Photo: stays in section 1, as today; the left half is empty.
- Face: appears without wobble, ripple or bounce; it still changes to the laughing face.

**Without JavaScript** the page is as it is today: photo in section 1, links in section 2, no button.

## Not included
- Sound, reactions of the photo to links, any version for phones, new dependencies.

## Would make it a failure
- The photo jumping when it starts to move, or a bright rim of mountain left around the person.
- The photo or its shadow covering the links.
- The face looking like a clean icon instead of a drawing, or its wobble being tiring to look at.
- The letters' flight getting worse.

## Checks
1. Unit tests for the photo's path (starts exactly in place, lands inside the left half, never reaches
   the links) and for the face's shapes (idle and laughing have matching points, wobble is bounded,
   pupils never leave the eyes).
2. Typecheck, lint, tests and build pass.
3. Browser: 1440×900, 1920×1080, a short window, a tablet and a phone width; both themes; resize
   mid-way; reload at the bottom; leaving and returning; reduced motion; JavaScript off.
