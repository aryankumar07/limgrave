# Portfolio site: design

Date: 2026-12-20
Status: draft, awaiting approval

## Intent

A personal portfolio for the owner of this repo. It copies the layout, typography and motion of
https://www.yanniceberthault.com/ (a Webflow site built on GSAP 3 and Lenis), adds four features
of the owner's own, and uses the owner's identity and content, never the reference's.
Placeholder content goes in now. The owner will swap in their real name, bio and projects later by
editing two data files.

## Goals

- Rebuild every page type of the reference: the home canvas, the project/case-study page, and the
  Information page, plus the shared header, transitions and cursor effects.
- Match the reference's feel: Redaction serif in all its "degraded" cuts, italic header links, a
  near-white and charcoal palette, project pages with their own background colour, and soft
  `cubic-bezier(0.16,1,0.3,1)` easing everywhere.
- The owner's additions: (1) Lenis smooth scroll, (2) a custom cursor, (3) a dark/light toggle,
  (4) a preloader intro.
- Changing content means editing data files only, with no component changes.

## Non-goals

- A CMS or admin panel.
- A /legal page, a /playground page, and the reference's prototype pages.
- WebGL or shader effects. The owner chose the DOM + GSAP approach.
- Background video on tiles. The data model allows an optional `video` URL, but placeholders use
  images only.

## Anti-goals (failure even if it works)

- Shipping the reference's name, bio, project text, client list, awards, email or images. Only the
  design language is copied.
- Scrolling or dragging that janks, or content shifting as the fonts load.
- A site that is blank without JS. Every page renders its content on the server, and the animations
  are an enhancement on top.
- Ignoring `prefers-reduced-motion`.

## Constraints

- Next.js 16.5 (App Router, `cacheComponents: true`, `partialPrefetching: true` already in
  `next.config.ts`), React 19.3, Tailwind v4, TypeScript. Per AGENTS.md, read the guides in
  `node_modules/next/dist/docs/` before writing Next-specific code (for example
  `preventing-flash-before-hydration.md`, `instant-navigation.md`, the image and font docs).
- Animation uses `gsap` (3.15, including ScrollTrigger, Observer and Draggable) and `lenis` (1.3).
- Fonts: `@fontsource/redaction` plus `@fontsource/redaction-{10,20,35,50,70,100}`, self-hosted
  under the OFL licence. Regular and italic of each cut.
- Images: placeholders from `picsum.photos` with fixed seeds (`/seed/<slug>-n/w/h`), served through
  `next/image` with `remotePatterns` set.

## Approaches considered

1. **DOM + GSAP render loop (chosen by the owner).** Tiles are real `<img>`/`<a>` elements, moved
   with `transform` by one `gsap.ticker` loop. Input comes from GSAP Observer (wheel, touch) and
   Draggable (mouse drag). This is how the reference works. It is accessible and easy to edit.
2. WebGL canvas (three.js). It allows distortion effects, but it is heavier and harder to edit, and
   the text has to stay in the DOM anyway. Rejected.
3. A plain scroll-snapping grid. Too far from the reference. Rejected.

## Design

### Content model

`content/site.ts` holds the identity and the Information page:
- `name`, `tagline` (e.g. "Design & Creative Development"), `email`, `location`, `socials[]`
- `bio` (rich text: paragraphs with inline links), `portrait` (image + "Fig. 01" caption)
- `practice: { items: string[], statement: string }`
- `clients: string[]`
- `recognitions: { count?: string, label: string }[]` (awards or experience rows)

`content/projects.ts` holds an ordered array of 12 placeholder projects. Each has:
- `slug`, `title`, `teaser` (one line), `summary` (lede), `tags: string[]`, `year`
- optional meta, each shown only when present: `with` (agency/partner), `client`, `role`,
  `stack`, `link` (live URL)
- `theme: { bg, fg }`, the project page colours
- `cover` (home tile image with its aspect ratio), `hero`
- `awards?: string[]`
- `blocks: Block[]`, a union of `text` | `image` (full or inset) | `text-image` (left/right) |
  `image-pair` | `gallery` (3–4 images)

Placeholder copy is generic ("Your Name", "Project One"…), clearly marked for replacing.

### Routes

- `/`: home canvas
- `/project/[slug]`: case study, statically generated with `generateStaticParams`
- `/information`
- `not-found`: a simple page in the site's style

### Global shell (root layout)

- **Header** (fixed, `mix-blend-mode: difference`, italic Redaction). Left: "Selected works [12]"
  on home, "Back" on other pages. Right: "Information", "Contact", and the theme toggle. Clicking
  "Contact" copies the email: the label steps up through the cuts to 100, swaps to "Copied", then
  steps back down to Regular. On mobile it opens `mailto:`. The current page's link is underlined
  and can't be clicked.
- **Page transitions**: a `TransitionLink` fades the page out (300 ms) and then navigates. The
  incoming page fades in (400 ms). The header and view switch stay visible throughout.
