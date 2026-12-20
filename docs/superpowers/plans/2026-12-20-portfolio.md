# Portfolio Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the portfolio described in the spec: an endless drag canvas on home (Explore/Grid/List), project case-study pages and an Information page, in Redaction type with GSAP motion, plus a preloader, custom cursor, Lenis smooth scroll and a dark/light theme.

**Architecture:** Next.js App Router pages render all content on the server, and client "motion" components enhance them. Pure maths (canvas layouts, wrapping, trail particles, cut thresholds, theme resolution) lives in `lib/` and is unit-tested with Vitest. Components that touch the DOM are checked with `next build`, lint and a real browser. Route state is kept by `cacheComponents` (React `<Activity>`), so every client effect must clean up on hide and re-arm on show.

**Tech Stack:** Next 16.5, React 19.3, TypeScript, Tailwind v4, gsap 3.15 (ScrollTrigger, Observer, Draggable), lenis 1.3, @fontsource/redaction*, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-20-portfolio-design.md`

## Global Constraints

- Read the matching guide in `node_modules/next/dist/docs/` before writing Next-specific code (AGENTS.md). Relevant ones: `app/guides/preventing-flash-before-hydration.md`, `app/guides/preserving-ui-state.md`, `app/guides/view-transitions.md`, `app/api-reference/components/image.md`, `app/api-reference/file-conventions/dynamic-routes.md`.
- `cacheComponents` keeps hidden routes in the DOM (`display:none`). Never use `document.querySelector` for page elements; use refs. Every `useEffect`/`useLayoutEffect` that starts tickers, listeners, ScrollTriggers or global styles must undo them in its cleanup.
- Palette, light: bg `#ffffff`, text `#2c2c2c`, secondary `#707070`, tertiary `#a7a7a7`. Dark: bg `#111111`, text `#ececec`, secondary `#9a9a9a`, tertiary `#5c5c5c` (my call). As CSS vars `--bg --fg --fg-2 --fg-3`.
- Global ease: CSS `cubic-bezier(0.16,1,0.3,1)`; in GSAP use `"expo.out"` (its closest built-in). Page fade: out 300 ms, in 400 ms.
- Font families exactly as Fontsource names them: `"Redaction"`, `"Redaction 10"`, `"Redaction 20"`, `"Redaction 35"`, `"Redaction 50"`, `"Redaction 70"`, `"Redaction 100"`, weight 400, normal + italic.
- Images: `https://picsum.photos/seed/<seed>/<w>/<h>` through `next/image`. `remotePatterns` must allow `picsum.photos` and `fastly.picsum.photos`.
- `prefers-reduced-motion: reduce` turns off the trail, letter degrade, canvas inertia, parallax and preloader. Reveals become plain fades.
- Desktop-only effects (cursor, trail, degrade) are gated by `(hover: hover) and (pointer: fine)` and width ≥ 768 px.
- No reference content: no "Yannice", no reference project names, clients or emails anywhere in the repo except the spec's URL.
- Commits: only if the owner approves committing (asked at the hand-off). If approved, work on branch `feat/portfolio`, never on `main`.

## Review Focus

1. **Browser Back (not a link) to home**: the canvas reappears in the same view and position, the ticker runs again, and drag/wheel respond once (not twice). Test: Task 8 Step 6 browser check, plus `canvasStore` unit test.
2. **Resize while on home in any view**: layouts recompute with no gaps or overlaps in the wrapping. Test: Task 7 `wrapRange covers viewport after resize` cases.
3. **Rapid view-switch clicks mid-morph**: tiles end at the last chosen view's positions. Test: Task 8 Step 6 (click GRID→LIST→EXPLORE within 300 ms).
4. **Project colours leaking**: after going project → Information or Home, the page background is the theme colour, not the project's. Test: Task 9 Step 5 browser check.
5. **Fonts slow or blocked / preloader stuck**: the preloader removes itself after 4 s at most, and the name is visible after 5 s at most, whatever happens. Test: Task 5 `shouldShowPreloader` + Task 6 fail-safe check with network throttled.

---

### Task 1: Foundation: deps, fonts, tokens, theme pre-paint, test runner

**Files:**
- Modify: `package.json`, `next.config.ts`, `app/globals.css`, `app/layout.tsx`, `app/page.tsx` (stub)
- Create: `vitest.config.ts`, `lib/theme.ts`, `lib/theme.test.ts`, `components/ThemeScript.tsx`

