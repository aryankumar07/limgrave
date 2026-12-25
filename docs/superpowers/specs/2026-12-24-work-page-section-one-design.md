# New project page, section one: design

Date: 2026-12-24
Status: draft, awaiting approval

## Intent

A new design for the single project page, built next to the current one so the two can be compared.
The page will have three main sections. This document covers only the first; the owner will describe
the others later.

## Owner's decisions

- New route `/work/[slug]` for every project. `/project/[slug]` stays untouched and the homepage
  keeps linking to it.
- Landing view: the project name and its teaser, with 3-4 teaser words per line.
- Reveal: each line has its own slab of colour. It grows from the left until it covers the line,
  then exits to the right and leaves the text visible. Lines follow each other with a slight overlap.
- The slab uses a new accent colour, one per project.
- The reveal plays once per project per page load. Scrolling back up or returning to the project
  within the site doesn't replay it; a refresh does.
- While scrolling, the text stays in place and 5-6 small images rise on its left and right, at
  slightly different speeds. Positions look random but are the same on every visit.
- Phones: same idea, with the images passing behind the text where they overlap.
- As soon as the last image has gone, section two slides up over the text, which stays in place
  (changed by the owner, 2026-12-25).

## Approaches

1. **CSS sticky text, images in the page flow, GSAP adds the speed difference (picked).** The text
   is `position: sticky` in a tall section. The images are placed at fixed spots in that section, so
   they rise with the scroll on their own, and a scrubbed ScrollTrigger only shifts each one to make
   it faster or slower. Works without JS and with reduced motion.
2. ScrollTrigger `pin` with one timeline. More control over every frame, but nothing moves without
   JS, and pin spacers add layout work when pages are hidden and shown by `<Activity>`.
3. CSS scroll-driven animations. No JS, but browser support is uneven and the rest of the site
   already runs on GSAP and Lenis.

The owner left the how open; 1 is the builder's pick.

## Design (builder's calls, correct any)

- **Images:** 6 per project, taken from `public/projects/<slug>/` files `a` to `f`, with picsum
  placeholders for missing ones. These are the same files the current page uses.
- **Image layout:** none are visible on landing. They then alternate between the sides, packed
  closely enough that most share the screen mid-way, 13-18vw wide on desktop and about 30vw on
  phones, in mixed aspect ratios. On desktop they never touch the text.
- **Length (changed by the owner, 2026-12-25):** about 2.6 screens of scrolling for the images.
- **Line breaks:** computed from the teaser by a pure, tested function that spreads words evenly, so
  no line ends up with a single leftover word. Example: "A cross-platform desktop suite / to record,
  capture and / annotate your screen."
- **Reveal timing (slowed by the owner, 2026-12-25):** 0.67 s in and 0.67 s out per line, each line
  starting 0.2 s after the previous one, about 2 s in all. It waits for the preloader. Leaving midway counts as played.
- **Colours (changed by the owner, 2026-12-25):** a warm terracotta and cream family, with its own
  background, text and slab per project in `workTheme` (`content/projects.ts`). `theme` stays for the
  current project page. Avoid mid-tone backgrounds: the header inverts them into clashing blues.
- **Alignment (changed by the owner, 2026-12-25):** the text group sits mid-screen, its lines
  left-aligned. Slabs are larger than the line, so tails like "p" stay covered.
- **Reduced motion:** the text fades in without slabs, and the images scroll at normal speed.
  Without JS, all text and images show.
- **Unknown slugs** under `/work/` return a real 404, as `/project/` does today.

## Section two (owner's decisions, 2026-12-25)

- One tile, 1.5 screens tall, per entry in the project's `details` list (title, 12-20 word body,
  image file `tile-1`, `tile-2`…). Half image, half text; the sides swap from tile to tile.
- Tiles scroll normally. The image grows from zero out of the outer top corner (left images to the
  bottom right, right images to the bottom left) and is full size when the tile's bottom edge
  reaches the bottom of the screen.
- The text stays pinned mid-screen until the tile's bottom edge pushes it out.
- Full size leaves a margin: 20px at the top and outer side, 90px at the inner side and bottom.
  Guide lines run along all four image edges, with a small square on the moving corner and the live
  size outside the image ("X: 637", "Y: 787").
- Number, title and body lines use section one's slab reveal, once per page load, starting when the
  tile has scrolled well into view.
- Page background, with thin lines between image and text, between tiles and on the top edge.
- Phones: the text is pinned at the bottom of the screen, the image grows in the area above it.
- Reduced motion: images at full size, no numbers, text fades in.

## Section three: footer (owner's decisions, 2026-12-25)

- Half a screen tall. It waits behind section two, which uncovers it like a curtain.
- While it is uncovered, section two lifts like a card: it shrinks to 98%, its bottom corners round
  to 32px and it casts a shadow. The footer grows from 90% and darker to full size. Flat with
  reduced motion.
- Shows the next project's cover, centred above its name, in that project's `workTheme` colours. An
  arrow follows the name, centred on the height of its capitals. The letters stand on the bottom edge of the screen without a gap; tails
  like the "p" in Drapes are cut off. Only the name with its arrow is a link.
- Hovering the name or the arrow slides the solid colour of both out to the right in one piece,
  behind a sharp edge, and leaves a bold dashed outline, while the arrow's head swings from up to
  down into the mirrored arrow. The arrow moves up a little meanwhile, so it stays centred. Leaving
  reverses it.
- Hovering the image turns only a small round area (about 90px) around the cursor into fine (2px)
  dither dots, which get fewer toward its edge. The places just passed dissolve back within half a
  second. Four colours: the project's dark colour, its accent, a tone between accent and light, and
  its light colour.
- Phones: only a simple one-time animation, the colour sliding into the outlined name once
  uncovered.

## Not included

The scroll percentage counter, and any change to the current project page. (Homepage tiles link to
the new page since 2026-12-25.)

## Done when

- Unit tests cover the line splitting and the `/work/` slug check, and all tests, lint, typecheck
  and build pass.
- Checked in a real browser at desktop and phone widths: the reveal, no replay on return, images
  clear of the text on desktop, last image gone before the text moves, and reduced motion.