- **Preloader** (new, owner's addition): shown on the first visit of a session (sessionStorage). A
  0→100 counter in Redaction, its digits stepping through the degraded cuts, ends with a wipe that
  reveals the page. It runs on whichever page the session starts on (owner's decision), so it is a
  root-layout overlay that covers the first paint, gated by an inline pre-paint script that checks
  sessionStorage (like the theme script). On home it hands off to the name intro; on other pages
  it hands off to that page's entrance reveals. It is skipped on later navigations and with
  reduced motion.
- **Custom cursor** (new): a small dot that follows with easing. Over a project tile it grows into a
  label ("View"); over empty canvas in Explore it shows "Drag"; over links it scales. It is hidden
  on touch devices and keeps the native cursor where text can be selected.
- **Pixel trail** (from the reference): a full-screen canvas behind the content. It emits small
  square "pixels" of varying size along the cursor path, which fade out over their life, and bursts
  a ring of pixels on pointerdown. It is desktop only (≥768 px) and off with reduced motion.
- **Lenis** (new): smooth scroll on the project and Information pages, driven by `gsap.ticker` and
  synced with ScrollTrigger. It is off on home, which doesn't scroll.
- **Theme toggle** (new): light (`#fff` bg / `#2c2c2c` text / `#707070` secondary / `#a7a7a7`
  tertiary) and dark (inverted equivalents). Stored in localStorage and applied before first paint
  so nothing flashes. Project pages always use their own `theme` colours.

### Home (`/`)

- The page doesn't scroll (`overflow: hidden`). Centred behind the tiles: the name, very large, with
  the tagline in italic beneath.
- **Name intro**: letters fade in one by one with random jitter, each stepping through cuts
  100 → 50 → Regular. Letter widths are locked first so nothing reflows.
- **Name degrade on hover**: letters near the cursor (radius about 40 px, boosted by cursor speed)
  step up to cuts 35/50, then recover over about 0.8 s.
- **Tiles**: one per project, each with an image, an italic title and uppercase tags. Every tile
  sits on one of four depth planes (`i % 4`) that move at different strengths with the mouse.
  The image also moves slightly inside its frame. Hovering zooms the image.
- **View switch** (bottom centre, uppercase): EXPLORE · GRID · LIST.
  - Explore: an endless 2D field in an irregular repeating pattern. Wheel and drag move it on both
    axes, with lerp easing (about 0.09). Tiles wrap around by modulo, so it never ends.
  - Grid: centred columns in rows, scrolling vertically without end.
  - List: one horizontal strip on desktop (wheel moves it along x) and a vertical list on mobile.
  - Switching views moves each tile to its new place in one GSAP tween (about 0.9 s,
    `expo.inOut`).
- Mobile and touch: opens in List view. Touch drag has its own inertia.
- Clicking a tile navigates to its project page through the transition.
- **Returning to home** (owner's decision): when a visitor comes back from another page in the same
  session, home restores the same view and the same drag/scroll position, and the name intro does
  not replay (only a quick fade). Canvas state (view + offsets) must therefore live outside the
  home page component, in a module-level store or sessionStorage, so it survives navigation.
- **New visits** (owner's decision): a fresh session always opens in Explore (List on mobile). The
  chosen view is not stored across visits.

### Project page (`/project/[slug]`)

- Page background and text use the project's `theme`.
- A large title revealed line by line, then a meta table (WITH / CLIENT / YEAR / ROLE / STACK /
  CATEGORY, uppercase labels, only the filled fields), a full-width hero, the lede, and awards if
  present.
- A small fixed scroll-progress counter ("0%" → "100%").
- Blocks in order. Text rises and fades in on ScrollTrigger. Images reveal with a clip-path wipe and
  move slightly inside their frame as you scroll.
- **Next project**: "Click to discover next project" with the next project's cover and title
  (wrapping from the last project to the first), navigating through the transition.

### Information (`/information`)

In editorial order: bio (with inline links), the portrait with its "Fig. 01 — Name" caption,
Practice (a list plus the statement), Selected clients (a plain flowing list), Recognitions (count +
label rows), and the social links. Sections reveal on scroll.

### Accessibility and robustness

- Every page renders its full content on the server. With JS off, home shows the tiles in a simple
  grid fallback.
- `prefers-reduced-motion` turns off the trail, the degrade effects, the canvas inertia and the
  parallax, and reveals become plain fades.
- Tiles and links work from the keyboard. Focus outlines are visible.

## Owner's decisions

- Copy the reference's layout and motion, using the owner's own content (placeholders for now).
- The full site: home, project pages, Information.
- Additions: Lenis, custom cursor, dark/light toggle, preloader.
- Picsum placeholder images.
- DOM + GSAP for the home canvas.
- Information page: bio + portrait, practice, clients, awards/experience.
- Back to home restores the visitor's view and position. New visits always open in Explore.
- The preloader runs on whichever page a session starts on.

## My calls (correct me if any are wrong)

- The owner didn't name a field of work, so project meta fields are optional and each page shows
  only what's filled in (STACK and live link included).
- 12 placeholder projects (the reference has 16).
- The custom cursor and the reference's pixel trail both run. The cursor is the dot and its label;
  the trail is the background effect.
- Project pages keep their own colours in both themes.
- No /legal page.
- With nothing stored, the theme follows the OS colour preference.

## Left to the builder

- Component and file structure, and the exact tile pattern and sizes for Explore.
- How transitions hook into the App Router (an intercepting link plus `template.tsx`, or View
  Transitions if the Next 16 docs recommend them).
- Easing constants and timings beyond those given above.
- Verification: `next build` and lint pass, and every route is checked in a real browser at desktop
  and mobile widths.