**Interfaces:**
- Produces: `type Theme = 'light' | 'dark'`; `resolveTheme(stored: string | null, prefersDark: boolean): Theme`; `THEME_KEY = 'theme'`; `themeInitScript: string` (an IIFE that sets `document.documentElement.dataset.theme`); CSS vars `--bg --fg --fg-2 --fg-3`; Tailwind utilities `font-redaction`, `font-r10…font-r100`; `<html data-theme>`.

- [ ] **Step 1:** `npm i gsap@^3.15 lenis@^1.3 @fontsource/redaction @fontsource/redaction-10 @fontsource/redaction-20 @fontsource/redaction-35 @fontsource/redaction-50 @fontsource/redaction-70 @fontsource/redaction-100` and `npm i -D vitest@latest`. Add script `"test": "vitest run"`.
- [ ] **Step 2: Write failing test** `lib/theme.test.ts`:
  ```ts
  expect(resolveTheme('dark', false)).toBe('dark')
  expect(resolveTheme('light', true)).toBe('light')
  expect(resolveTheme(null, true)).toBe('dark')
  expect(resolveTheme(null, false)).toBe('light')
  expect(resolveTheme('garbage', true)).toBe('dark')
  ```
- [ ] **Step 3:** Run `npm test`. Expected: FAIL, module not found.
- [ ] **Step 4:** Implement `lib/theme.ts`. `themeInitScript` inlines the same rule and wraps localStorage access in try/catch.
- [ ] **Step 5:** Run `npm test`. Expected: PASS.
- [ ] **Step 6:** `next.config.ts`: keep the existing keys and add `images.remotePatterns` for both picsum hosts. `globals.css`: import the Fontsource CSS (`400.css` and `400-italic.css` for each package), define the tokens on `:root` and `[data-theme=dark]`, map Tailwind `@theme` fonts/colours to the vars, and set `body { background: var(--bg); color: var(--fg) }`. Add the reduced-motion `::view-transition-*` rule from the view-transitions guide.
- [ ] **Step 7:** `app/layout.tsx`: drop the Geist fonts. `<html lang="en" suppressHydrationWarning>` with `<ThemeScript/>` (inline `<script dangerouslySetInnerHTML>`) first in `<head>`. Metadata comes from `site` (Task 2; use a temporary literal until then). `app/page.tsx` becomes a stub heading.
- [ ] **Step 8:** Verify: `npm run build && npm run lint && npm test` all pass. `npm run dev`, open `/`, and in DevTools set `localStorage.theme='dark'` and reload: no white flash, and the background is `#111`.
- [ ] **Step 9: Commit** (if approved): `feat: foundation, fonts, theme tokens`.

### Task 2: Content model and placeholder data

**Files:**
- Create: `content/types.ts`, `content/site.ts`, `content/projects.ts`, `lib/projects.ts`, `lib/projects.test.ts`, `lib/img.ts`

**Interfaces:**
- Produces (`content/types.ts`):
  ```ts
  type Img = { src: string; w: number; h: number; alt: string }
  type RichText = (string | { text: string; href: string })[]
  type Block =
    | { type: 'text'; heading?: string; body: string }
    | { type: 'image'; image: Img; size: 'full' | 'inset'; caption?: string }
    | { type: 'text-image'; body: string; image: Img; side: 'left' | 'right' }
    | { type: 'image-pair'; images: [Img, Img] }
    | { type: 'gallery'; images: Img[] }            // 3–4
  type Project = { slug: string; title: string; teaser: string; summary: string;
    tags: string[]; year: string; with?: string; client?: string; role?: string;
    stack?: string; link?: string; theme: { bg: string; fg: string };
    cover: Img; hero: Img; awards?: string[]; blocks: Block[] }
  type Site = { name: string; tagline: string; email: string; location: string;
    socials: { label: string; href: string }[]; bio: RichText[]; portrait: Img & { caption: string };
    practice: { items: string[]; statement: string }; clients: string[];
    recognitions: { count?: string; label: string }[] }
  ```
- `lib/img.ts`: `picsum(seed: string, w: number, h: number, alt: string): Img`.
- `lib/projects.ts`: `getProjects(): Project[]`, `getProject(slug: string): Project | undefined`, `getNextProject(slug: string): Project` (wraps last → first).

- [ ] **Step 1: Write failing tests** `lib/projects.test.ts`:
  - `getProjects()` has length 12 and slugs are unique and match `/^[a-z0-9-]+$/`.
  - `getNextProject(last.slug).slug === first.slug`, and `getNextProject(first.slug).slug === second.slug`.
  - Every `theme.bg` and `theme.fg` matches `/^#[0-9a-f]{6}$/i`. Every project has ≥ 3 blocks. Every `gallery` has 3–4 images.
  - `JSON.stringify({site, projects})` does not match `/yannice|berthault/i`.
  - `picsum('a',800,600,'x').src === 'https://picsum.photos/seed/a/800/600'`.
- [ ] **Step 2:** `npm test`. Expected: FAIL.
- [ ] **Step 3:** Write the types, helpers and data. `site.name = "Your Name"`, the tagline "Design & Creative Development", the email `hello@example.com`, 3 socials, a 2-paragraph bio with 2 inline links, 4 practice items, 20 placeholder clients ("Client One"…), 6 recognitions. Projects: 12 with titles "Project One"…"Project Twelve", a mix of tags from `web, 3d, app, motion, brand, game, editorial`, years 2021–2026, and varied cover aspects (landscape 4:3, portrait 3:4, square, 16:9). Each `theme.bg` is a muted distinct colour with a readable `fg`. Each project has every block type at least once across the set. Put a `// REPLACE:` comment at the top of both content files.
- [ ] **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** (if approved): `feat: content model and placeholder data`.

### Task 3: Motion infrastructure: GSAP setup, reduced motion, Lenis, route transitions

**Files:**
- Create: `lib/gsap.ts`, `lib/media.ts`, `lib/media.test.ts`, `components/motion/SmoothScroll.tsx`, `components/motion/PageTransition.tsx`, `components/motion/useIsomorphicLayoutEffect.ts`
- Modify: `app/layout.tsx`, `app/globals.css`

**Interfaces:**
- `lib/gsap.ts` (`'use client'` consumers only): `export { gsap, ScrollTrigger, Observer, Draggable }`, with plugins registered once.
- `lib/media.ts`: `prefersReducedMotion(): boolean`, `isFinePointerDesktop(): boolean` (fine pointer + width ≥ 768), `usePrefersReducedMotion(): boolean`, `useFinePointerDesktop(): boolean`. Both return false on the server.
- `SmoothScroll`: a client component that mounts Lenis (`lerp: 0.1`), drives it from `gsap.ticker` (`lagSmoothing(0)`), calls `ScrollTrigger.update` on scroll, and exposes `useLenis(): Lenis | null` and `useSmoothScroll(enabled: boolean)`. A page calls `useSmoothScroll(true)` to opt in. Home doesn't, so Lenis is destroyed while home is visible. Reduced motion → no Lenis.
- `PageTransition`: wraps `{children}` in layout with React `<ViewTransition enter="page-in" exit="page-out" default="none">`. CSS: `::view-transition-old(.page-out)` fades 300 ms, `::view-transition-new(.page-in)` fades 400 ms with a 300 ms delay, ease from Global Constraints. Header gets `view-transition-name: site-header` so it doesn't fade.

- [ ] **Step 1: Write failing test** `lib/media.test.ts`: with `window` undefined (node env), `prefersReducedMotion()` and `isFinePointerDesktop()` both return `false`.
- [ ] **Step 2:** `npm test`. Expected: FAIL. **Step 3:** Implement. **Step 4:** `npm test`. Expected: PASS.
- [ ] **Step 5:** Wire `SmoothScroll` and `PageTransition` into `app/layout.tsx`. Make two temporary stub pages `/information` and `/project/[slug]` with tall content, linked to each other.
- [ ] **Step 6:** Verify in the browser: on `/information` the wheel scroll is smooth (Lenis adds class `lenis` to `<html>`). Navigating between stubs fades out and then in, and the header doesn't fade. Back to `/` → `<html>` no longer has the `lenis` class. `npm run build` passes.
- [ ] **Step 7: Commit** (if approved): `feat: gsap, lenis, view-transition page fades`.

### Task 4: Header, contact copy, theme toggle

**Files:**
- Create: `components/header/Header.tsx`, `components/header/ContactLink.tsx`, `components/header/ThemeToggle.tsx`, `components/header/NavLink.tsx`, `lib/cuts.ts`, `lib/cuts.test.ts`
- Modify: `app/layout.tsx`

**Interfaces:**
- `lib/cuts.ts`: `CUTS = ['Redaction','Redaction 10','Redaction 20','Redaction 35','Redaction 50','Redaction 70','Redaction 100'] as const`; `cutFamily(i: number): string` (clamped, returns the CSS `font-family` value with a `, serif` fallback); `stepSequence(from: number, to: number): number[]` (the inclusive integer steps).
- `Header`: fixed top, `mix-blend-mode: difference`, white text (so it inverts on every background), italic Redaction, three columns. Left: on `/` "Selected works [12]" (count from `getProjects().length`); elsewhere a "Back" link to `/`. Right: `NavLink` "Information", `ContactLink`, `ThemeToggle`. The current route's link is underlined with `aria-current="page"` and `pointer-events:none`. The underline grows from the left on hover (CSS `::after` scaleX, 400 ms).
- `ContactLink`: on desktop, click → `navigator.clipboard.writeText(site.email)`. The label then steps through cuts 0→6 (60 ms each), swaps to "Copied", holds 1.2 s, steps 6→0, and swaps back to "Contact". Its width is reserved for the widest label. On touch devices it's a plain `mailto:` link. Clipboard failure → falls back to `mailto:`.
- `ThemeToggle`: a button labelled "Dark"/"Light" (italic, same style). It writes `THEME_KEY` and sets `data-theme`. It renders a neutral label until mounted to avoid a hydration mismatch.

- [ ] **Step 1: Write failing tests** `lib/cuts.test.ts`: `stepSequence(0,3)` → `[0,1,2,3]`; `stepSequence(6,4)` → `[6,5,4]`; `cutFamily(99)` → `'"Redaction 100", serif'`; `cutFamily(0)` → `'"Redaction", serif'`.
- [ ] **Step 2:** FAIL. **Step 3:** Implement `lib/cuts.ts` and the components. **Step 4:** `npm test` PASS.
- [ ] **Step 5:** Verify in the browser: the header inverts over a dark project bg. Contact copies the email (paste it to check), and the label animates and resets. The toggle switches the theme and persists across reload with no flash. The current link is not clickable.
- [ ] **Step 6: Commit** (if approved): `feat: header, contact copy, theme toggle`.

### Task 5: Preloader

**Files:**
- Create: `lib/intro.ts`, `lib/intro.test.ts`, `components/Preloader.tsx`
- Modify: `app/layout.tsx`, `app/globals.css`

**Interfaces:**
- `lib/intro.ts`: `PRELOADER_KEY = 'preloaded'`; `shouldShowPreloader(sessionFlag: string | null, reducedMotion: boolean): boolean`; `preloaderGateScript: string` (it sets `document.documentElement.dataset.preloading = '1'` when it should show, and otherwise sets nothing); `markIntroDone(): void` (sets `window.__introDone = true` and dispatches `window` event `'intro:done'`); `onIntroDone(cb: () => void): () => void` (calls cb immediately if already done, and returns an unsubscribe).
- `Preloader`: a fixed full-screen overlay (`var(--bg)`), rendered by the layout, visible only under `html[data-preloading]` via CSS, so it covers the first paint with no JS. On mount: a counter 0→100 over about 1.6 s. The digits are huge Redaction, each re-rendered in a random cut 100/50/35 that settles to Regular at 100. Then a `clip-path: inset(0 0 100% 0)` wipe up (0.9 s, `expo.inOut`). After that it sets the session flag, removes `data-preloading`, unmounts the overlay and calls `markIntroDone()`. When not shown it calls `markIntroDone()` on mount. **Fail-safe:** whatever happens, 4 s after mount the overlay is removed and `markIntroDone()` is called.

- [ ] **Step 1: Write failing tests**: `shouldShowPreloader(null,false) === true`; `shouldShowPreloader('1',false) === false`; `shouldShowPreloader(null,true) === false`. `onIntroDone`: a callback registered before `markIntroDone()` fires once, one registered after fires immediately, and an unsubscribed one never fires (use a stub `globalThis.window = new EventTarget()` in the test).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. Put the gate script in `<head>` after `ThemeScript`. **Step 4:** PASS.
- [ ] **Step 5:** Verify: in a fresh tab, the counter runs on `/` and also when opening `/information` directly. Reload in the same tab → no preloader. With DevTools CPU 6× slowdown and "Slow 3G" throttling, the overlay is still gone by about 4 s (Review Focus 5).
- [ ] **Step 6: Commit** (if approved): `feat: session preloader`.

### Task 6: Cursor, pixel trail, Redaction name effects

**Files:**
- Create: `lib/trail.ts`, `lib/trail.test.ts`, `lib/degrade.ts`, `lib/degrade.test.ts`, `components/cursor/Cursor.tsx`, `components/cursor/PixelTrail.tsx`, `components/name/HeroName.tsx`
- Modify: `app/layout.tsx`

**Interfaces:**
- `lib/trail.ts`: `type Pixel = { x: number; y: number; size: number; alpha: number; life: number; maxLife: number }`; `emitAlong(from: {x,y}, to: {x,y}, speed: number, rand: () => number): Pixel[]` (emits nothing below 40 px/s, about 1 pixel per 6 px travelled, capped at 12 per call; size 11 px × [0.8, 2.6]; alpha [0.25, 0.7]; 15 % "stray" pixels offset up to 30 px sideways); `burst(x, y, rand): Pixel[]` (60 pixels on a ring of radius 0→90 px); `stepPixels(ps: Pixel[], dt: number): Pixel[]` (decrements life by dt, scales alpha by remaining life, removes dead pixels).
- `PixelTrail`: a fixed canvas, `z-index` below content (`-1`, which requires a transparent `body` with the bg on `html`), DPR-aware, colour `var(--fg)` read at frame time. It runs on `gsap.ticker`, with `pointermove` → `emitAlong` and `pointerdown` → `burst`. Only when `useFinePointerDesktop() && !reducedMotion`.
- `Cursor`: an 8 px dot `mix-blend-mode: difference`, following with `gsap.quickTo` (duration 0.35, `power3`). Hover targets are declared with `data-cursor="view" | "drag" | "link"`: `view` → a 64 px circle with "View" in italic, `drag` → "Drag", `link` → scale 2.5. The native cursor is hidden only on `[data-cursor]`-free canvas areas (keep it over text). Same gating as the trail.
- `lib/degrade.ts`: `THRESH = [0.18, 0.55]`; `levelToCut(level: number): 0 | 1 | 2` (0 → Regular, 1 → "Redaction 35", 2 → "Redaction 50"); `influence(dist: number, radius: number, speedBoost: number): number` (0..1, linear falloff, ×(1+speedBoost), clamped).
- `HeroName({ text, tagline, skipIntro = false }: { text: string; tagline: string; skipIntro?: boolean })`: an `<h1>` with letters split into `inline-block` spans whose widths are locked to the Regular cut (measured after `document.fonts.load` of the cuts in use). **Intro** (after `onIntroDone`; when `skipIntro` is true the letters just fade in over 0.3 s): each letter fades in with delay `i/(n-1)*0.2 + rand*0.3`, cut 100 → 50 → Regular with about 0.16 s steps (±35 %). **Degrade:** the radius is 40 px; on the ticker each letter's level = max(level − dt/0.8, influence(...)), and its font = `cutFamily` from `levelToCut`. Fail-safe: all letters visible 5 s after mount. With reduced motion, the plain text is shown.

- [ ] **Step 1: Write failing tests**: `emitAlong` returns `[]` when speed < 40. With a seeded `rand`, a 120 px move yields ≤ 12 pixels, each with size within [8.8, 28.6]. `stepPixels` with dt ≥ maxLife empties the array. `burst` returns 60 pixels. `levelToCut(0.1)=0`, `levelToCut(0.3)=1`, `levelToCut(0.9)=2`. `influence(0,40,0)=1`, `influence(40,40,0)=0`, `influence(10,40,1)=1` (clamped).
- [ ] **Step 2:** FAIL. **Step 3:** Implement the libs, then the components. Mount `Cursor` and `PixelTrail` in the layout, and put `HeroName` on the stub home. **Step 4:** PASS.
- [ ] **Step 5:** Verify on desktop: the trail follows and bursts on click, the dot grows over links, and letters near the cursor degrade and recover. In DevTools device mode (touch): no dot, no trail, native behaviour. With reduced motion emulated: none of these effects run, and the name is visible at once.
- [ ] **Step 6: Commit** (if approved): `feat: cursor, pixel trail, name intro and degrade`.

### Task 7: Canvas layout maths and store

**Files:**
- Create: `lib/canvas/layout.ts`, `lib/canvas/layout.test.ts`, `lib/canvas/store.ts`, `lib/canvas/store.test.ts`

**Interfaces:**
- `type View = 'explore' | 'grid' | 'list'`; `type Viewport = { w: number; h: number; mobile: boolean }`; `type Slot = { x: number; y: number; w: number; h: number; plane: 0|1|2|3 }` (the top-left of the media box, in "world" px).
- `tileSize(aspect: number, view: View, vp: Viewport): { w: number; h: number }`. Media width: Explore `clamp(160, vp.w*0.16, 300)`; Grid uses the column width; List height `vp.h*0.42` (desktop) or width `vp.w*0.78` (mobile).
- `exploreLayout(aspects: number[], vp): { slots: Slot[]; period: { x: number; y: number } }`. The pattern is a 4-column staggered field: columns spaced `1.25×maxTileW`, a per-column y-offset `[0, 0.35, 0.12, 0.5] × rowPitch`, rows spaced `1.3×tileH+captionH(48)`, and a jitter of ±8 % from a deterministic hash of the index. `period` is the pattern's total size, and the world repeats at that period on both axes. The period must be ≥ the viewport + one tile on each axis; if not, the pattern is tiled 2×/3× until it is.
- `gridLayout(aspects, vp): { slots; period: { x: 0; y: number } }`: `cols = vp.w < 768 ? 2 : vp.w < 1280 ? 3 : 4`, `maxColW = 360`, centred, gap 48 px, row height = the tallest media in the row + 48. The `period.y` covers lcm(n, cols)/cols rows, so the endless flow keeps the order.
- `listLayout(aspects, vp): { slots; period }`: desktop horizontal, gap 40 px, vertically centred, `period.y = 0`; mobile vertical, gap 32 px, horizontally centred, `period.x = 0`.
- `wrap(v: number, period: number): number`: the value in `[-period/2, period/2)`, with 0 period → v.
- `wrapRange(slotPos: number, offset: number, period: number, viewSize: number, size: number): number`: the screen position of a slot after wrapping, chosen so a tile that leaves one side re-enters on the other before it becomes visible.
- `lib/canvas/store.ts`: a module-level singleton `canvasStore = { view: View | null, offset: {x,y}, hasVisited: boolean }` (memory only, so a fresh session resets it; see spec), with `resetCanvasStore()` for tests. `initialView(vp): View` → `'list'` if `vp.mobile`, else `'explore'`.

- [ ] **Step 1: Write failing tests**:
  - `wrap(0,100)=0`, `wrap(60,100)=-40`, `wrap(-60,100)=40`, `wrap(5,0)=5`.
  - For each view and for viewports `{1440,900}`, `{1024,768}` and `{390,844,mobile}` (Review Focus 2: re-run the layout at the new size): for a sweep of 40 offsets across one period, every point on a 9×9 sample grid of the viewport lies within 400 px of some wrapped tile centre (no empty holes), and no two wrapped tiles' media boxes overlap.
  - `gridLayout` with 12 projects and 4 cols keeps index order row by row: slot i is in row `floor(i/4)` of the cycle.
  - `initialView({w:390,h:844,mobile:true})==='list'`, and on desktop `'explore'`.
  - `canvasStore` keeps `view` and `offset` between two imports, and `resetCanvasStore()` clears them (Review Focus 1).
- [ ] **Step 2:** FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5: Commit** (if approved): `feat: canvas layout maths and state store`.

### Task 8: Home canvas

**Files:**
- Create: `components/home/HomeCanvas.tsx`, `components/home/Tile.tsx`, `components/home/ViewSwitch.tsx`, `components/home/useCanvasEngine.ts`
- Modify: `app/page.tsx`, `app/globals.css`

**Interfaces:**
- Consumes: Task 7 (layouts, `wrap`, `wrapRange`, `canvasStore`, `initialView`), Task 6 (`HeroName`), Task 3 (`gsap`, `Observer`, `Draggable`, media hooks), Task 2 (`getProjects`).
- `app/page.tsx` (server): renders `<HeroName text={site.name} tagline={site.tagline}/>` behind `<HomeCanvas projects={...}/>`. The server HTML is a plain CSS grid of `Tile`s (the no-JS fallback). `HomeCanvas` adds class `is-canvas` on mount, which switches to absolute positioning.
- `Tile`: `<Link href={/project/slug} data-cursor="view">`, with an `.tile-media` wrapper (overflow hidden) holding a `next/image` (`sizes="(max-width:768px) 78vw, 300px"`), an italic title, and uppercase tags in `--fg-2`. On hover the image scales to 1.08 (0.8 s, expo.out).
- `useCanvasEngine(rootRef, tileRefs, aspects)`: owns `target`/`current` offsets (start from `canvasStore.offset`), the active `View` (from `canvasStore.view ?? initialView`), `vp`, and the current layout. The ticker: `current += (target − current) × 0.09` (snap when reduced motion). Each tile's `x = wrapRange(...)` + parallax, written with `gsap.quickSetter` transforms. Parallax: the mouse is normalised to [-1,1], and plane p moves `(p+1) × 6 px` opposite to it, with the inner image moving `±4 %`. Input: `Observer` (wheel ×1.1, touch) and `Draggable` on the root (`minimumMovement` 3 px, or 10 on touch). Explore moves on both axes; Grid only y (wheel deltaY); List desktop only x (wheel deltaY→x ×1.25), List mobile only y. Mobile touch release adds inertia of `velocity × 0.35 s`. A drag beyond the threshold cancels the click on a tile. On resize (rAF-throttled), recompute `vp` and the layout, keeping the offset proportional.
  - `setView(v)`: kill running morph tweens, compute the new layout, then tween each tile from its current on-screen position to its new wrapped position (0.9 s, `expo.inOut`, stagger 0.012). The offset is reset to 0 for the new view. Write the view to `canvasStore`.
  - **Activity:** in the effect cleanup (runs on route hide): save `current` and `view` into `canvasStore`, set `hasVisited = true`, remove the ticker callback, `kill()` the Observer and Draggable, and restore `document.documentElement.style.overflow`. The effect body re-creates all of them from the store. `overflow:hidden` on `<html>` is set in `useLayoutEffect` with matching cleanup (preserving-ui-state "Global styles").
- Because Activity keeps home mounted, `HeroName` itself won't replay on Back. Its intro effect must run once per mount, guarded by a ref, and must not re-run when Activity shows the page again.
- `ViewSwitch`: bottom centre, `mix-blend-mode: difference`, uppercase "EXPLORE · GRID · LIST", the active one underlined, `aria-pressed`.

- [ ] **Step 1:** Build `Tile` and the server grid. Verify that with JS disabled `/` shows all 12 tiles in a grid with working links.
- [ ] **Step 2:** Build `useCanvasEngine` with Explore only and verify drag + wheel in the browser.
- [ ] **Step 3:** Add Grid, List and `setView` morphs, and `ViewSwitch`.
- [ ] **Step 4:** Add parallax, hover zoom, mobile inertia, and the reduced-motion paths.
- [ ] **Step 5:** `npm run build && npm run lint && npm test` pass.
- [ ] **Step 6: Browser checks** (desktop 1440×900 and mobile 390×844):
  - Drag/wheel in each view: no gaps, no visible pop-in at the edges.
  - Click GRID → LIST → EXPLORE within 300 ms: the tiles settle in Explore positions (Review Focus 3).
  - Drag in Grid, open a project, then press the **browser Back button**: still Grid at the same position, the name intro does not replay, and one wheel notch moves the canvas the same distance as before (no doubled listeners) (Review Focus 1). The same applies through the header "Back" link.
  - Resize the window in each view: the layout reflows with no holes (Review Focus 2).
  - Short drag on a tile doesn't navigate. A plain click does.
- [ ] **Step 7: Commit** (if approved): `feat: home canvas with explore/grid/list`.

### Task 9: Project page

**Files:**
- Create: `app/project/[slug]/page.tsx`, `components/project/ProjectTheme.tsx`, `components/project/Meta.tsx`, `components/project/Blocks.tsx`, `components/project/Reveal.tsx`, `components/project/ScrollPercent.tsx`, `components/project/NextProject.tsx`, `components/project/SplitTitle.tsx`
- Delete: the Task 3 stub for this route

**Interfaces:**
- Page: `generateStaticParams` from `getProjects()`, `generateMetadata` (title `"<Project> — <site.name>"`), `notFound()` for unknown slugs, `params` typed with `PageProps<'/project/[slug]'>` and awaited. It calls `useSmoothScroll(true)` through a small client child.
- `ProjectTheme({ bg, fg })`: in `useLayoutEffect` sets `--bg`/`--fg`/`--fg-2` (fg at 65 % via `color-mix`) on `<html>`, and its cleanup restores the previous inline values (Review Focus 4).
- `SplitTitle`: the title split into lines (measured after the fonts load), each masked and rising `yPercent 100→0`, stagger 0.08, 1.1 s expo.out, started after `onIntroDone`.
- `Meta`: a two-column label/value grid, labels uppercase in `--fg-2`, rows only for the fields present: WITH, CLIENT, YEAR, ROLE, STACK, CATEGORY (tags joined by ", "), plus a LINK row with the hostname when `link` is set.
- `Reveal({ kind: 'text' | 'image', children })`: a ScrollTrigger at `top 85%`. Text: `y 40→0, opacity 0→1`, 1 s. Image: the wrapper `clip-path: inset(100% 0 0 0) → inset(0)`, 1.2 s expo.out, and the inner image scrubs `yPercent -6 → 6`. Reduced motion → opacity only. Triggers are killed in cleanup.
- `ScrollPercent`: fixed bottom-left, italic, `Math.round(progress*100) + "%"`, from a ScrollTrigger on the page root.
- `NextProject`: "Click to discover next project" in italic, then the next project's cover (`data-cursor="view"`) and title, linking with the page transition.

- [ ] **Step 1:** Build the route, the data wiring and the static markup for every block type. Verify `npm run build` lists 12 prerendered `/project/*` pages and `/project/nope` returns 404.
- [ ] **Step 2:** Add `ProjectTheme`, `SplitTitle`, `Reveal`, `ScrollPercent` and `NextProject`.
- [ ] **Step 3:** `npm run build && npm run lint && npm test` pass.
- [ ] **Step 4:** Browser: each block type renders, reveals fire once while scrolling with Lenis, the % reaches 100 at the bottom, and Next on the last project goes to the first.
- [ ] **Step 5:** Browser: open a project (coloured bg), then click Information → the bg is the theme colour. Browser Back to the project → the colour is back. Header Back to home → the theme colour (Review Focus 4).
- [ ] **Step 6: Commit** (if approved): `feat: project case-study pages`.

### Task 10: Information page, not-found, final pass

**Files:**
- Create: `app/information/page.tsx`, `components/info/Section.tsx`, `app/not-found.tsx`
- Delete: the Task 3 stub for `/information`
- Modify: `app/layout.tsx` (final metadata from `site`)

**Interfaces:**
- `/information`: `useSmoothScroll(true)` (client child). Sections in this order, each wrapped in `Reveal kind="text"`: the bio paragraphs (render `RichText`, with links underlined in italic and `data-cursor="link"`), then the portrait (`Reveal kind="image"`) with the caption `Fig. 01 — {site.name}` in small italic `--fg-2`, then Practice (an items list plus the statement), Selected clients (inline, comma-free, wrapping with a `·` separator), Recognitions (rows `count` in tabular figures + `label`, with a hairline divider in `--fg-3`), and socials. Layout: a 12-column grid on desktop with the label column at 3/12 and content at 7/12. Single column on mobile.
- `not-found`: the large Redaction "404" using `HeroName` (degrade works), "Back to selected works" link.

- [ ] **Step 1:** Build the page and not-found.
- [ ] **Step 2:** Final checks: `npm run build && npm run lint && npm test` all pass. Grep the repo: `grep -riE "yannice|berthault" --exclude-dir=node_modules --exclude-dir=.next . | grep -v docs/superpowers` → no output.
- [ ] **Step 3:** Full browser pass of every route at 1440×900 and 390×844, in light and dark, with reduced motion on and off, covering every Review Focus item once more. Tab through every page: focus outlines are visible and tiles and links open with Enter. Check that the console has no errors or hydration warnings.
- [ ] **Step 4: Commit** (if approved): `feat: information page, 404, final polish`.
